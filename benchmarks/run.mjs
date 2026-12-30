// Compares Axylo with uPlot, Chart.js and ECharts on line charts, in the Chrome installed on this machine.
//
//   npm run build                          (repository root, once)
//   npm ci && npm start                    (here) prints the tables and writes results.json
//   npm start -- --samples 3 --dry-run     a quick look that leaves results.json alone
//
// README.md explains what is measured and what is not.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { gzipSync } from 'node:zlib';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';

const here = import.meta.dirname;
const { values: flags } = parseArgs({ options: { samples: { type: 'string', default: '15' }, 'dry-run': { type: 'boolean', default: false } } });
const samples = Number(flags.samples);

const version = name => JSON.parse(fs.readFileSync(path.join(here, name === 'axylo' ? '../packages/axylo' : `node_modules/${name}`, 'package.json'), 'utf8')).version;
const libraries = [
  { id: 'axylo', name: 'Axylo', version: version('axylo') },
  { id: 'uplot', name: 'uPlot', version: version('uplot') },
  { id: 'chartjs', name: 'Chart.js', version: version('chart.js') },
  { id: 'echarts', name: 'ECharts', version: version('echarts') },
];

/** One consumer bundle per library: production, minified, tree-shaken. */
async function bundle(id, contents) {
  const result = await build({
    stdin: { contents, resolveDir: here, loader: 'js' }, absWorkingDir: here, bundle: true, minify: true, format: 'esm', target: 'es2022',
    conditions: ['production'], define: { 'process.env.NODE_ENV': '"production"' }, outdir: 'out', write: false, logLevel: 'error',
    alias: { library: `./libraries/${id}.js` },
  });
  const text = extension => result.outputFiles.find(file => file.path.endsWith(extension))?.text ?? '';
  return { js: text('.js'), css: text('.css') };
}

const browser = await chromium.launch({ channel: 'chrome', args: ['--js-flags=--expose-gc'] });
const page = {};
for (const { id } of libraries) {
  const { js, css } = await bundle(id, "import './page.js';");
  page[id] = `<!doctype html><meta charset="utf-8"><style>
    body { margin: 0; font: 14px sans-serif; display: grid; grid-template-columns: repeat(4, 480px); }
    .host { width: 480px; height: 260px; overflow: hidden; position: relative; }
    ${css}</style><body></body><script type="module">${js.replaceAll('</script', '<\\/script')}</script>`;
}

/** Opens a fresh page, so every sample pays for its first run as a reader's page would. */
async function open(id) {
  const context = await browser.newContext({ viewport: { width: 1920, height: 1600 }, deviceScaleFactor: 1 });
  const tab = await context.newPage();
  const errors = [];
  tab.on('pageerror', error => errors.push(error.message));
  await tab.setContent(page[id]);
  await tab.waitForFunction(() => window.bench);
  const devtools = await context.newCDPSession(tab);
  await devtools.send('Performance.enable');
  const taskTime = async () => (await devtools.send('Performance.getMetrics')).metrics.find(m => m.name === 'TaskDuration').value * 1000;
  return {
    tab,
    devtools,
    run: (name, ...args) => tab.evaluate(([method, rest]) => window.bench[method](...rest), [name, args]),
    /** Main-thread time spent in `action`: script, style, layout and paint, in milliseconds. */
    async time(action) {
      const before = await taskTime();
      await action();
      return await taskTime() - before;
    },
    async close() {
      if (errors.length > 0) throw new Error(`${id}: ${errors.join('; ')}`);
      if (!await tab.evaluate(() => window.bench.drawn())) throw new Error(`${id} drew nothing`);
      await context.close();
    },
  };
}

const mounting = (count, length, series) => async chart => {
  await chart.run('prepare', count, length, series);
  return chart.time(() => chart.run('mount'));
};
const APPENDS = 120;
const MOVES = 60;

const workloads = [
  { id: 'mount', name: 'Draw one chart', detail: '2 series of 1,000 points', unit: 'ms', sample: mounting(1, 1000, 2) },
  { id: 'dashboard', name: 'Draw a dashboard', detail: '24 charts, 2 series of 200 points each', unit: 'ms', sample: mounting(24, 200, 2) },
  { id: 'dense', name: 'Draw dense data', detail: '1 series of 100,000 points', unit: 'ms', sample: mounting(1, 100_000, 1) },
  {
    id: 'update', name: 'Update a dashboard', detail: 'new data for all 24 charts', unit: 'ms',
    async sample(chart) {
      await chart.run('prepare', 24, 200, 2);
      await chart.run('mount');
      const time = await chart.time(() => chart.run('update'));
      if (!await chart.run('updates')) throw new Error('A chart ignored its new data');
      return time;
    },
  },
  {
    id: 'stream', name: 'Stream', detail: `per append, 2 series in a window of 1,000 points, ${APPENDS} appends`, unit: 'ms',
    async sample(chart) {
      await chart.run('mountStream', 1000, 2);
      const time = await chart.time(() => chart.run('append', APPENDS));
      if (!await chart.run('appends', 10)) throw new Error('A chart ignored its new points');
      return time / APPENDS;
    },
  },
  {
    id: 'hover', name: 'Hover', detail: `per pointer move, 2 series of 1,000 points, ${MOVES} moves`, unit: 'ms',
    async sample(chart) {
      await chart.run('prepare', 1, 1000, 2);
      await chart.run('mount');
      await chart.tab.mouse.move(100, 120);
      return await chart.time(async () => {
        for (let i = 0; i < MOVES; i++) {
          await chart.tab.mouse.move(100 + 5 * i, 120);
          await chart.run('empty');
        }
      }) / MOVES;
    },
  },
  {
    id: 'memory', name: 'Memory', detail: 'JavaScript and DOM heap kept by the 24-chart dashboard', unit: 'KiB',
    async sample(chart) {
      const heap = async () => {
        for (let i = 0; i < 3; i++) await chart.devtools.send('HeapProfiler.collectGarbage');
        const { usedSize, embedderHeapUsedSize = 0, backingStorageSize = 0 } = await chart.devtools.send('Runtime.getHeapUsage');
        return (usedSize + embedderHeapUsedSize + backingStorageSize) / 1024;
      };
      await chart.run('prepare', 24, 200, 2);
      const before = await heap();
      await chart.run('mount');
      return await heap() - before;
    },
  },
];

const quantile = (sorted, q) => {
  const at = (sorted.length - 1) * q;
  return sorted[Math.floor(at)] + (sorted[Math.ceil(at)] - sorted[Math.floor(at)]) * (at % 1);
};
const round = value => Number(value.toPrecision(3));
const summary = values => {
  const sorted = [...values].sort((a, b) => a - b);
  return { median: round(quantile(sorted, 0.5)), low: round(quantile(sorted, 0.25)), high: round(quantile(sorted, 0.75)) };
};

const load = os.loadavg()[0];
const measured = [];
for (const { id, name, detail, unit, sample } of workloads) {
  const values = Object.fromEntries(libraries.map(library => [library.id, []]));
  for (let round = -1; round < samples; round++) {
    // The order rotates, so no library always follows the same one. The first round warms the browser up.
    for (let i = 0; i < libraries.length; i++) {
      const library = libraries[(i + round + libraries.length) % libraries.length];
      const chart = await open(library.id);
      const value = await sample(chart);
      await chart.close();
      if (round >= 0) values[library.id].push(value);
    }
  }
  const results = Object.fromEntries(libraries.map(library => [library.id, summary(values[library.id])]));
  measured.push({ id, name, detail, unit, results });
  console.log(`${name}: ${detail} (${unit})`);
  console.table(Object.fromEntries(libraries.map(library => [library.name, results[library.id]])));
}

const empty = [];
for (let i = 0; i < samples; i++) {
  const chart = await open('axylo');
  await chart.run('prepare', 1, 1000, 2);
  empty.push(await chart.time(() => chart.run('empty')));
  await chart.run('mount');
  await chart.close();
}

const size = {};
for (const { id } of libraries) {
  const { js, css } = await bundle(id, "export { mount } from 'library';");
  size[id] = { median: round((gzipSync(js, { level: 9 }).length + (css ? gzipSync(css, { level: 9 }).length : 0)) / 1024) };
}
measured.push({ id: 'size', name: 'Download', detail: 'this line chart with tooltip and legend, minified and gzipped, with its stylesheet', unit: 'KiB', results: size });
console.log('Download (KiB)', size);

const results = {
  date: new Date().toISOString().slice(0, 10),
  samples,
  environment: {
    browser: `Chrome ${browser.version()}, headless`,
    cpu: os.cpus()[0].model.trim(),
    os: `${os.type()} ${os.release()}`,
    node: process.version,
    loadAverage: round(load),
    revision: execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: here, encoding: 'utf8' }).trim(),
  },
  libraries,
  emptyFrame: summary(empty).median,
  workloads: measured,
};
await browser.close();
if (!flags['dry-run']) fs.writeFileSync(path.join(here, 'results.json'), JSON.stringify(results, null, 2) + '\n');
console.log(`Empty frame: ${results.emptyFrame} ms. ${flags['dry-run'] ? 'Dry run: results.json unchanged.' : 'Wrote results.json.'}`);
