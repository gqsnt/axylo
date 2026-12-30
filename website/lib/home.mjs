/** The home page. Its code samples are the files that run on it, and its sizes are measured from them. */
import fs from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import { build } from 'esbuild';
import { block, kib } from './docs.mjs';
import { layout } from './layout.mjs';
import { websiteRoot } from './repo.mjs';
import { comparison } from './results.mjs';

const home = path.join(websiteRoot, 'home');
const read = file => fs.readFileSync(path.join(home, file), 'utf8').trimEnd();

const STEPS = [
  { id: 'draw', label: 'Draw', text: 'A responsive chart with axes, keyboard reading, a written summary and a data table.' },
  { id: 'read', label: 'Read', text: 'A tooltip and a guide that snap to the data.' },
  { id: 'explore', label: 'Explore', text: 'Zoom with the wheel, a pinch or the keyboard, and drag to pan.' },
  { id: 'follow', label: 'Follow', text: 'A live window that slides as samples arrive.' },
];

const FRAMEWORKS = [
  ['React', 'react', '@axylo/react'], ['Vue', 'vue', '@axylo/vue'], ['Svelte', 'svelte', '@axylo/svelte'],
  ['Solid', 'solid', '@axylo/solid'], ['Preact', 'preact', '@axylo/preact'],
  ['Web Components', 'ssr-web-components', '@axylo/web-components'], ['Server rendering', 'ssr-web-components', '@axylo/ssr'],
  ['No framework', 'getting-started', 'axylo'],
];

/** What a page downloads for a step: minified and gzipped, its CSS-in-JS included, the stylesheet not. */
async function stepSize(id) {
  const { outputFiles } = await build({
    entryPoints: [path.join(home, `steps/${id}.ts`)], absWorkingDir: websiteRoot, bundle: true, minify: true, format: 'esm',
    target: 'es2022', conditions: ['production'], tsconfigRaw: {}, write: false, logLevel: 'error',
  });
  return gzipSync(outputFiles[0].contents, { level: 9 }).length;
}

export async function homePage() {
  const steps = await Promise.all(STEPS.map(async step => ({ ...step, bytes: await stepSize(step.id) })));
  const largest = Math.max(...steps.map(step => step.bytes));
  const command = text => `<div class="command"><pre tabindex="0" aria-label="Command"><code>${text}</code></pre><button class="copy" type="button">Copy</button></div>`;
  return layout({
    title: 'Axylo: charts for TypeScript', base: '', strict: true, styles: ['home.css'], scripts: ['assets/home/home.js'],
    description: 'Axylo draws fast, accessible SVG charts from one small TypeScript library, with integrations for React, Vue, Svelte, Solid and Preact.',
    body: `<main id="main" class="home">
<section class="hero">
<div>
<h1>Good charts.<br><em>Room to grow.</em></h1>
<p class="lead">A TypeScript charting library that looks right on the first line of code, can be read without a mouse, and only ships what you import.</p>
${command('npm install axylo')}
${command('bun add axylo')}
<p class="small">Version 1.0 is not on npm yet. <a href="docs/getting-started.html#install">Try it from source</a> until it is.</p>
<p class="actions"><a class="button primary" href="docs/getting-started.html">Get started</a><a class="button" href="gallery/index.html">See every chart</a></p>
</div>
<div class="panel">
<div class="panel-head"><h2>Revenue by plan</h2><button id="table" type="button">View data</button></div>
<div id="chart" class="chart"></div>
</div>
</section>

<section>
<div class="intro"><h2>The defaults are the design.</h2><p>This is all the code behind the chart above. Compact ticks, calendar dates, direct labels, a tooltip and keyboard reading come with it.</p></div>
<div class="columns">
<div class="code">${block(read('hero.ts').replace('export const', 'const'), 'ts')}</div>
<ul class="points">
<li><h3>True to the data</h3><p>A missing value is a gap, not a zero. Anything the chart cannot draw as given is reported with a code that <a href="docs/diagnostics.html">explains itself</a>.</p></li>
<li><h3>Readable by everyone</h3><p>One tab stop, arrow keys to move between points, a written summary and a data table, in <a href="docs/accessibility.html">every full chart</a>.</p></li>
<li><h3>At home in your page</h3><p>Real SVG that follows your fonts, your colour scheme and <a href="docs/theming.html">your CSS variables</a>, and works under a strict Content Security Policy like the one on this page.</p></li>
<li><h3>Nothing else to install</h3><p>No runtime dependencies. ES modules with complete types, and a single file for a script tag.</p></li>
</ul>
</div>
</section>

<section>
<div class="intro"><h2>Pay for what you use.</h2><p>Start from a chart and add the capabilities your product needs. Each step below is a real module, measured on its own.</p></div>
<div class="panel columns" id="steps">
<div>
<div class="steps" role="group" aria-label="Capabilities">
${steps.map((step, i) => `<button class="step" type="button" value="${step.id}" aria-pressed="${i === 0}" disabled><span>${step.label}</span><svg width="100%" height="8" aria-hidden="true"><rect width="${(100 * step.bytes / largest).toFixed(1)}%" height="8" rx="3"/></svg><span>${kib(step.bytes)}</span></button>`).join('\n')}
</div>
<div id="step-chart" class="chart"></div>
</div>
<div>
${steps.map((step, i) => `<div data-step="${step.id}"${i ? ' hidden' : ''}><p>${step.text}</p><div class="code">${block(read(`steps/${step.id}.ts`), 'ts')}</div></div>`).join('\n')}
<p class="small">JavaScript, minified and gzipped, everything from Axylo included. The stylesheet they share is separate. <a href="docs/stability.html#size">More sizes</a></p>
</div>
</div>
</section>

<section id="live">
<div class="intro"><h2>Live and large.</h2><p>Follow a stream, link charts together, or zoom into a million samples without losing the one that matters.</p></div>
<div class="columns">
<div class="panel">
<div class="panel-head"><h3>One sample a second</h3><button id="pause" type="button" disabled>Pause</button></div>
<div id="requests" class="chart short"></div>
<div id="latency" class="chart short"></div>
<p class="small">Pause, then zoom either chart with the wheel. The other follows.</p>
</div>
<div class="panel">
<div class="panel-head"><h3>One spike among many</h3><div class="toggles" id="samples" role="group" aria-label="Samples"><button class="toggle" type="button" value="1000" aria-pressed="true" disabled>1K</button><button class="toggle" type="button" value="100000" aria-pressed="false" disabled>100K</button><button class="toggle" type="button" value="1000000" aria-pressed="false" disabled>1M</button></div></div>
<div id="dense" class="chart tall"></div>
<p class="small">Generated data, drawn as SVG on this page.</p>
</div>
</div>
</section>

<section>
<div class="intro"><h2>Fast where dashboards are slow.</h2><p>Main-thread work for the same line charts, median of repeated runs in Chrome. uPlot still draws a single dense chart faster. <a href="benchmarks/index.html">See all the results</a>, including those.</p></div>
<div class="comparisons">${comparison('dashboard')}${comparison('update')}${comparison('stream')}</div>
</section>

<section>
<div class="intro"><h2>In the framework you use.</h2><p>Thin packages that mount, update and clean up the same charts. Each has a <a href="docs/frameworks.html">guide and a complete example app</a>.</p></div>
<ul class="frameworks">${FRAMEWORKS.map(([name, page, pkg]) => `<li><a href="docs/${page}.html">${name}</a><code>${pkg}</code></li>`).join('')}</ul>
</section>
</main>`,
  });
}
