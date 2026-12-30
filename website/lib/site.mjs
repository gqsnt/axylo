/**
 * Builds the website into website/dist:
 *
 *   index.html       the home page (website/home)
 *   docs/            the Markdown pages of website/pages, with their live examples and a page per diagnostic
 *   gallery/         every chart type, drawn by those examples
 *   benchmarks/      the results of benchmarks/results.json
 *   assets/          shared styles and scripts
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
    const problems = checkSite(staging);
    if (problems.length) throw new Error(`The website has broken links or repeated ids:\n  ${problems.join('\n  ')}`);
    fs.rmSync(outDir, { recursive: true, force: true });
    fs.renameSync(staging, outDir);
    return { outDir, pages: docPages + 3, examples: examples.length };
  } finally {
    fs.rmSync(staging, { recursive: true, force: true });
  }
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
