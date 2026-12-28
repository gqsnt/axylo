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
import { parseInventory } from '../../scripts/notices.mjs';

const root = path.resolve(import.meta.dirname, '../..');
const read = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const lock = read(path.join(root, 'package-lock.json')).packages;
const adapters = ['react', 'vue', 'preact', 'svelte', 'solid'];
const peers = ['react', 'react-dom', 'vue', 'preact', 'svelte', 'solid-js', '@types/react', '@types/react-dom'];
const releaseFiles = [];
const inventoryPath = file => file.replace(/(\/dist\/(?:prod|dev)\/chunks\/)chunk-[A-Z0-9]+\.js$/, '$1chunk-*.js');
const temp = fs.realpathSync(fs.mkdtempSync(path.join(tmpdir(), 'axylo-release-')));
const npm = (cwd, ...args) => runNpm(cwd, [...args, '--ignore-scripts', '--offline', '--no-audit', '--no-fund']);

const local = {};
function pack(name, dir, version) {
  const [report] = JSON.parse(npm(path.join(root, dir), 'pack', '--json', '--pack-destination', temp));
  assert.equal(report.name, name);
  assert.equal(report.version, version);
  assert.equal(report.filename, name.replace('@', '').replace('/', '-') + '-' + version + '.tgz');
  releaseFiles.push(...report.files.map(file => inventoryPath(name + '/' + file.path)));
  const resolved = 'file:../' + report.filename;
  local['node_modules/' + name] = { ...lock[dir], resolved, integrity: report.integrity };
  return resolved;
}

function install(folder, dependencies, withPeers, solid1 = false) {
  const cwd = path.join(temp, folder);
  fs.mkdirSync(cwd);
  const pkg = { name: folder, private: true, type: 'module', dependencies };
  if (withPeers) {
    // Reuse pinned tarball URLs and integrity even on CI where npm ci needn't cache registry metadata.
    // Drop every workspace and link. npm prunes unrelated entries while installing the local tarballs.
    const packages = Object.fromEntries(Object.entries(lock).filter(([key, value]) =>
      key.startsWith('node_modules/') && !value.link));
    if (solid1) {
      const alias = 'node_modules/solid-js-v1';
      packages['node_modules/solid-js'] = { ...packages[alias] };
      for (const name of ['seroval', 'seroval-plugins']) {
        packages['node_modules/' + name] = { ...packages[alias + '/node_modules/' + name] };
        delete packages[alias + '/node_modules/' + name];
      }
      delete packages[alias];
    }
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
    assert.equal(installed.publishConfig.tag, undefined);
    if (name.startsWith('@axylo/') && adapters.includes(name.slice(7))) assert.equal(installed.peerDependencies['@axylo/framework-core'], '^1.0.0');
    if (name !== 'axylo') assert.equal(installed.peerDependencies.axylo, '^1.0.0');
    assert.equal(installed.type, 'module');
    assert.equal(installed.license, 'MIT');
    assert.match(fs.readFileSync(path.join(dir, 'LICENSE'), 'utf8'), /Permission is hereby granted/);
    const readme = fs.readFileSync(path.join(dir, 'README.md'), 'utf8');
    // Registry packages are immutable: published 1.0.0 READMEs must not describe
    // themselves as an unpublished preview or require a local tarball forever.
    const installCommand = /^npm install (.+)$/m.exec(readme)?.[1]?.split(/\s+/);
    assert.ok(installCommand?.includes(name + '@' + installed.version), name + ' README registry install');
    for (const peer of Object.keys(installed.peerDependencies ?? {}).filter(peer => peer === 'axylo' || peer.startsWith('@axylo/'))) {
      assert.ok(installCommand.includes(peer + '@' + installed.version), name + ' README matching peer ' + peer);
    }
    assert.match(readme, /once .*1\.0\.0 .*available/);
    assert.match(readme, /local testing before registry availability/);
    assert.doesNotMatch(readme, /This unpublished|Unpublished ESM|Install the candidate/);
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

function checkTypes(cwd) {
  fs.copyFileSync(path.join(import.meta.dirname, 'consumer.tsx'), path.join(cwd, 'consumer.tsx'));
  for (const [module, resolution] of [['esnext', 'bundler'], ['nodenext', 'nodenext']]) {
    console.log('Real peer declarations:', resolution);
    execFileSync(process.execPath, [path.join(root, 'node_modules/typescript/bin/tsc'),
      '--noEmit', '--strict', '--skipLibCheck', 'false', '--target', 'es2022', '--module', module,
      '--moduleResolution', resolution, '--lib', 'es2022,dom,dom.iterable', '--jsx', 'react-jsx', 'consumer.tsx'],
      { cwd, stdio: 'inherit' });
  }
}

// Independently account for packed file origins for the six additional release packages.
// Core and satellites have the more exhaustive packed notice tests in tests/dist/licence.test.ts.
async function checkFrameworkOrigins(cwd) {
  const rows = parseInventory(fs.readFileSync(path.join(root, 'THIRD-PARTY-NOTICES.md'), 'utf8'));
  assert.deepEqual([...new Set(releaseFiles)].sort(), rows.map(row => row.pkg + '/' + row.file).sort());
  for (const dir of ['framework-core', ...adapters]) {
    const name = '@axylo/' + dir;
    const pkgdir = path.join(cwd, 'node_modules', name);
    const pkg = read(path.join(pkgdir, 'package.json'));
    const allowed = Object.keys(pkg.peerDependencies ?? {});
    const source = path.join(root, 'packages', dir, 'src');
    const fromSource = await build({ entryPoints: [path.join(source, 'index.ts')], bundle: true, write: false,
      metafile: true, format: 'esm', target: 'es2022', absWorkingDir: root,
      external: allowed, define: { __DEV__: 'false' }, minify: true });
    assert.ok(Object.keys(fromSource.metafile.inputs).length > 0);
    for (const file of Object.keys(fromSource.metafile.inputs)) {
      assert.ok(path.resolve(root, file).startsWith(source + path.sep), name + ' bundled a non-own source: ' + file);
    }
    const noticeText = fs.readFileSync(path.join(root, 'THIRD-PARTY-NOTICES.md'), 'utf8').split(/^## Notices$/m)[1] ?? '';
    const header = /@license\b|@preserve\b|SPDX-License-Identifier|Copyright\s+(\(c\)|©|\d{4})|Licensed under|Permission is hereby granted|THE SOFTWARE IS PROVIDED/i;
    const sources = fs.readdirSync(source, { recursive: true }).filter(file => /\.[cm]?[jt]sx?$/.test(file)).map(file => path.join(source, file));
    const shipped = fs.readdirSync(path.join(pkgdir, 'dist'), { recursive: true }).filter(file => /\.(?:js|d\.ts)$/.test(file)).map(file => path.join(pkgdir, 'dist', file));
    for (const file of [...sources, ...shipped]) for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
      if (header.test(line)) assert.ok(noticeText.includes(line.replace(/^[\s/*#!]+/, '').trim()), name + ' missing notice for ' + file);
    }
    const imports = new Set();
    for (const file of shipped.filter(file => file.endsWith('.js'))) {
      const output = await build({ entryPoints: [file], bundle: true, write: false, metafile: true, format: 'esm',
        plugins: [{ name: 'external-peer-or-local', setup(b) {
          b.onResolve({ filter: /^[^./]/ }, a => a.kind === 'entry-point' || path.isAbsolute(a.path) ? undefined : { path: a.path, external: true });
        } }] });
      for (const input of Object.values(output.metafile.inputs)) for (const item of input.imports) {
        if (item.external) imports.add(item.path.startsWith('@') ? item.path.split('/').slice(0, 2).join('/') : item.path.split('/')[0]);
      }
      for (const input of Object.keys(output.metafile.inputs)) assert.ok(path.resolve(input).startsWith(path.dirname(file) + path.sep), name + ' pulls script outside its flavour');
    }
    for (const peer of imports) assert.ok(allowed.includes(peer), name + ' imports undeclared peer ' + peer);
    for (const row of rows.filter(row => row.pkg === name)) {
      assert.equal(row.license, 'MIT');
      if (row.origin === 'package metadata') assert.ok(['README.md', 'LICENSE', 'package.json'].includes(row.file));
      else if (row.file.endsWith('.d.ts')) {
        const origin = /^emitted from `?(packages\/[\w/.-]+\.ts)`?$/.exec(row.origin);
        assert.ok(origin && fs.existsSync(path.join(root, origin[1])) && path.resolve(root, origin[1]).startsWith(source + path.sep), row.file + ' declaration origin');
      } else assert.equal(/^built from `?(packages\/[\w-]+\/src)`?$/.exec(row.origin)?.[1], 'packages/' + dir + '/src');
    }
  }
  console.log('All nine packed notice inventories and framework source/peer origins passed');
}

async function checkPeers(cwd, mode, names = ['controller', ...adapters, 'solid-late-ref']) {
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
    \`, { filename: 'Chart.svelte', generate: 'client', dev: ${mode === 'development'} });
    writeFileSync('Chart.js', component.js.code);
  `);
  const result = await build({
    absWorkingDir: cwd, bundle: true, write: false, platform: 'browser', outdir: 'out', minify: mode === 'production',
    conditions: [mode], define: { 'process.env.NODE_ENV': JSON.stringify(mode), __VUE_OPTIONS_API__: 'true', __VUE_PROD_DEVTOOLS__: 'false', __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: 'false' },
    stdin: { contents: fs.readFileSync(path.join(import.meta.dirname, 'mount.js'), 'utf8'), resolveDir: cwd },
    plugins: [fixtureGuard([cwd])],
  });
  const engine = process.env.AXYLO_ENGINE ?? 'chromium';
  const browser = engine === 'chromium' ? await chromium.launch({ channel: 'chrome' })
    : await ({ firefox, webkit })[engine].launch();
  console.log(engine, browser.version(), mode, names.join(', '));
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => { if (['warning', 'error'].includes(message.type())) errors.push(message.text()); });
    await page.setContent('<style>div {width:480px;height:280px}</style><main></main>');
    for (const file of result.outputFiles) {
      if (file.path.endsWith('.css')) await page.addStyleTag({ content: file.text });
      else await page.addScriptTag({ content: file.text });
    }
    assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement)
      .getPropertyValue('--axylo-stylesheet').trim()), '1');
    assert.deepEqual(errors, []);
    for (const name of names) {
      console.log('Checking mount, update and disposal for', name);
      await page.evaluate(key => window.mountChart(key), name);
      await page.waitForSelector('figure[aria-label="Orders"] svg', { timeout: 5000 });
      await page.evaluate(() => {
        window.original = document.querySelector('figure');
        window.host = window.original.parentNode;
        window.originalPath = window.original.querySelector('path.axylo-line').getAttribute('d');
        window.replaceChart();
      });
      await page.waitForSelector('figure[aria-label="Returns"] svg', { timeout: 5000 });
      await page.waitForFunction(() => window.original.querySelector('path.axylo-line').getAttribute('d') !== window.originalPath, undefined, { timeout: 5000 });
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
    all[name] = pack(name, 'packages/' + dir, '1.0.0');
  }
  const current = install('frameworks', { ...all }, true);
  await checkFrameworkOrigins(current);
  checkTypes(current);
  await checkPeers(current, 'production');
  await checkPeers(current, 'development');
  const solid1 = install('frameworks-solid1', { ...all }, true, true);
  checkTypes(solid1);
  await checkPeers(solid1, 'production', ['solid', 'solid-late-ref']);
  await checkPeers(solid1, 'development', ['solid', 'solid-late-ref']);
  console.log('Packed framework types, geometry updates, lifecycles and both Solid majors passed');
} finally {
  fs.rmSync(temp, { recursive: true, force: true });
}
