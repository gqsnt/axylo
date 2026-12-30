/** The reference pages of the diagnostic codes, from data/diagnostics.mjs and what the library reports for each input. */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { diagnostics } from '../data/diagnostics.mjs';
import { escapeHtml, renderInline } from './markdown.mjs';
import { repoRoot } from './repo.mjs';

const LEVELS = {
  error: 'The input did not meet a requirement of the chart.',
  warning: 'The chart may omit values or use a fallback.',
  hint: 'The chart reports a condition that may affect readability or performance.',
};

/** A built package's development entry, whose diagnostics carry explanatory messages. */
function development(directory) {
  const root = path.join(repoRoot, 'packages', directory);
  const entry = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).exports['.'].development;
  return import(pathToFileURL(path.join(root, entry)).href);
}

/** Runs every documented input, checks that it does what its entry says, and returns the messages it reported, by code. */
export async function reportedMessages() {
  const [axylo, { renderToString }] = await Promise.all([development('axylo'), development('ssr')]);
  return new Map(diagnostics.map(entry => [entry.code, [entry, ...(entry.cases ?? [])].map(input => {
    const where = `${entry.code} (${input.label ?? 'minimal input'})`;
    const options = new Function(`return (${input.options})`)();
    const run = strict => {
      const found = [];
      const sink = { report: diagnostic => found.push(diagnostic) };
      let ok = true;
      if (input.size) renderToString(axylo[input.driver], { ...options, strict }, { ...input.size, sink });
      else ok = axylo[input.driver].prepare({ ...options, strict }, sink).ok;
      const rejected = input.rejects === 'always' || (strict && input.rejects === 'strict');
      const matching = found.filter(d => d.code === entry.code && d.severity === entry.level &&
        d.field === input.field && d.index === input.index && d.count === input.count);
      if (ok === rejected || matching.length === 0 || matching.some(d => !d.message)) {
        throw new Error(`${where}, strict: ${strict}: expected ${entry.level} ${entry.code}, got ${JSON.stringify(found)}`);
      }
      return matching.map(d => `${d.code} (${d.severity}): ${d.message}`);
    };
    run(true);
    return run(false);
  })]));
}

export const levelBadge = level => `<span class="level level-${level}">${escapeHtml(level)}</span>`;

function inputCode({ driver, options, size }) {
  return size
    ? `import { ${driver} } from "axylo";\nimport { renderToString } from "@axylo/ssr";\n\nconst { diagnostics } = renderToString(${driver}, ${options}, { width: ${size.width}, height: ${size.height} });`
    : `import { ${driver} } from "axylo";\n\nconst diagnostics = [];\n${driver}.prepare(${options}, {\n  report: (diagnostic) => diagnostics.push(diagnostic),\n});`;
}

/** The facts of one input: the ones the build and the tests check. */
function outcome(input, name) {
  const rows = [
    ['Field', input.field && `<code>${escapeHtml(input.field)}</code>`],
    ['Index', input.index],
    ['Count', input.count],
    ['Result', input.rejects === 'always' ? 'Rejected.'
      : input.rejects === 'strict' ? 'Drawn by default. Rejected with <code>strict: true</code>.'
        : 'Drawn, also with <code>strict: true</code>.'],
  ].filter(([, value]) => value !== undefined);
  return `<div class="table-scroll" tabindex="0" role="region" aria-label="${escapeHtml(name)}"><table><tbody>${rows.map(([key, value]) => `<tr><th scope="row">${key}</th><td>${value}</td></tr>`).join('')}</tbody></table></div>`;
}

/** The article of one code. `block` renders code, `prose` Markdown. */
export function diagnosticArticle(entry, messages, { block, prose }) {
  const at = diagnostics.indexOf(entry);
  const output = i => `<div id="output-${i}">${block(messages[i].join('\n'), 'text')}</div>`;
  const cases = (entry.cases ?? []).map((input, i) => `<h3 id="case-${i + 1}">${escapeHtml(input.label)}</h3>
${block(inputCode(input), 'js')}
${output(i + 1)}
${outcome(input, `Result: ${input.label}`)}`).join('\n');
  const neighbour = (other, rel, text) => other ? `<a rel="${rel}" href="${other.code}.html">${text(other.code)}</a>` : '<span></span>';
  return `<p class="crumb"><a href="../diagnostics.html">Diagnostics</a> › ${entry.code}</p>
<h1 id="top">${entry.code}: ${escapeHtml(entry.title)}</h1>
<p>${levelBadge(entry.level)} ${LEVELS[entry.level]}</p>
${output(0)}
<h2 id="cause">Cause</h2>
${prose(entry.condition)}
<h2 id="result">What the chart does</h2>
${prose(entry.drawn)}
<h2 id="fix">How to fix it</h2>
${prose(entry.fix)}
<h2 id="example">An input that raises it</h2>
${block(inputCode(entry), 'js')}
${outcome(entry, 'Result')}
${cases && `<h2 id="other-cases">Other inputs that raise it</h2>\n${cases}`}
<nav class="pager" aria-label="Previous and next code">${neighbour(diagnostics[at - 1], 'prev', code => `← ${code}`)}${neighbour(diagnostics[at + 1], 'next', code => `${code} →`)}</nav>`;
}

/** The index of codes on the Diagnostics page. */
export function diagnosticRows(link) {
  return diagnostics.map(d => [
    `<th scope="row"><a href="diagnostics/${d.code}.html">${d.code}</a></th>`, `<td>${levelBadge(d.level)}</td>`,
    `<td>${renderInline(d.condition, link)}</td>`, `<td>${renderInline(d.drawn, link)}</td>`,
  ]);
}
