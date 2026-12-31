// Installs the examples the way a reader would, outside this repository, and checks that they work.
//
//   node tests/consumers/run.mjs                 every project in matrix.mjs, with npm and with Bun
//   node tests/consumers/run.mjs react "vue 3.3" only these projects
//   node tests/consumers/run.mjs --npm           only npm (or --bun, --pnpm, --yarn)
//   node tests/consumers/run.mjs --keep          leave the installed projects on disk and print where they are
//
// The packages come from a local registry (scripts/registry.mjs) that serves this checkout's tarballs, so the
// commands are the documented ones: `npm install axylo @axylo/react`, `bun add axylo @axylo/react`. Each project is
// then type-checked, built and opened in Chrome, where its chart must draw, read out and update in place.
import { execFile, spawn } from 'node:child_process';
import fs from 'node:fs';
import { createServer } from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { parseArgs, promisify } from 'node:util';
import { chromium } from 'playwright-core';
import { packTarballs } from '../../scripts/pack.mjs';
import { startRegistry } from '../../scripts/registry.mjs';
import { consumers } from './matrix.mjs';

const root = path.resolve(import.meta.dirname, '../..');
const windows = process.platform === 'win32';
const { values: flags, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    npm: { type: 'boolean' },
    bun: { type: 'boolean' },
    pnpm: { type: 'boolean' },
    yarn: { type: 'boolean' },
    keep: { type: 'boolean' },
  },
});

const requested = ['npm', 'bun', 'pnpm', 'yarn'].filter(manager => flags[manager]);
const managers = requested.length > 0 ? requested : ['npm', 'bun'];
const nameOf = consumer => consumer.name ?? consumer.example;
const unknown = positionals.filter(name => !consumers.some(consumer => nameOf(consumer) === name));
if (unknown.length > 0) throw new Error(`Unknown project: ${unknown.join(', ')}. Choose from ${consumers.map(nameOf).join(', ')}`);
const jobs = consumers
  .filter(consumer => positionals.length === 0 || positionals.includes(nameOf(consumer)))
  .flatMap(consumer => managers.map(manager => ({ consumer, manager })));

const workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'axylo-consumers-'));
const registry = await startRegistry(path.join(workspace, 'registry'), packTarballs(path.join(workspace, 'registry')));

// Caches of its own: an unpublished axylo@1.0.0 must never reach the caches other projects install from.
const env = {
  ...Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^(npm|pnpm|yarn)_/i.test(key))),
  npm_config_registry: registry.url,
  npm_config_cache: path.join(workspace, 'npm-cache'),
  npm_config_store_dir: path.join(workspace, 'pnpm-store'),
  npm_config_cache_dir: path.join(workspace, 'pnpm-cache'),
  npm_config_state_dir: path.join(workspace, 'pnpm-state'),
  BUN_INSTALL_CACHE_DIR: path.join(workspace, 'bun-cache'),
  BUN_CONFIG_REGISTRY: registry.url,
  YARN_REGISTRY: registry.url,
  YARN_NPM_REGISTRY_SERVER: registry.url,
  YARN_UNSAFE_HTTP_WHITELIST: '127.0.0.1',
  YARN_CACHE_FOLDER: path.join(workspace, 'yarn-cache'),
};
const exec = promisify(execFile);
async function run(cwd, command, args) {
  try {
    // npm and bun are scripts on Windows, which only a shell can start. Node is not, and its path may hold spaces.
    return await exec(command, args, { cwd, env, shell: windows && command !== process.execPath, maxBuffer: 1 << 26 });
  } catch (error) {
    throw new Error(`${command} ${args.join(' ')} failed\n${error.stdout ?? ''}${error.stderr ?? error.message}`);
  }
}

function prepare(project, { example, packages, versions = {}, sources = [] }) {
  fs.cpSync(path.join(root, 'examples', example), project, {
    recursive: true,
    filter: file => !/^(node_modules|dist|package-lock\.json|bun\.lock|pnpm-lock\.yaml|yarn\.lock)$/.test(path.basename(file)),
  });
  const file = path.join(project, 'package.json');
  const manifest = JSON.parse(fs.readFileSync(file, 'utf8'));
  for (const name of packages) {
    if (!manifest.dependencies[name]) throw new Error(`examples/${example} does not depend on ${name}`);
    delete manifest.dependencies[name];
  }
  const left = Object.keys(manifest.dependencies).filter(name => /^(axylo$|@axylo\/)/.test(name));
  if (left.length > 0) throw new Error(`examples/${example} needs more than the documented install: ${left.join(', ')}`);
  for (const [name, version] of Object.entries(versions)) {
    manifest[manifest.devDependencies[name] ? 'devDependencies' : 'dependencies'][name] = version;
  }
  fs.writeFileSync(file, JSON.stringify(manifest, null, 2));
  for (const [source, from, to] of sources) {
    const at = path.join(project, source);
    const text = fs.readFileSync(at, 'utf8');
    if (!text.includes(from)) throw new Error(`examples/${example}/${source} no longer contains ${from}`);
    fs.writeFileSync(at, text.replaceAll(from, to));
  }
}

/** Every installed copy of the core package: two of them would mean two chart runtimes on a page. */
function copiesOfCore(directory) {
  const real = new Set();
  for (const file of fs.readdirSync(directory, { recursive: true, encoding: 'utf8' })) {
    if (file.endsWith(path.join('node_modules', 'axylo', 'package.json')) || file === path.join('axylo', 'package.json')) {
      real.add(fs.realpathSync(path.join(directory, file)));
    }
  }
  return [...real];
}

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
async function serve(project, example, manager) {
  if (example === 'ssr') {
    const server = spawn(manager === 'bun' ? 'bun' : process.execPath, ['server.ts'], { cwd: project, env: { ...env, PORT: '0' }, shell: windows && manager === 'bun' });
    let output = '';
    const url = await new Promise((resolve, reject) => {
      server.stderr.on('data', chunk => { output += chunk; });
      server.stdout.on('data', chunk => {
        output += chunk;
        const address = /http:\/\/localhost:\d+/.exec(output);
        if (address) resolve(address[0]);
      });
      server.on('exit', () => reject(new Error(`the server stopped\n${output}`)));
    });
    return { url, close: () => server.kill() };
  }
  const server = createServer((request, response) => {
    const { pathname } = new URL(request.url, 'http://localhost');
    const file = path.join(project, 'dist', pathname === '/' ? 'index.html' : pathname);
    if (!fs.existsSync(file)) return response.writeHead(404).end();
    response.setHeader('content-type', types[path.extname(file)] ?? 'application/octet-stream');
    response.end(fs.readFileSync(file));
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  return { url: `http://127.0.0.1:${server.address().port}`, close: () => server.close() };
}

const assert = (condition, message) => { if (!condition) throw new Error(message); };

/** What a reader does with an example: look, hover, press a button. */
async function use(browser, url, example) {
  const page = await browser.newPage();
  const problems = [];
  page.on('pageerror', error => problems.push(error.message));
  page.on('console', message => {
    if (message.type() === 'error' && !/favicon/.test(message.location().url)) problems.push(message.text());
  });
  try {
    const plot = page.locator('.axylo-svg').first();
    if (example === 'ssr') {
      const html = await (await fetch(url)).text();
      for (const missing of ['/missing.js', '/dist', '/../server.ts', '/%zz', '/toString']) {
        assert((await fetch(url + missing)).status === 404, `${missing} did not answer 404`);
      }
      assert(html.includes('data-axylo-ssr') && html.includes('<path'), 'the server sent no chart');
      // Marks the server's own nodes once the page is parsed, which is before any module runs (DOMContentLoaded
      // comes after them), to see whether the client adopts them.
      await page.addInitScript(() => document.addEventListener('readystatechange', () => {
        for (const svg of document.querySelectorAll('figure[data-axylo-ssr] .axylo-svg')) svg.serverNode = true;
      }, { once: true }));
      await page.route('**/client.js', async route => {
        await new Promise(resolve => setTimeout(resolve, 300));
        await route.continue();
      });
    }
    await page.goto(url);
    await plot.locator('path').first().waitFor({ state: 'attached' });
    if (example === 'ssr') {
      await page.locator('figure:not([data-axylo-ssr])').waitFor();
      assert(await plot.evaluate(svg => svg.serverNode === true), 'the client replaced the server markup');
    }
    const box = await plot.boundingBox();
    assert(box && box.width > 300 && box.height > 150, `the plot measures ${box?.width} × ${box?.height}`);
    await page.locator('.axylo-legend:not([data-direct])').first().waitFor();

    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    // The line chart of the root entry paints its readout on a canvas over the plot; the features use an element.
    if (example === 'vanilla') await page.locator('.axylo-stage canvas').first().waitFor();
    else {
      const tooltip = page.locator('.axylo-tooltip:visible').first();
      await tooltip.waitFor();
      assert(/\d/.test(await tooltip.innerText()), 'the tooltip shows no value');
    }

    if (example !== 'ssr') {
      const lines = () => plot.evaluate(svg => [...svg.querySelectorAll('path')].map(line => line.getAttribute('d')).join());
      const before = await lines();
      await plot.evaluate(svg => { svg.firstNode = true; });
      await page.getByRole('button', { name: '52 weeks' }).click();
      await page.waitForFunction(previous => [...document.querySelector('.axylo-svg').querySelectorAll('path')]
        .map(line => line.getAttribute('d')).join() !== previous, before);
      assert(await plot.evaluate(svg => svg.firstNode === true), 'the update mounted a new chart instead of updating');
    }
    assert(problems.length === 0, `the page reported:\n${problems.join('\n')}`);
  } finally {
    await page.close();
  }
}

async function check(browser, { consumer, manager }) {
  const { example, packages } = consumer;
  const project = path.join(workspace, `${nameOf(consumer).replaceAll(/\W+/g, '-')}-${manager}`);
  prepare(project, consumer);
  const installArgs = {
    npm: ['install', ...packages, '--no-audit', '--no-fund', '--loglevel=error'],
    bun: ['add', ...packages],
    pnpm: ['add', ...packages],
    yarn: ['add', ...packages],
  }[manager];
  await run(project, manager, installArgs);
  const copies = copiesOfCore(path.join(project, 'node_modules'));
  assert(copies.length === 1, `expected one copy of axylo, found ${copies.length}`);

  const script = name => run(project, manager, ['run', name]);
  await script('typecheck');
  // The examples skip library checks, as most projects do; the declarations of these packages must stand without it.
  const strict = await run(project, process.execPath, ['node_modules/typescript/bin/tsc', '--skipLibCheck', 'false']).catch(error => error.message);
  // Other libraries may fail here, but TypeScript must have run.
  assert(typeof strict !== 'string' || /error TS\d/.test(strict), `TypeScript did not run:\n${strict}`);
  const broken = typeof strict === 'string' ? strict.split('\n').filter(line => /node_modules\/(axylo|@axylo)\/.*error TS/.test(line)) : [];
  assert(broken.length === 0, `the published declarations do not type-check:\n${broken.join('\n')}`);
  await script('build');

  const server = await serve(project, example, manager);
  try {
    await use(browser, server.url, example);
  } finally {
    server.close();
  }
  if (!flags.keep) fs.rmSync(project, { recursive: true, force: true });
}

const channel = process.env.AXYLO_CHROME ? { executablePath: process.env.AXYLO_CHROME } : { channel: 'chrome' };
const browser = await chromium.launch(channel);
const failures = [];
const queue = [...jobs];
try {
  await Promise.all(Array.from({ length: Math.min(4, os.availableParallelism()) }, async () => {
    for (let job; (job = queue.shift());) {
      const label = `${nameOf(job.consumer)} with ${job.manager}`;
      const started = performance.now();
      try {
        await check(browser, job);
        console.log(`✓ ${label} (${((performance.now() - started) / 1000).toFixed(1)} s)`);
      } catch (error) {
        failures.push(label);
        console.error(`✗ ${label}\n${error.message.replaceAll(/^/gm, '    ')}`);
      }
    }
  }));
} finally {
  await browser.close();
  await registry.close();
  if (flags.keep) console.log(`Projects kept in ${workspace}`);
  else fs.rmSync(workspace, { recursive: true, force: true });
}
if (failures.length > 0) {
  console.error(`${failures.length} of ${jobs.length} failed: ${failures.join(', ')}`);
  process.exitCode = 1;
} else console.log(`${jobs.length} projects installed, built and drawn`);
