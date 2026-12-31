/** The benchmarks page, and the comparison on the home page, from benchmarks/results.json. */
import fs from 'node:fs';
import path from 'node:path';
import { layout } from './layout.mjs';
import { escapeHtml } from './markdown.mjs';
import { repoRoot, sourceUrl } from './repo.mjs';

export const results = JSON.parse(fs.readFileSync(path.join(repoRoot, 'benchmarks/results.json'), 'utf8'));

const amount = (value, unit) => unit === 'KiB' && value >= 1024 ? `${(value / 1024).toFixed(1)} MiB` : `${value} ${unit}`;

/** One workload as bars from zero, shortest first. */
export function comparison(id, { heading = 'h3' } = {}) {
  const workload = results.workloads.find(w => w.id === id);
  const rows = results.libraries.map(library => ({ ...library, ...workload.results[library.id] })).sort((a, b) => a.median - b.median);
  const longest = rows.at(-1).median;
  return `<figure class="comparison"><figcaption><${heading}>${escapeHtml(workload.name)}</${heading}><p>${escapeHtml(workload.detail)}</p></figcaption>
<table><thead class="visually-hidden"><tr><th scope="col">Library</th><td></td><th scope="col">Median</th></tr></thead><tbody>${rows.map(row => `<tr${row.id === 'axylo' ? ' class="own"' : ''}><th scope="row">${escapeHtml(row.name)}</th><td><svg width="100%" height="12" aria-hidden="true"><rect width="${(100 * row.median / longest).toFixed(2)}%" height="12" rx="3"/></svg></td><td>${amount(row.median, workload.unit)}</td></tr>`).join('')}</tbody></table></figure>`;
}

export function benchmarksPage() {
  const { environment } = results;
  const date = new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(results.date));
  const versions = results.libraries.map(l => `${l.name} ${l.version}`).join(', ');
  return layout({
    title: 'Benchmarks · Axylo', description: 'Axylo compared with uPlot, Chart.js and ECharts on line charts: drawing, updating, streaming, hovering, memory and download size.',
    base: '../', path: 'benchmarks/index.html', section: 'benchmarks', strict: true,
    body: `<main id="main" class="page">
<h1>Benchmarks</h1>
<p class="lead">The same line charts in four libraries. Shorter is better. Times are the main thread's work for script, style, layout and paint, as the median of ${results.samples} fresh pages.</p>
<div class="comparisons">
${results.workloads.map(w => comparison(w.id, { heading: 'h2' })).join('\n')}
</div>
<section class="prose">
<h2>How to read this</h2>
<p>uPlot is a small canvas library made for time series. It is the smallest download here and the fastest on a single chart, most clearly on dense data. Axylo draws SVG, so its marks can be styled with CSS and print sharply, and its times include the summary and keyboard support of each chart. It leads when there are many charts, and when they update or stream.</p>
<p>Work outside the main thread, such as rasterising and compositing, is not counted. Memory is the JavaScript and DOM heap; the bitmaps behind a canvas and the browser's layout data for SVG live elsewhere and are not in it. Your data and your machine will give other numbers, so measure what you ship.</p>
<h2>Run it yourself</h2>
<p>Measured on ${date} with ${escapeHtml(environment.browser)}, on ${escapeHtml(environment.cpu)}. Versions: ${escapeHtml(versions)}. An empty frame costs ${results.emptyFrame} ms in this setup and is included in every time.</p>
<p><a href="${sourceUrl('benchmarks')}">The harness, its method and the raw results</a> are in the repository.</p>
</section>
</main>`,
  });
}
