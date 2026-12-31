// Builds packages/*/dist: ESM (production and development flavours), type declarations and, for the core package,
// the script-tag files and the stylesheets.
//
// Importing this file builds nothing: it exports what another build of the library from source needs to
// reproduce these files (the website's live examples, the tests): `stylesheets()`, `stylesheetPlugin(text)`
// and the `define` objects. Run directly (`node scripts/build.mjs`, `npm run build`), it builds.
import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const pkg = path.join(root, 'packages/axylo');

/** Runs a source module through esbuild and imports it, for the values the build needs from the library. */
async function evaluate(entry) {
  const r = await build({ entryPoints: [entry], bundle: true, format: 'esm', write: false, logLevel: 'silent' });
  return import('data:text/javascript;base64,' + Buffer.from(r.outputFiles[0].contents).toString('base64'));
}

/**
 * The bundled base stylesheet stays small for charts without features. The combined stylesheet also
 * carries the interaction rules for consumers loading CSS themselves.
 */
export async function stylesheets() {
  const { AXYLO_BASE_CSS: base, AXYLO_CSS: readable } = await evaluate(path.join(pkg, 'src/theme/css.ts'));
  const { feelCss, AXYLO_EDITORIAL_CSS: editorial } = await evaluate(path.join(pkg, 'src/theme/feel-css.ts'));
  const { minifyCss } = await evaluate(path.join(pkg, 'src/theme/minify.ts'));
  return {
    readable,
    minified: tightenCss(minifyCss(readable)),
    minifiedBase: tightenCss(minifyCss(base)),
    // The root line() adopts the editorial rules itself unless a page links this sheet, so the sheet carries them.
    minifiedCombined: joinSiblings(joinLayers(tightenCss(minifyCss(base + feelCss())))) + editorial,
  };
}

/**
 * The spaces minifyCss keeps as written but that separate nothing in this library's sheets: after the `:` of a
 * declaration or media feature, after a `,`, around a `>` combinator and before `!important`. Strings are left
 * alone. A selector's descendant space (`.axylo :is(`) comes before its colon, so it stays; `calc(a - b)` and
 * `16 / 9` have none of these pairs. The source stays readable and the shipped text loses only bytes.
 */
export function tightenCss(css) {
  return css.split(/("[^"]*"|'[^']*')/).map((part, i) => i % 2 ? part
    : part.replace(/([:,]) /g, '$1').replace(/ ?> ?/g, '>').replace(/ !important/g, '!important')
      .replace(/@media \(/g, '@media(').replace(/ \/ /g, '/')
      // Whole tens of milliseconds below a second are shorter in seconds: 140ms is .14s.
      .replace(/(?<![\w.#-])(\d{2,3})ms\b/g, (ms, n) => +n % 10 ? ms : String(n / 1000).slice(1) + 's')).join('')
    // An identifier needs no quotes as an attribute value; an empty or digit-led value keeps them.
    .replace(/="([A-Za-z][\w-]*)"\]/g, '=$1]');
}

/**
 * The combined sheet is a run of top-level `@layer axylo{…}` blocks (base, then each feel part) with a few
 * unlayered rules between them. The layer blocks become one, followed by the unlayered rules in their order. An
 * unlayered rule beats a layered one wherever either stands, so the cascade is the same for fewer bytes.
 */
export function joinLayers(css) {
  const open = '@layer axylo{';
  let layered = '', rest = '', start = 0, depth = 0, quote = '';
  for (let i = 0; i < css.length; i++) {
    const c = css[i];
    if (quote) { if (c === quote) quote = ''; }
    else if (c === '"' || c === "'") quote = c;
    else if (c === '{') depth++;
    else if (c === '}' && --depth === 0) {
      const block = css.slice(start, i + 1);
      if (block.startsWith(open)) layered += block.slice(open.length, -1);
      else rest += block;
      start = i + 1;
    }
  }
  return (layered && `${open}${layered}}`) + rest + css.slice(start);
}

/**
 * Inside the joined layer, feel parts still open their own `.axylo{…}` one after another. Two adjacent sibling
 * blocks with the same prelude are one block with both bodies in order, so the cascade is unchanged. Only
 * directly adjacent siblings are joined (never across another rule), and strings are skipped.
 */
export function joinSiblings(css) {
  let i = 0;
  const parse = () => {
    const items = [];
    while (i < css.length && css[i] !== '}') {
      const start = i;
      let quote = '';
      for (; i < css.length; i++) {
        const c = css[i];
        if (quote) { if (c === quote) quote = ''; }
        else if (c === '"' || c === "'") quote = c;
        else if (c === '{' || c === ';' || c === '}') break;
      }
      const text = css.slice(start, i);
      if (css[i] === '{') {
        i++;
        const body = parse();
        i++;
        const last = items.at(-1);
        if (last?.body && last.prelude === text) last.body.push(...body);
        else items.push({ prelude: text, body });
      } else {
        if (css[i] === ';') i++;
        items.push({ text });
      }
    }
    return items;
  };
  const print = items => items.map((item, k) => item.body ? `${item.prelude}{${print(item.body)}}`
    : item.text + (k < items.length - 1 ? ';' : '')).join('');
  return print(parse());
}

export function linkedBaseCss(css) {
  // The marker satisfies the shell's stylesheet check while allowing features to adopt their own CSS.
  return css.replace('--axylo-stylesheet:1', '--axylo-stylesheet:2')
    .replace(':is(.axylo-svg,.axylo-tooltip)', '.axylo-svg');
}

/**
 * Replaces src/theme/css.ts with the given stylesheet text as a literal. In a minifying build it also minifies
 * the feel literals of src/theme/feel-css.ts (minifyCss then tightenCss, the text dist/axylo.css carries): a
 * JavaScript minifier leaves the inside of a string alone, and the features would ship the layout whitespace.
 * Keyed on the build's own `minify` so every rebuild with the release settings (scripts/size.mjs) gets the same bytes.
 */
export function stylesheetPlugin(text) {
  const module = path.join(pkg, 'src/theme/css.ts');
  const feel = path.join(pkg, 'src/theme/feel-css.ts');
  const literal = /^(  (?:Readout|Legend|Layout|Title) = )`([^`]*)`,$/gm;
  return {
    name: 'axylo-stylesheet',
    setup(b) {
      b.onLoad({ filter: /[\\/]theme[\\/]css\.ts$/ }, args => path.resolve(args.path) === module
        ? { contents: `export const AXYLO_CSS = ${JSON.stringify(text)};`, loader: 'js' } : undefined);
      if (!b.initialOptions.minify) return;
      b.onLoad({ filter: /[\\/]theme[\\/]feel-css\.ts$/ }, async args => {
        if (path.resolve(args.path) !== feel) return undefined;
        const { minifyCss } = await evaluate(path.join(pkg, 'src/theme/minify.ts'));
        let found = 0;
        const contents = fs.readFileSync(args.path, 'utf8').replace(literal, (_, head, css) => {
          // The literal is read as text, not evaluated: an escape or a substitution would not survive that.
          if (/[\\$]/.test(css)) throw new Error('stylesheetPlugin: feel literal must be plain text');
          found++;
          return `${head}${JSON.stringify(tightenCss(minifyCss(css)))},`;
        });
        if (found !== 4) throw new Error(`stylesheetPlugin: expected 4 feel literals, found ${found}`);
        return { contents, loader: 'ts' };
      });
    },
  };
}

/** Build-time constants, one set per flavour. */
export const PRODUCTION = { __DEV__: 'false' };
export const DEVELOPMENT = { __DEV__: 'true' };

/** Strips AX190-AX192 remediation prose from tree.ts in the production build only, keeping all metadata. */
export function hierarchyMessagesPlugin() {
  const module = path.join(pkg, 'src/hierarchy/tree.ts');
  const pattern = /const at = rows\?\.length[\s\S]*?const message = details\.detail \?\? \([\s\S]*?\);/;
  const overflowDetailPattern = /detail:\s*`The hierarchy has \$\{overflow\}[^`]*`,/;
  return {
    name: 'axylo-hierarchy-messages',
    setup(b) {
      b.onLoad({ filter: /[\\/]hierarchy[\\/]tree\.ts$/ }, args => {
        if (path.resolve(args.path) !== module) return undefined;
        const src = fs.readFileSync(args.path, 'utf8');
        if (!pattern.test(src)) throw new Error('hierarchyMessagesPlugin: createHierarchyDiagnostic message block not found');
        if (!overflowDetailPattern.test(src)) throw new Error('hierarchyMessagesPlugin: AX190 overflow detail template not found');
        return {
          contents: src.replace(pattern, "const message = '';").replace(overflowDetailPattern, ''),
          loader: 'ts',
        };
      });
    },
  };
}

/** The top-level entries (`axylo`, `axylo/cartesian`, ...): pure re-exports of, or helpers beside, the leaves. */
export const TOP_ENTRIES = Object.fromEntries(['index', 'cartesian', 'finance', 'spatial', 'hierarchy', 'stats', 'sync', 'export', 'polar', 'funnel', 'flow', 'network', 'parallel']
  .map(n => [n, `packages/axylo/src/${n}.ts`]));

/** Every ESM entry, built as one shared chunk graph per flavour so the subpaths share code instead of copying it. */
export const ESM_ENTRIES = { ...TOP_ENTRIES, shell: 'packages/axylo/src/shell/index.ts', 'shell/adopt': 'packages/axylo/src/shell/adopt.ts', 'features/styles': 'packages/axylo/src/features/styles.ts',
  ...Object.fromEntries(['charts/line', 'charts/treemap', 'charts/sunburst', 'charts/area', 'charts/bar', 'charts/histogram', 'charts/scatter', 'charts/donut', 'charts/pie', 'charts/cartesian', 'charts/candlestick', 'charts/heatmap', 'charts/bubble', 'charts/waterfall', 'charts/lollipop', 'charts/dumbbell', 'charts/slope', 'charts/calendar', 'charts/radar', 'charts/polar-bar', 'charts/gauge', 'charts/bullet', 'charts/funnel', 'charts/sankey', 'charts/chord', 'charts/tree', 'charts/graph', 'charts/parallel', 'charts/boxplot', 'charts/violin', 'charts/ridgeline', 'charts/horizon', 'charts/compact', 'charts/line-base', 'features/regular-x', 'features/tooltip', 'features/crosshair', 'features/animate', 'features/interactive', 'features/zoom', 'features/brush', 'features/chrome', 'features/external-css', 'features/stream', 'features/time', 'features/rows'].map(n => [n, `packages/axylo/src/${n}.ts`])) };

const COMPANIONS = [
  {
    dir: 'packages/ssr',
    entries: Object.fromEntries(['index', 'client'].map(n => [n, `packages/ssr/src/${n}.ts`])),
  },
  {
    dir: 'packages/web-components',
    // react, preact and solid hold JSX typings. Their JavaScript is empty, so that importing them never fails.
    entries: Object.fromEntries(['index', 'react', 'preact', 'solid'].map(n => [n, `packages/web-components/src/${n}.ts`])),
  },
  {
    dir: 'packages/framework-core',
    entries: { index: 'packages/framework-core/src/index.ts' },
    external: ['axylo', 'axylo/*', '@axylo/*'],
  },
  {
    dir: 'packages/react',
    adapter: true,
    entries: { index: 'packages/react/src/index.ts' },
    external: ['axylo', 'axylo/*', '@axylo/*', 'react', 'react-dom'],
    // Lets React Server Components import the charts without a client wrapper of their own.
    banner: { js: '"use client";' },
  },
  {
    dir: 'packages/vue',
    adapter: true,
    entries: { index: 'packages/vue/src/index.ts' },
    external: ['axylo', 'axylo/*', '@axylo/*', 'vue'],
  },
  {
    dir: 'packages/svelte',
    adapter: true,
    entries: { index: 'packages/svelte/src/index.ts' },
    external: ['axylo', 'axylo/*', '@axylo/*', 'svelte'],
  },
  {
    dir: 'packages/solid',
    adapter: true,
    entries: { index: 'packages/solid/src/index.ts' },
    external: ['axylo', 'axylo/*', '@axylo/*', 'solid-js'],
  },
  {
    dir: 'packages/preact',
    adapter: true,
    entries: { index: 'packages/preact/src/index.ts' },
    external: ['axylo', 'axylo/*', '@axylo/*', 'preact', 'preact/hooks'],
  },
];

/** Deletes the declarations no public `types` entry reaches, so dist holds only what consumers can resolve. */
function pruneDeclarations(dist) {
  const manifest = JSON.parse(fs.readFileSync(path.join(pkg, 'package.json'), 'utf8'));
  const entries = [manifest.types, ...Object.values(manifest.exports).map(entry => entry.types)];
  const pending = entries.filter(Boolean).map(file => path.resolve(pkg, file));
  const retained = new Set();
  while (pending.length) {
    const file = pending.pop();
    if (retained.has(file)) continue;
    retained.add(file);
    for (const [, specifier] of fs.readFileSync(file, 'utf8').matchAll(/\b(?:from|import)\s*\(?\s*['"](\.[^'"]+)['"]/g)) {
      const target = path.resolve(path.dirname(file), specifier.replace(/\.js$/, ''));
      pending.push(fs.existsSync(`${target}.d.ts`) ? `${target}.d.ts` : path.join(target, 'index.d.ts'));
    }
  }
  for (const file of fs.readdirSync(dist, { recursive: true })) {
    if (!file.endsWith('.d.ts')) continue;
    const absolute = path.join(dist, file);
    if (!retained.has(absolute)) fs.rmSync(absolute);
  }
}

async function main() {
  const dist = path.join(pkg, 'dist');
  fs.rmSync(dist, { recursive: true, force: true });
  const { readable, minified, minifiedBase, minifiedCombined } = await stylesheets();
  const common = { bundle: true, target: 'es2022', legalComments: 'none', logLevel: 'warning', absWorkingDir: root };
  const script = { ...common, entryPoints: [path.join(pkg, 'src/index.ts')], format: 'iife', globalName: 'Axylo' };
  await Promise.all([
    // Script-tag files: the root entry as one global, for pages without a bundler.
    build({ ...script, define: DEVELOPMENT, plugins: [stylesheetPlugin(readable)], outfile: path.join(dist, 'axylo.iife.js') }),
    build({ ...script, define: PRODUCTION, plugins: [stylesheetPlugin(minified), hierarchyMessagesPlugin()], minify: true, outfile: path.join(dist, 'axylo.iife.min.js') }),
    ...[
      { outdir: path.join(dist, 'prod'), minify: true, define: PRODUCTION, plugins: [stylesheetPlugin(minified), hierarchyMessagesPlugin()] },
      { outdir: path.join(dist, 'dev'), define: DEVELOPMENT, plugins: [stylesheetPlugin(readable)] },
    ].map(flavour => build({
      ...common, entryPoints: ESM_ENTRIES, splitting: true, format: 'esm', chunkNames: 'chunks/[name]-[hash]', ...flavour,
    })),
  ]);
  // For pages that prefer to load the stylesheet themselves, for example under a strict Content Security Policy;
  // the base-only sheet can omit the tooltip from the shared reduced-motion rule.
  fs.writeFileSync(path.join(dist, 'base.css'), linkedBaseCss(minifiedBase));
  fs.writeFileSync(path.join(dist, 'axylo.css'), minifiedCombined);
  fs.writeFileSync(path.join(dist, 'style.css'), minifiedCombined);
  execFileSync(process.execPath, [path.join(root, 'node_modules/typescript/bin/tsc'), '-p', path.join(pkg, 'tsconfig.build.json')], { stdio: 'inherit', cwd: root });
  // `import 'axylo/style.css'` type-checks without an ambient declaration in the consumer's project.
  fs.writeFileSync(path.join(dist, 'css.d.ts'), 'export {};\n');
  pruneDeclarations(dist);
  // The other packages import axylo and each other instead of bundling them.
  for (const spec of COMPANIONS) {
    const companion = path.join(root, spec.dir);
    if (!fs.existsSync(companion)) continue;
    const companionDist = path.join(companion, 'dist');
    fs.rmSync(companionDist, { recursive: true, force: true });
    // esbuild's whitespace minifier drops PURE comments needed by downstream bundlers.
    const prodMinify = spec.adapter ? { minifyIdentifiers: true, minifySyntax: true } : { minify: true };
    await Promise.all([
      { outdir: path.join(companionDist, 'prod'), ...prodMinify, define: PRODUCTION, conditions: ['production'] },
      { outdir: path.join(companionDist, 'dev'), define: DEVELOPMENT, conditions: ['development'] },
    ].map(flavour => build({
      ...common,
      entryPoints: spec.entries,
      external: spec.external ?? ['axylo', 'axylo/*'],
      banner: spec.banner,
      splitting: true,
      format: 'esm',
      chunkNames: 'chunks/[name]-[hash]',
      ...flavour,
    })));
    execFileSync(process.execPath, [path.join(root, 'node_modules/typescript/bin/tsc'), '-p', path.join(companion, 'tsconfig.build.json')], { stdio: 'inherit', cwd: root });
    if (spec.adapter) {
      // Inference expands AreaPoint to its private alias, which is outside the package exports.
      const charts = path.join(companionDist, 'charts.d.ts');
      const declarations = fs.readFileSync(charts, 'utf8');
      const publicDeclarations = declarations.replaceAll(
        'import("axylo/charts/aligned-core").AlignedPoint',
        'import("axylo/charts/area").AreaPoint',
      );
      if (declarations !== publicDeclarations) fs.writeFileSync(charts, publicDeclarations);
    }
  }
  console.log('built', fs.readdirSync(dist).filter(f => !fs.statSync(path.join(dist, f)).isDirectory()).join(', '));
}

if (path.resolve(process.argv[1] ?? '') === import.meta.filename) await main();
