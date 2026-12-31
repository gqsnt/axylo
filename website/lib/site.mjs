/**
 * Builds the website into website/dist:
 *
 *   index.html       the home page (website/home)
 *   docs/            the Markdown pages of website/pages, with their live examples and a page per diagnostic
 *   gallery/         every chart type, drawn by those examples
 *   benchmarks/      the results of benchmarks/results.json
 *   assets/          shared styles and scripts
 *   404.html, sitemap.xml, robots.txt, search-index.json
 *
 * Examples are bundled as an application would bundle them, from the built workspace packages through their public
 * entries. The site is written next to its destination, checked for broken links, and only then replaces it.
 */
import fs from 'node:fs';
import path from 'node:path';
import { build } from 'esbuild';
import { checkSite } from './check.mjs';
import { writeDocs } from './docs.mjs';
import { examplesDir, extractScripts, listExamples } from './examples.mjs';
import { galleryEntries, galleryPage } from './gallery.mjs';
import { homePage } from './home.mjs';
import { addressOf, layout, SITE_URL } from './layout.mjs';
import { escapeHtml } from './markdown.mjs';
import { distDir, repoRoot, websiteRoot } from './repo.mjs';
import { benchmarksPage } from './results.mjs';
import { readThemeDefaults } from './theme.mjs';

export const library = path.join(repoRoot, 'packages/axylo/dist');

export async function buildSite({ outDir = distDir } = {}) {
  if (!fs.existsSync(path.join(library, 'style.css'))) throw new Error('The packages are not built. Run `npm run build` first.');
  const theme = readThemeDefaults(fs.readFileSync(path.join(library, 'axylo.css'), 'utf8'));
  const examples = listExamples();
  const staging = `${outDir}.tmp-${process.pid}`;
  fs.rmSync(staging, { recursive: true, force: true });
  try {
    fs.cpSync(path.join(websiteRoot, 'assets'), path.join(staging, 'assets'), { recursive: true });
    fs.copyFileSync(path.join(library, 'style.css'), path.join(staging, 'assets/axylo.css'));
    fs.copyFileSync(path.join(repoRoot, 'docs/preview-light.png'), path.join(staging, 'assets/preview.png'));
    const [home, docPages] = await Promise.all([homePage(), writeDocs(staging, { examples, theme }), writeExamples(staging, examples), writeBundles(staging, examples)]);
    write(staging, 'index.html', home);
    write(staging, 'gallery/index.html', galleryPage());
    write(staging, 'benchmarks/index.html', benchmarksPage());
    write(staging, '404.html', notFoundPage());
    const listed = ['index.html', 'gallery/index.html', 'benchmarks/index.html', ...docPages];
    write(staging, 'sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${listed.map(file => `<url><loc>${addressOf(file)}</loc></url>`).join('\n')}\n</urlset>\n`);
    write(staging, 'robots.txt', `User-agent: *\nAllow: /\nSitemap: ${SITE_URL}/sitemap.xml\n`);
    const problems = checkSite(staging);
    if (problems.length) throw new Error(`The website has broken links or repeated ids:\n  ${problems.join('\n  ')}`);
    fs.rmSync(outDir, { recursive: true, force: true });
    fs.renameSync(staging, outDir);
    return { outDir, pages: docPages.length + 4, examples: examples.length };
  } finally {
    fs.rmSync(staging, { recursive: true, force: true });
  }
}

/** The host serves this page for any address without one, so its links start at the root of the site. */
function notFoundPage() {
  const base = `${new URL(SITE_URL).pathname}/`;
  return layout({
    title: 'Page not found · Axylo', description: 'There is no page at this address.', base, strict: true,
    body: `<main id="main" class="page not-found">
<svg viewBox="0 0 320 96" width="320" height="96" aria-hidden="true"><path d="M4 78 48 52l40 14 36-34" /><path class="gap" d="M124 32 196 58" /><path d="m196 58 40-22 36 10 44-34" /><circle cx="124" cy="32" r="4"/><circle cx="196" cy="58" r="4"/></svg>
<h1>A gap in the data</h1>
<p class="lead">There is no page at this address. Like a missing value in a chart, it is shown as what it is.</p>
<p class="actions"><a class="button primary" href="${base}index.html">Home</a><a class="button" href="${base}docs/index.html">Documentation</a><a class="button" href="${base}gallery/index.html">Gallery</a></p>
</main>`,
  });
}

function write(root, file, text) {
  fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
  fs.writeFileSync(path.join(root, file), text);
}

const bundle = options => build({
  bundle: true, format: 'esm', splitting: true, target: 'es2022', absWorkingDir: websiteRoot, chunkNames: 'chunk-[hash]',
  // esbuild mentions side-effect-free chunks when a package is linked from the workspace, not when it is installed.
  tsconfigRaw: {}, logLevel: 'warning', logOverride: { 'ignored-bare-import': 'silent' }, ...options,
});

/** The scripts of the home page and the gallery, in production form. */
async function writeBundles(root, examples) {
  await Promise.all([
    bundle({ entryPoints: [path.join(websiteRoot, 'home/home.ts')], outdir: path.join(root, 'assets/home'), minify: true, conditions: ['production'] }),
    bundle({ ...galleryEntries(examples), outdir: path.join(root, 'gallery/js'), minify: true, conditions: ['production'] }),
  ]);
}

/** One page per documentation example, with the development build so that diagnostics explain themselves. */
async function writeExamples(root, examples) {
  const scripts = path.join(root, 'scripts');
  extractScripts(scripts, examples);
  await bundle({
    entryPoints: examples.flatMap(e => e.ext === 'ts' ? [path.join(examplesDir, e.file)] : e.scripts.map(s => path.join(scripts, s.file))),
    outdir: path.join(root, 'docs/examples/js'), entryNames: '[name]', conditions: ['development'],
  });
  fs.rmSync(scripts, { recursive: true });
  for (const file of ['axylo.iife.js', 'style.css']) fs.copyFileSync(path.join(library, file), path.join(root, 'docs/examples', file));
  for (const e of examples) write(root, `docs/examples/${e.name}.html`, examplePage(e));
}

function examplePage({ name, ext, source, targets, scripts }) {
  let body = targets.map(id => `<div id="${id}" class="example-target"></div>`).join('\n') + `\n<script type="module" src="js/${name}.js"></script>`;
  let styles = '';
  if (ext === 'html') {
    styles = [...source.matchAll(/<style>[\s\S]*?<\/style>\n?/g)].map(m => m[0]).join('');
    body = source.replace(/<style>[\s\S]*?<\/style>\n?/g, '');
    for (const script of scripts) body = body.replace(script.match, () => `<script type="module" src="js/${script.file}"></script>`);
  }
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Example: ${escapeHtml(name)}</title>
<link rel="icon" href="data:,">
<link rel="stylesheet" href="../../assets/site.css">
<link rel="stylesheet" href="style.css">
<script src="../../assets/theme.js"></script>
${styles}</head>
<body class="example-page">
${body}
</body>
</html>
`;
}
