/** The API reference: the tables api.mjs reads from the published declarations, as HTML and as search entries. */
import { chartApi, moduleApi, typeApi } from './api.mjs';
import { block } from './code.mjs';
import { escapeHtml, renderInline } from './markdown.mjs';

/** Types a reader of the pages does not write or receive. */
const INTERNAL = /Host$/;

/** A type as code, in which the names of the page's own tables are links. */
function typeCode(type, names) {
  if (!names.size) return `<code>${escapeHtml(type)}</code>`;
  return `<code>${type.split(new RegExp(`\\b(${[...names].join('|')})\\b`)).map((part, i) => i % 2 ? `<a href="#${part}">${part}</a>` : escapeHtml(part)).join('')}</code>`;
}

function table(name, rows, names, link) {
  return `<div class="table-scroll" tabindex="0" role="region" aria-label="${escapeHtml(`Table: ${name}`)}"><table class="api"><thead><tr><th scope="col">Option</th><th scope="col">Type</th><th scope="col">Default / Notes</th></tr></thead><tbody>
${rows.map(row => `<tr id="${escapeHtml(`${name}.${row.name}`)}"><th scope="row"><code>${escapeHtml(row.name)}</code>${row.optional || row.method ? '' : ' <span class="required">required</span>'}</th><td class="type">${typeCode(row.type, names)}</td><td class="wide">${renderInline(row.doc, link)}</td></tr>`).join('\n')}
</tbody></table></div>`;
}

const section = (t, names, link) => `<h3 id="${t.name}"><code>${t.name}</code></h3>
${t.doc ? `<p>${renderInline(t.doc, link)}</p>\n` : ''}${table(t.name, t.rows, names, link)}`;

/** The reference of a chart page: how to import the chart, what each function draws, and its options. */
function chartSection(page, link) {
  const api = chartApi(page);
  const names = new Set(api.tables.map(t => t.name));
  const list = api.functions.map(f => f.name).join(', ');
  return `${block(`import { ${list} } from "axylo";\n// or without the default features:\nimport { ${list} } from "${api.specifier}";`, 'ts')}
${api.functions.map(f => `<p><code>${f.name}(element, options, settings?)</code> ${renderInline(f.doc, link)}</p>`).join('\n')}
${api.tables.map(t => section(t, names, link)).join('\n')}`;
}

/** The reference of a module such as `axylo/stats`: its functions, constants and types. */
function moduleSection(specifier, link) {
  const api = moduleApi(specifier);
  const types = api.types.filter(t => !INTERNAL.test(t.name));
  const names = new Set(types.map(t => t.name));
  return `${api.functions.map(f => `<h3 id="fn-${f.name}"><code>${f.name}()</code></h3>
${f.doc ? `<p>${renderInline(f.doc, link)}</p>\n` : ''}${block(f.signatures.join('\n'), 'ts')}`).join('\n')}
${api.constants.map(c => `<h3 id="${c.name}"><code>${c.name}</code></h3>
${c.doc ? `<p>${renderInline(c.doc, link)}</p>\n` : ''}${c.type ? `<p>${typeCode(c.type, names)}</p>` : ''}`).join('\n')}
${types.map(t => section(t, names, link)).join('\n')}`;
}

/** The table of a root type. A chart function takes its options apart from the settings, so theirs leaves them out. */
function rootType(name) {
  const type = typeApi(name);
  return name === 'MountOptions' ? { ...type, rows: type.rows.filter(row => row.name !== 'options') } : type;
}

/**
 * What `[api: name](source)` becomes. A name is a chart entry (`axylo/charts/bar`), another module (`axylo/stats`), or a
 * type the package root exports (`MountOptions`).
 */
export function apiSection(name, link) {
  if (name.startsWith('axylo/charts/')) return chartSection(name.slice('axylo/charts/'.length), link);
  if (name.startsWith('axylo/')) return moduleSection(name, link);
  return section(rootType(name), new Set(), link);
}

/** Search entries of what `apiSection(name)` shows: one per table row and function. */
export function apiEntries(name) {
  const row = t => t.rows.map(r => ({ title: r.name, hash: `${t.name}.${r.name}`, text: r.doc, parent: t.name }));
  if (name.startsWith('axylo/charts/')) return chartApi(name.slice('axylo/charts/'.length)).tables.flatMap(row);
  if (!name.startsWith('axylo/')) return row(rootType(name));
  const api = moduleApi(name);
  return [
    ...api.functions.map(f => ({ title: `${f.name}()`, hash: `fn-${f.name}`, text: f.doc, parent: name })),
    ...api.types.filter(t => !INTERNAL.test(t.name)).flatMap(row),
  ];
}
