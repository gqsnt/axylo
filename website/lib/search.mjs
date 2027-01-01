/** The search index: assets/site.js downloads it when a reader opens the search. */
import { diagnostics, reserved } from '../data/diagnostics.mjs';
import { plainText } from './markdown.mjs';

const short = text => {
  const plain = plainText(text).replace(/\s+/g, ' ').trim();
  return plain.length <= 110 ? plain : `${plain.slice(0, 109).replace(/\s+\S*$/, '')}…`;
};

/**
 * Entries `[kind, title, url, context, text]`, the likelier answers first. `pages` are `{ entry, title, description,
 * headings, options }` of the documentation, where `options` come from the API reference.
 */
export function searchIndex(pages) {
  const name = page => page.entry.kinds ? page.entry.label : page.title;
  const url = page => `docs/${page.entry.page}.html`;
  return JSON.stringify([
    ...pages.map(page => [page.entry.kinds ? 'Chart' : 'Page', page.title, url(page), '', short(page.entry.use ?? page.description)]),
    ['Page', 'Gallery', 'gallery/index.html', '', 'Every chart type, drawn live'],
    ['Page', 'Benchmarks', 'benchmarks/index.html', '', 'Axylo compared with uPlot, Chart.js and ECharts'],
    ...pages.flatMap(page => page.headings.filter(h => h.level > 1).map(h => ['Section', h.text, `${url(page)}#${h.id}`, name(page), ''])),
    ...diagnostics.map(d => ['Code', d.code, `docs/diagnostics/${d.code}.html`, plainText(d.title), short(d.condition)]),
    ...reserved.map(code => ['Code', code, 'docs/diagnostics.html#reserved-codes', 'Reserved', 'No chart reports it in this version.']),
    ...pages.flatMap(page => page.options.map(o => [o.title.endsWith('()') ? 'Function' : 'Option', o.title, `${url(page)}#${o.hash}`, `${name(page)} · ${o.parent}`, short(o.text)])),
  ]);
}
