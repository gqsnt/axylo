// Run after the build. Only the test runner and bundler come from the checkout.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';
import { chromium, firefox, webkit } from 'playwright-core';
import { fixtureGuard, PACKAGES, runNpm } from '../../scripts/pack.mjs';

const root = path.resolve(import.meta.dirname, '../..');
const read = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const lock = read(path.join(root, 'package-lock.json')).packages;
const adapters = ['react', 'vue', 'preact', 'svelte', 'solid'];
const peers = ['react', 'react-dom', 'vue', 'preact', 'svelte', 'solid-js'];
const temp = fs.realpathSync(fs.mkdtempSync(path.join(tmpdir(), 'axylo-release-')));
const npm = (cwd, ...args) => runNpm(cwd, [...args, '--ignore-scripts', '--offline', '--no-audit', '--no-fund']);

const local = {};
function pack(name, dir, version) {
  const [report] = JSON.parse(npm(path.join(root, dir), 'pack', '--json', '--pack-destination', temp));
  assert.equal(report.name, name);
  assert.equal(report.version, version);
  assert.equal(report.filename, name.replace('@', '').replace('/', '-') + '-' + version + '.tgz');
  const resolved = 'file:../' + report.filename;
  local['node_modules/' + name] = { ...lock[dir], resolved, integrity: report.integrity };
  return resolved;
}

function install(folder, dependencies, withPeers) {
  const cwd = path.join(temp, folder);
  fs.mkdirSync(cwd);
  const pkg = { name: folder, private: true, type: 'module', dependencies };
  if (withPeers) {
    // Reuse pinned tarball URLs and integrity even on CI where npm ci needn't cache registry metadata.
    // Drop every workspace and link. npm prunes unrelated entries while installing the local tarballs.
    const packages = Object.fromEntries(Object.entries(lock).filter(([key, value]) =>
      key.startsWith('node_modules/') && !value.link));
    const versions = Object.fromEntries(peers.map(name => [name, packages['node_modules/' + name].version]));
    Object.assign(dependencies, versions);
    Object.assign(packages, local);
    packages[''] = pkg;
    fs.writeFileSync(path.join(cwd, 'package-lock.json'), JSON.stringify({ lockfileVersion: 3, packages }));
    console.log('Locked runtime peers', versions);
  }
  fs.writeFileSync(path.join(cwd, 'package.json'), JSON.stringify(pkg));
  npm(cwd, 'install', '--strict-peer-deps');
  npm(cwd, 'ls', '--all');
  const resolved = read(path.join(cwd, 'node_modules/.package-lock.json')).packages;
  for (const [name, spec] of Object.entries(dependencies)) {
    const dir = path.join(cwd, 'node_modules', name);
    assert.equal(fs.realpathSync(dir), dir);
    const installed = read(path.join(dir, 'package.json'));
    if (!spec.startsWith('file:')) {
      assert.equal(installed.version, spec);
      continue;
    }
    const key = 'node_modules/' + name;
    assert.equal(resolved[key].resolved, spec);
    assert.equal(resolved[key].integrity, local[key].integrity);
    const source = 'packages/' + name.replace('@axylo/', '');
    assert.deepEqual(installed, read(path.join(root, source, 'package.json')));
    assert.equal(installed.version, lock[source].version);
    assert.deepEqual(installed.peerDependencies, lock[source].peerDependencies);
    assert.equal(installed.repository.directory, source);
    assert.equal(installed.repository.url, 'git+https://github.com/gqsnt/axylo.git');
    assert.equal(installed.homepage, 'https://gqsnt.github.io/axylo/docs/');
    assert.equal(installed.bugs.url, 'https://github.com/gqsnt/axylo/issues');
    assert.equal(installed.publishConfig.access, 'public');
    if (!Object.hasOwn(PACKAGES, name)) assert.equal(installed.publishConfig.tag, 'experimental');
    if (name !== 'axylo') assert.equal(installed.peerDependencies.axylo, '^1.0.0');
    assert.equal(installed.type, 'module');
    assert.equal(installed.license, 'MIT');
    assert.match(fs.readFileSync(path.join(dir, 'LICENSE'), 'utf8'), /Permission is hereby granted/);
    assert.ok(fs.statSync(path.join(dir, 'README.md')).size > 0);
    for (const key of ['dependencies', 'optionalDependencies', 'bundleDependencies', 'bundledDependencies'])
      assert.equal(installed[key], undefined, name + ' declares ' + key);
    for (const entry of Object.values(installed.exports)) {
      for (const file of typeof entry === 'string' ? [entry] : Object.values(entry))
        assert.ok(fs.statSync(path.join(dir, file)).isFile());
    }
    for (const file of fs.readdirSync(dir, { recursive: true })) {
      if (fs.statSync(path.join(dir, file)).isFile())
        assert.match(file.split(path.sep).join('/'), /^(LICENSE|README\.md|package\.json|dist\/.+\.(js|css|d\.ts))$/);
    }
  }
  return cwd;
}

function runNode(cwd, code) {
  execFileSync(process.execPath, ['--import', pathToFileURL(path.join(root, 'tests/dist/guard/node-guard.mjs')).href,
    '--input-type=module', '-e', code], {
    cwd, stdio: 'inherit', env: { ...process.env, AXYLO_FIXTURE_ROOTS: JSON.stringify([cwd]) },
  });
}

async function checkPeers(cwd) {
  // Compile a real use: directive with the same Svelte installed in the isolated application.
  runNode(cwd, `
    import { compile } from 'svelte/compiler';
    import { writeFileSync } from 'node:fs';
    const component = compile(\`
      <script>
        import { axyloLine } from '@axylo/svelte';
        export let options;
        export function replace(next) { options = next; }
      </script>
      <div use:axyloLine={{ options }}></div>
    \`, { filename: 'Chart.svelte', generate: 'client' });
    writeFileSync('Chart.js', component.js.code);
  `);
  const result = await build({
    absWorkingDir: cwd, bundle: true, write: false, platform: 'browser', outdir: 'out', minify: true,
    stdin: { contents: fs.readFileSync(path.join(import.meta.dirname, 'mount.js'), 'utf8'), resolveDir: cwd },
    plugins: [fixtureGuard([cwd])],
  });
  const engine = process.env.AXYLO_ENGINE ?? 'chromium';
  const browser = engine === 'chromium' ? await chromium.launch({ channel: 'chrome' })
    : await ({ firefox, webkit })[engine].launch();
  console.log(engine, browser.version());
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.setContent('<style>div {width:480px;height:280px}</style><main></main>');
    for (const file of result.outputFiles) {
      if (file.path.endsWith('.css')) await page.addStyleTag({ content: file.text });
      else await page.addScriptTag({ content: file.text });
    }
    assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement)
      .getPropertyValue('--axylo-stylesheet').trim()), '1');
    assert.deepEqual(errors, []);
    for (const name of ['controller', ...adapters]) {
      console.log('Checking mount, update and disposal for', name);
      await page.evaluate(key => window.mountChart(key), name);
      await page.waitForSelector('figure[aria-label="Orders"] svg', { timeout: 5000 });
      await page.evaluate(() => {
        window.original = document.querySelector('figure');
        window.host = window.original.parentNode;
        window.replaceChart();
      });
      await page.waitForSelector('figure[aria-label="Returns"] svg', { timeout: 5000 });
      assert.ok(await page.evaluate(() => document.querySelectorAll('figure').length === 1 &&
        document.querySelector('figure') === window.original), name + ' remounted');
      await page.evaluate(() => window.disposeChart());
      // A detached container can still own a live chart. Check its retained children too.
      await page.waitForFunction(() => !window.host.querySelector('figure') && !document.querySelector('figure'),
        undefined, { timeout: 5000 });
      assert.deepEqual(errors, []);
    }
  } finally {
    await browser.close();
  }
}

try {
  assert.ok(path.relative(root, temp).startsWith('..') || path.isAbsolute(path.relative(root, temp)));
  const stable = Object.fromEntries(Object.entries(PACKAGES).map(([name, dir]) => [name, pack(name, dir, '1.0.0')]));
  const cwd = install('candidate', stable, false);
  runNode(cwd, `
    import assert from 'node:assert/strict';
    import { line } from 'axylo';
    import { lineDriver } from 'axylo/charts/line';
    import { renderToString } from '@axylo/ssr';
    import { registerAxyloChart } from '@axylo/web-components';
    assert.equal(typeof line, 'function');
    assert.equal(typeof registerAxyloChart, 'function');
    assert.match(renderToString(lineDriver, { label:'Orders', data: {
      x:[1,2], series:[{name:'Q',values:[3,7]}]
    }}).html, /<svg/);
  `);
  console.log('Independent three-package install passed');
  const all = { ...stable };
  for (const dir of ['framework-core', ...adapters]) {
    const name = '@axylo/' + dir;
    all[name] = pack(name, 'packages/' + dir, '1.0.0-alpha.1');
  }
  await checkPeers(install('frameworks', all, true));
  console.log('Packed framework lifecycles passed');
} finally {
  fs.rmSync(temp, { recursive: true, force: true });
}
