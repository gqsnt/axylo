/** The documentation: Markdown pages, the live examples they show, and the tables generated from the library. */
import fs from 'node:fs';
import path from 'node:path';
import { capOf, measure } from '../../scripts/size.mjs';
import { diagnostics, reserved } from '../data/diagnostics.mjs';
import { nav, pages } from '../data/nav.mjs';
import { tokens } from '../data/tokens.mjs';
import { block, fence, tabs } from './code.mjs';
import { diagnosticArticle, diagnosticRows, reportedMessages } from './diagnostics.mjs';
import { frameworkVariants } from './frameworks.mjs';
import { layout } from './layout.mjs';
import { kib } from './measure.mjs';
import { escapeHtml, markdownToHtml, renderInline, uniqueId } from './markdown.mjs';
import { apiEntries, apiSection } from './reference.mjs';
import { repoPath, repoRoot, sourceUrl, websiteRoot } from './repo.mjs';
import { searchIndex } from './search.mjs';
import { stackblitzForm } from './stackblitz.mjs';

const pagesDir = path.join(websiteRoot, 'pages');
const pageNames = new Set(pages.map(p => p.page));

/** Writes docs/ and the search index into `outDir`, and returns the paths of the pages. */
export async function writeDocs(outDir, { examples, theme }) {
  const context = { examples, theme, messages: await reportedMessages(), sizes: await measure(repoRoot) };
  fs.mkdirSync(path.join(outDir, 'docs/diagnostics'), { recursive: true });
  const rendered = pages.map((entry, index) => renderPage(entry, index, context));
  for (const page of rendered) fs.writeFileSync(path.join(outDir, page.path), page.html);
  fs.writeFileSync(path.join(outDir, 'search-index.json'), searchIndex(rendered));
  for (const entry of diagnostics) {
    const link = url => pageLink(url, pagesDir, '../');
    const article = diagnosticArticle(entry, context.messages.get(entry.code), { block, prose: text => markdownToHtml(text, { link }) });
    fs.writeFileSync(path.join(outDir, codePath(entry)), docsLayout({
      path: codePath(entry),
      title: `${entry.code}: ${entry.title}`, description: `${entry.condition} What the chart does and how to fix it.`.replace(/`/g, ''),
      body: article, current: 'diagnostics', base: '../../',
    }));
  }
  return [...rendered.map(page => page.path), ...diagnostics.map(codePath)];
}

const codePath = entry => `docs/diagnostics/${entry.code}.html`;

function renderPage(entry, index, context) {
  const source = fs.readFileSync(path.join(pagesDir, `${entry.page}.md`), 'utf8');
  const headings = [];
  const options = [];
  const ids = new Set(['main', 'theme', 'search']);
  const link = url => pageLink(url, pagesDir, '');
  const body = markdownToHtml(source, {
    headings, ids, link, code: fence(ids),
    directive: d => {
      const render = DIRECTIVES[d.kind];
      if (!render) throw new Error(`${entry.page}.md: unknown directive ${d.kind}`);
      return render({ ...d, file: path.resolve(pagesDir, d.target.split('#')[0]), lines: d.target.split('#')[1], page: entry.page, ids, link, options, context });
    },
  });
  const neighbour = (page, rel, text) => page ? `<a rel="${rel}" href="${page.page}.html">${text(escapeHtml(page.label))}</a>` : '<span></span>';
  const pager = `<nav class="pager" aria-label="Previous and next page">${neighbour(pages[index - 1], 'prev', t => `← ${t}`)}${neighbour(pages[index + 1], 'next', t => `${t} →`)}</nav>`;
  const firstParagraph = /^(?![#[|<-])\S.*$/m.exec(source.replace(/^```[\s\S]*?^```$/gm, ''))[0].replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/[`*]/g, '');
  const title = headings.find(h => h.level === 1).text;
  const file = `docs/${entry.page}.html`;
  return { entry, title, description: firstParagraph, headings, options, path: file, html: docsLayout({
    title, description: firstParagraph, body: body + pager, current: entry.page, base: '../', path: file,
    edit: `website/pages/${entry.page}.md`, headings: headings.filter(h => h.level === 2),
  }) };
}

/** Gives every heading of a page a link to itself. */
const withAnchors = html => html.replace(/<h([234]) id="([^"]+)">([\s\S]*?)<\/h\1>/g, (_, level, id, text) =>
  `<h${level} id="${id}">${text} <a class="anchor" href="#${id}" aria-label="Link to this section">#</a></h${level}>`);

function docsLayout({ title, description, body, current, base, path: file, edit, headings = [] }) {
  const toDocs = base.slice(3);
  const list = nav.map(group => `<li><details open><summary class="nav-section">${escapeHtml(group.section)}</summary><ul>${group.pages.map(p =>
    `<li><a href="${toDocs}${p.page}.html"${p.page === current ? ' aria-current="page"' : ''}>${escapeHtml(p.label)}</a></li>`).join('')}</ul></details></li>`).join('');
  const contents = headings.length > 1
    ? `<nav class="contents" aria-label="On this page"><span class="nav-section">On this page</span><ul>${headings.map(h => `<li><a href="#${escapeHtml(h.id)}">${escapeHtml(h.text)}</a></li>`).join('')}</ul></nav>` : '';
  return layout({
    title: `${title} · Axylo`, description, base, path: file, section: 'docs', scripts: ['assets/docs.js'],
    body: `<details class="nav-mobile"><summary>All pages</summary><nav aria-label="Documentation, compact"><ul class="nav-list">${list}</ul></nav></details>
<div class="docs">
<nav class="nav-side" aria-label="Documentation"><ul class="nav-list">${list}</ul></nav>
<main id="main">
<article>
${withAnchors(body)}
</article>
${edit ? `<p class="edit"><a href="${sourceUrl(edit)}">Improve this page</a></p>` : ''}
</main>
${contents}
</div>`,
  });
}

/**
 * Where a link of a Markdown page leads on the site. Pages link to each other as `line.md#options`, which also works
 * on GitHub; `diagnostics.md#ax103` leads to that code's own page, and any other file to the repository.
 */
export function pageLink(url, directory, toDocs) {
  if (/^(https|mailto):/i.test(url) || url.startsWith('#')) return url;
  const [file, hash] = url.split('#');
  if (file === 'diagnostics.md' && /^ax\d{3}$/i.test(hash ?? '')) return `${toDocs}diagnostics/${hash.toUpperCase()}.html`;
  if (file.endsWith('.md') && pageNames.has(file.slice(0, -3))) return `${toDocs}${file.slice(0, -3)}.html${hash ? `#${hash}` : ''}`;
  return sourceUrl(repoPath(path.resolve(directory, file)), hash);
}

// ---------- directives ----------

function exampleFigure({ name, file, ids, context }, code = example => block(example.source.trimEnd(), example.ext)) {
  const example = context.examples.find(e => e.repoFile === repoPath(file));
  if (example?.name !== name) throw new Error(`No example ${name} at ${repoPath(file)}`);
  const list = items => new Intl.ListFormat('en').format(items);
  const notes = [
    example.raises.length && `Raises ${list(example.raises.map(code => `<a href="diagnostics/${code}.html">${code}</a>`))} on purpose.`,
    example.targets.length > 1 && `Draws into ${list(example.targets.map(id => `<code>#${id}</code>`))}.`,
    example.helpers.length && `Imports ${list(example.helpers.map(h => `<a href="${sourceUrl(`website/examples/${h}`)}">${h}</a>`))}, the data the examples share.`,
  ].filter(Boolean).join(' ');
  return `<figure class="example" id="${escapeHtml(uniqueId(`example-${name}`, ids))}">
<iframe src="examples/${name}.html" title="Live example: ${name}" loading="lazy" height="${360 * Math.max(1, example.targets.length)}"></iframe>
<figcaption><span>${notes}</span><a href="examples/${name}.html" aria-label="Open example ${name} on its own">Open</a><a href="${sourceUrl(example.repoFile)}" aria-label="Source of example ${name}">Source</a>${stackblitzForm(example)}</figcaption>
${code(example)}
</figure>`;
}

const DIRECTIVES = {
  /** `[example: name](../examples/name.ts)`: the running example over its source. */
  example: options => exampleFigure(options),

  /** `[frameworks: name](../examples/name.ts)`: the same, with a tab for the code in each framework. */
  frameworks: options => exampleFigure(options, example => tabs([
    { label: 'Vanilla', html: block(example.source.trimEnd(), 'ts') },
    ...frameworkVariants(example.source, options.page === 'getting-started' ? 'line' : options.page).map(v => ({ label: v.label, html: block(v.code, v.language) })),
  ], { group: 'framework', label: 'Framework', ids: options.ids })),

  /** `[api: axylo/charts/bar](source)`: the reference generated from the published declarations. */
  api({ name, file, link, options }) {
    if (!fs.existsSync(file)) throw new Error(`${repoPath(file)} does not exist`);
    options.push(...apiEntries(name));
    return apiSection(name, link);
  },

  /** `[source: title](../examples/node/check.mjs#L1-L16)`: a file, or some of its lines. */
  source({ name, file, lines }) {
    let text = fs.readFileSync(file, 'utf8').trimEnd();
    if (lines) {
      const [, from, to] = /^L(\d+)-L(\d+)$/.exec(lines).map(Number);
      const all = text.split('\n');
      if (from < 1 || to > all.length || from > to) throw new Error(`${repoPath(file)} has no lines ${lines}`);
      text = all.slice(from - 1, to).join('\n');
    }
    return `<figure class="source"><figcaption><a href="${sourceUrl(repoPath(file), lines)}">${escapeHtml(name)}</a></figcaption>${block(text, path.extname(file).slice(1))}</figure>`;
  },

  /** `[table: name](file it is generated from)`. */
  table({ name, file, link, context }) {
    const table = TABLES[name];
    if (!table || path.join(repoRoot, table.from) !== file) throw new Error(`No generated table "${name}" from ${repoPath(file)}`);
    return table.render(context, link);
  },
};

function htmlTable(caption, head, rows) {
  return `<div class="table-scroll" tabindex="0" role="region" aria-label="${escapeHtml(caption)}"><table><thead><tr>${head.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>
${rows.map(cells => `<tr>${cells.join('')}</tr>`).join('\n')}
</tbody></table></div>`;
}

const swatch = value => `<td class="colour"><span class="swatch" style="background: ${value}" aria-hidden="true"></span><code>${value}</code></td>`;

const SIZES = [
  ['line:with-base-css', '`line` from `axylo/charts/line`, with `axylo/base.css`'],
  ['root:line', '`line` from `axylo`: tooltip, guide, legend and end labels included'],
  ['line-base:with-base-css', '`line` from `axylo/charts/line-base`, with `axylo/base.css`'],
  ['axylo/charts/bar', '`axylo/charts/bar`'],
  ['axylo/charts/scatter', '`axylo/charts/scatter`'],
  ['axylo/charts/pie', '`axylo/charts/pie`'],
  ['axylo/charts/compact', '`axylo/charts/compact`'],
  ['dashboard:line+treemap+sunburst', 'Line, treemap and sunburst together'],
  ['axylo', 'Every export of `axylo`'],
  ['axylo/axylo.css', '`axylo/style.css`'],
  ['@axylo/react:line', '`AxyloLine` from `@axylo/react`, without React'],
  ['@axylo/ssr', '`@axylo/ssr`, without the charts'],
];

const LINE_ENTRIES = [
  ['root:line', '`line` from `axylo`', 'Tooltip, guide, legend, end labels, titles, dates and units'],
  ['axylo/charts/line', '`line` from `axylo/charts/line`', 'The chart. Add the features you list'],
  ['axylo/charts/line-base', '`line` from `axylo/charts/line-base`', 'The chart, without features. Experimental'],
  ['@axylo/react:line', '`AxyloLine` from `@axylo/react`', 'The chart and its component, without React. Add the features you list'],
  ['axylo/features/interactive', '`interactive` from `axylo/features/interactive`', 'Tooltip and guide. Shares part of its code with the chart'],
  ['axylo/axylo.css', '`axylo/style.css`', 'The stylesheet, once per page'],
];

const TABLES = {
  'chart entries': {
    from: 'website/data/nav.mjs',
    render: ({ sizes }) => htmlTable('Chart entries', ['Chart', 'Import', 'Minified and gzipped'], pages.filter(p => p.kinds).map(p => {
      const key = `axylo/charts/${p.page}`;
      return [`<th scope="row"><a href="${p.page}.html#api">${escapeHtml(p.label)}</a></th>`, `<td><code>${key}</code></td>`, `<td class="number">${kib(sizes.find(s => s.key === key).gzipBytes)}</td>`];
    })),
  },
  'line entries': {
    from: 'scripts/size.mjs',
    render: ({ sizes }) => htmlTable('Ways to import a line chart', ['Import', 'Comes with', 'Minified and gzipped'], LINE_ENTRIES.map(([key, name, features]) => [
      `<th scope="row">${renderInline(name)}</th>`, `<td>${renderInline(features)}</td>`, `<td class="number">${kib(sizes.find(s => s.key === key).gzipBytes)}</td>`,
    ])),
  },
  'reserved codes': {
    from: 'packages/axylo/src/shell/contracts.ts',
    render: () => `<p>${reserved.map(code => `<code>${code}</code>`).join(', ')}</p>`,
  },
  'diagnostic codes': {
    from: 'website/data/diagnostics.mjs',
    render: (_context, link) => htmlTable('Diagnostic codes', ['Code', 'Level', 'When', 'What is drawn'], diagnosticRows(link)),
  },
  'theme tokens': {
    from: 'website/data/tokens.mjs',
    render: ({ theme }) => htmlTable('Theme custom properties', ['Property', 'What it affects', 'Light', 'Dark'], tokens.map(t => [
      `<th scope="row"><code>${t.name}</code></th>`, `<td class="wide">${renderInline(t.affects)}</td>`,
      ...(t.default ? [swatch(theme.light[t.default]), swatch(theme.dark[t.default])] : [`<td colspan="2">${renderInline(t.unset)}</td>`]),
    ])),
  },
  sizes: {
    from: 'scripts/size.mjs',
    render: ({ sizes }) => htmlTable('Bundle sizes', ['Import', 'Minified and gzipped', 'Limit in CI'], SIZES.map(([key, name]) => [
      `<th scope="row">${renderInline(name)}</th>`, `<td class="number">${kib(sizes.find(s => s.key === key).gzipBytes)}</td>`, `<td class="number">${kib(capOf(key))}</td>`,
    ])),
  },
};

