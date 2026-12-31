// What a consumer downloads, minified and gzipped, measured from the packed tarballs.
//
//   node scripts/size.mjs            pack packages/*/dist, measure and print every entry
//   node scripts/size.mjs --check    the same, and exit 1 when an entry exceeds its byte cap in size-caps.json
//   node scripts/size.mjs --modules  add a per-module breakdown of `export * from 'axylo'`
//   node scripts/size.mjs --json     print the rows as JSON
//
// Each JavaScript entry is built the way a consumer's bundler would build it: esbuild, minified, with the
// `production` condition, resolving only the unpacked tarballs. Stylesheets and the script-tag file are measured
// as shipped.
import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import { PRODUCTION, hierarchyMessagesPlugin, stylesheetPlugin, stylesheets } from './build.mjs';
import { fixtureGuard, pack } from './pack.mjs';
import caps from './size-caps.json' with { type: 'json' };

const root = path.resolve(import.meta.dirname, '..');
const unpacked = path.join(root, 'tests/packed/.packed');
const gzip = bytes => gzipSync(bytes, { level: 9 }).length;

const CHARTS = ['line', 'line-base', 'area', 'bar', 'histogram', 'scatter', 'donut', 'pie', 'treemap', 'sunburst', 'cartesian', 'candlestick', 'heatmap', 'bubble', 'waterfall', 'lollipop', 'dumbbell', 'slope', 'calendar', 'radar', 'polar-bar', 'gauge', 'bullet', 'funnel', 'sankey', 'chord', 'tree', 'graph', 'parallel', 'boxplot', 'violin', 'ridgeline', 'horizon', 'compact'];
const FEATURES = ['tooltip', 'crosshair', 'animate', 'interactive', 'zoom', 'brush', 'chrome', 'stream'];
const CORE = ['axylo', 'axylo/*'];
const FRAMEWORKS = ['react', 'react-dom', 'vue', 'svelte', 'solid-js', 'preact', 'preact/hooks'];

const everything = (specifier, external) => ({ key: specifier, contents: `export * from '${specifier}';`, external });
const bare = (specifier, external) => ({ key: `bare:${specifier}`, contents: `import '${specifier}';`, external });

/**
 * What is measured. `key` names the cap in size-caps.json, `contents` is the consumer's module and `css` a linked
 * stylesheet. The framework entries count one wrapped line chart with everything Axylo it needs, without the
 * framework itself.
 */
const ENTRIES = [
  { key: 'root:line', contents: "export { line } from 'axylo';" },
  { key: 'line:with-base-css', contents: "export { line } from 'axylo/charts/line';", css: 'base.css' },
  { key: 'line-base:with-base-css', contents: "export { line } from 'axylo/charts/line-base';", css: 'base.css' },
  { key: 'dashboard:line+treemap+sunburst', contents: "export { line } from 'axylo/charts/line'; export { treemap } from 'axylo/charts/treemap'; export { sunburst } from 'axylo/charts/sunburst';" },
  everything('axylo'),
  ...CHARTS.map(name => everything(`axylo/charts/${name}`)),
  ...FEATURES.map(name => everything(`axylo/features/${name}`)),
  ...['polar', 'funnel', 'flow', 'network', 'parallel', 'shell', 'hydrate', 'stats', 'sync', 'export'].map(name => everything(`axylo/${name}`)),
  ...['@axylo/ssr', '@axylo/ssr/client', '@axylo/web-components'].map(name => everything(name, CORE)),
  everything('@axylo/framework-core', CORE),
  ...['react', 'vue', 'solid', 'preact'].map(name => ({ key: `@axylo/${name}:line`, contents: `export { AxyloLine } from '@axylo/${name}';`, external: FRAMEWORKS })),
  { key: '@axylo/svelte:line', contents: "export { axyloLine } from '@axylo/svelte';", external: FRAMEWORKS },
  bare('axylo'),
  bare('axylo/hydrate'),
  bare('axylo/features/animate'),
  ...['line-base', 'boxplot', 'violin', 'ridgeline', 'horizon'].map(name => bare(`axylo/charts/${name}`)),
  ...['ssr', 'web-components', 'framework-core', 'react', 'vue', 'svelte', 'solid', 'preact'].map(name => bare(`@axylo/${name}`, [...CORE, ...FRAMEWORKS])),
  { key: 'script-tag', js: 'axylo.iife.min.js', css: 'axylo.css' },
  { key: 'axylo/axylo.css', css: 'axylo.css' },
  { key: 'axylo/base.css', css: 'base.css' },
];

/** The gzip-9 byte cap of an entry. A linked line chart is capped by the sum of its two parts. */
export function capOf(key) {
  if (key === 'line:with-base-css') return capOf('axylo/charts/line') + capOf('axylo/base.css');
  const cap = caps.gzip9Bytes[key];
  if (!Number.isSafeInteger(cap) || cap < 0) throw new Error(`Missing or invalid gzip-9 cap for ${key} in scripts/size-caps.json`);
  return cap;
}

/** Measures every entry from `directory`/node_modules: the unpacked tarballs, or the build when given the repository. */
export async function measure(directory = unpacked) {
  const shipped = file => fs.readFileSync(path.join(directory, 'node_modules/axylo/dist', file));
  return Promise.all(ENTRIES.map(async ({ key, contents, external, js, css }) => {
    const code = contents ? await bundle(directory, contents, external) : js ? shipped(js) : Buffer.alloc(0);
    const gzipBytes = (code.length ? gzip(code) : 0) + (css ? gzip(shipped(css)) : 0);
    return { key, minifiedBytes: code.length + (css ? shipped(css).length : 0), gzipBytes, capBytes: capOf(key), over: gzipBytes > capOf(key) };
  }));
}

async function bundle(directory, contents, external = []) {
  const result = await build({
    stdin: { contents, resolveDir: directory, loader: 'ts', sourcefile: 'consumer.ts' }, absWorkingDir: directory,
    bundle: true, minify: true, format: 'esm', target: 'es2022', conditions: ['production'], external, write: false,
    tsconfigRaw: {}, logLevel: 'silent', plugins: [fixtureGuard([directory])],
  });
  return result.outputFiles[0].contents;
}

/** Where the bytes of the whole library are: the source rebuilt with the release settings, per module. */
async function modules() {
  const source = path.join(root, 'packages/axylo/src');
  const { minified } = await stylesheets();
  const { metafile } = await build({
    entryPoints: [path.join(source, 'index.ts')], bundle: true, target: 'es2022', format: 'esm', minify: true, define: PRODUCTION,
    legalComments: 'none', plugins: [stylesheetPlugin(minified), hierarchyMessagesPlugin()], write: false, metafile: true, absWorkingDir: root,
  });
  return Object.entries(Object.values(metafile.outputs)[0].inputs)
    .map(([file, { bytesInOutput }]) => ({ module: path.relative(source, path.resolve(root, file)), minified: bytesInOutput }))
    .sort((a, b) => b.minified - a.minified);
}

async function main(args) {
  pack({ build: false, log: () => {} });
  const rows = await measure();
  if (args.includes('--json')) console.log(JSON.stringify(rows, null, 1));
  else {
    console.table(rows.map(r => ({ entry: r.key, minified: r.minifiedBytes, gzip: r.gzipBytes, cap: r.capBytes, status: r.over ? 'OVER' : 'ok' })));
    if (args.includes('--modules')) console.table((await modules()).slice(0, 40));
  }
  const over = rows.filter(r => r.over);
  if (args.includes('--check') && over.length > 0) {
    console.error(`Over the size cap: ${over.map(r => `${r.key} ${r.gzipBytes} B > ${r.capBytes} B`).join('; ')}`);
    process.exitCode = 1;
  }
}

if (path.resolve(process.argv[1] ?? '') === import.meta.filename) await main(process.argv.slice(2));
