// Assemble the already-built, subpath-safe public site. The evidence page is generated from
// size.mjs's packed-consumer receipt, never from marketing constants.
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'dist/pages');
const entries = [
  ['apps/showcase/dist', ''],
  ['apps/docs/dist', 'docs'],
  ['apps/gallery/dist', 'gallery'],
  ['apps/showcase/performance/dist', 'performance'],
];
const escape = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
for (const [source] of entries) {
  if (!fs.existsSync(path.join(root, source, 'index.html'))) {
    throw new Error(`Build ${source} first; refusing to publish an incomplete site`);
  }
}
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
for (const [source, target] of entries) {
  fs.cpSync(path.join(root, source), path.join(out, target), {
    recursive: true,
    filter: sourcePath => !['gate', '.cache'].includes(path.basename(sourcePath)),
  });
}

const head = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim();
const receiptPath = path.join(root, 'bench/size-latest.json');
const receipt = fs.existsSync(receiptPath) ? JSON.parse(fs.readFileSync(receiptPath, 'utf8')) : null;
const fresh = receipt?.commit === head && !receipt.dirty && receipt.packed?.commit === head && !receipt.packed?.dirty;
if (process.env.GITHUB_ACTIONS && !fresh) throw new Error('Pages requires a size receipt from the clean deployed commit');
let preview = '';
if (fresh) {
  const packed = path.join(root, 'tests/dist/.packed');
  const manifest = JSON.parse(fs.readFileSync(path.join(packed, 'manifest.json'), 'utf8'));
  if (manifest.packages.axylo.integrity !== receipt.packed.axylo) throw new Error('size receipt and core tarball integrity differ');
  const packages = path.join(out, 'packages');
  fs.mkdirSync(path.join(packages, 'dist'), { recursive: true });
  const links = [];
  for (const [name, pkg] of Object.entries(manifest.packages)) {
    const expected = name.replace('@', '').replace('/', '-') + '-' + pkg.version + '.tgz';
    if (path.basename(pkg.tarball) !== pkg.tarball || pkg.tarball !== expected || pkg.version !== manifest.packages.axylo.version)
      throw new Error(`inconsistent preview tarball: ${name}`);
    const data = fs.readFileSync(path.join(packed, pkg.tarball));
    const integrity = 'sha512-' + createHash('sha512').update(data).digest('base64');
    if (integrity !== pkg.integrity) throw new Error(`preview tarball failed integrity: ${name}`);
    fs.writeFileSync(path.join(packages, pkg.tarball), data);
    links.push(`<li><a href="../packages/${escape(pkg.tarball)}">${escape(name)} preview</a> · ${(data.length / 1024).toFixed(1)} KiB</li>`);
  }
  fs.copyFileSync(path.join(packed, 'manifest.json'), path.join(packages, 'manifest.json'));
  for (const file of ['style.css', 'axylo.iife.min.js']) fs.copyFileSync(path.join(root, 'tests/dist/fixtures/npm/node_modules/axylo/dist', file), path.join(packages, 'dist', file));
  preview = `<h2>Try this deployed candidate</h2><p>The three packed-test packages are available from this deployment. These ${escape(manifest.packages.axylo.version)} candidates follow the current Pages revision. They are unpublished and these URLs can change. Framework adapters are not included. Download a tarball and keep that local copy; these URLs are not immutable registry versions.</p><pre><code>npm install ./${escape(manifest.packages.axylo.tarball)}</code></pre><ul>${links.join('')}<li><a href="../packages/manifest.json">Package file lists and SHA-512 integrity</a></li></ul><p>Script-tag assets: <a href="../packages/dist/axylo.iife.min.js">JavaScript</a> · <a href="../packages/dist/style.css">stylesheet</a>.</p>`;
}
const rows = fresh ? receipt.rows.map(r => {
  const size = n => Number.isFinite(n) ? (n / 1024).toFixed(2) + ' KiB' : '—';
  return `<tr><th scope="row">${escape(r.entry)}</th><td>${size(r.jsGzipBytes)}</td><td>${size(r.cssFileGzipBytes)}</td><td>${size(r.totalGzipBytes)}</td></tr>`;
}).join('\n') : '';
const benchmark = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Axylo · Bundle evidence</title><link rel="icon" href="../icon.svg"><link rel="stylesheet" href="./evidence.css"></head>
<body><main><nav><a href="../">← Axylo</a><a href="../performance/">Performance benchmarks</a><a href="../docs/">Docs</a><a href="../gallery/">Gallery</a></nav>
<p class="eyebrow">EVIDENCE / SOURCE PREVIEW</p><h1>Pay for what you use.</h1><p>Looking for speed, interaction or memory results? <a href="../performance/">Explore the full C100 performance benchmark</a>, including desktop and Retina profiles and the SVG-floor reference.</p><p>These are minified production consumer bundles, compressed with gzip level 9. JavaScript and stylesheet costs are separated instead of conflated with a full application.</p>
${fresh ? `<p class="receipt">Measured from clean commit <a href="https://github.com/gqsnt/axylo/commit/${escape(head)}"><code>${escape(head.slice(0,12))}</code></a> on <time>${escape(receipt.measuredAt)}</time>. <a href="./size.json">Raw receipt</a>.</p><div class="scroll"><table><caption>Production bundle sizes</caption><thead><tr><th scope="col">Consumer entry</th><th scope="col">JS gzip</th><th scope="col">CSS gzip</th><th scope="col">Total</th></tr></thead><tbody>${rows}</tbody></table></div>` : `<p class="receipt">No clean size measurement matches this revision yet. Historical numbers are intentionally not presented as current evidence.</p>`}
${preview}
<h2>How to reproduce</h2><pre><code>npm ci
npm run build
npm run size</code></pre>
<p>Bundle sizes are only one metric. Axylo's comparison harness distinguishes default, matched and crafted UX; it verifies chart correctness before timing. See the <a href="../performance/">historical C100 results</a> for measured comparisons and limitations.</p>
<ul><li><a href="https://github.com/gqsnt/axylo/blob/main/bench/README.md">Benchmark methodology</a></li><li><a href="https://github.com/gqsnt/axylo/blob/main/bench/ref/spec/v3/manifest.mjs">Bench v3 workload manifest</a></li><li><a href="https://github.com/gqsnt/axylo/tree/archive/pre-public-cleanup-2026-12-22">Historical evidence archive</a></li></ul></main></body></html>`;
const bench = path.join(out, 'benchmarks');
fs.mkdirSync(bench, { recursive: true });
fs.writeFileSync(path.join(bench, 'index.html'), benchmark);
fs.writeFileSync(path.join(bench, 'evidence.css'), '*,*::before,*::after{box-sizing:border-box}html{font:16px/1.6 system-ui,sans-serif;color-scheme:light dark}body{margin:0;background:light-dark(#f7f8f2,#111510);color:light-dark(#20271f,#e7ece2)}main{max-width:1050px;margin:auto;padding:30px 24px 70px}nav{display:flex;gap:22px;border-bottom:1px solid #87937c;padding-bottom:15px}a{color:light-dark(#295d35,#bce984)}.eyebrow{font:600 .8rem/1.5 monospace;letter-spacing:.12em;margin-top:55px}h1{font-size:clamp(2.6rem,6vw,5rem);letter-spacing:-.06em;line-height:1.04;margin:12px 0}p{max-width:780px}h2{margin-top:42px}.receipt{border-left:4px solid #83a76a;padding:12px 16px}.scroll{overflow-x:auto;margin-top:30px}table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}th,td{text-align:right;border-bottom:1px solid #87937c66;padding:10px 12px;white-space:nowrap}th:first-child{text-align:left}caption{text-align:left;font-weight:bold;margin-bottom:8px}pre{padding:18px;border:1px solid #87937c;border-radius:8px;overflow:auto}li{margin:8px 0}a:focus-visible{outline:2px solid currentColor;outline-offset:3px}');
if (fresh) fs.copyFileSync(path.join(root, 'bench/size-latest.json'), path.join(bench, 'size.json'));
fs.writeFileSync(path.join(out, '.nojekyll'), '');
console.log(`Public site assembled at ${out}; bundle receipt ${fresh ? 'verified' : 'not current'}`);
