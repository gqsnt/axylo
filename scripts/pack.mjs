// Packs every published package as npm would publish it and unpacks the tarballs where the tests can use them.
//
//   node scripts/pack.mjs             runs the root build first (npm run build)
//   node scripts/pack.mjs --no-build  packs whatever packages/*/dist holds now
//
// Output (all git-ignored):
//   tests/packed/.packed/<name>-<version>.tgz     the tarballs, exactly what `npm publish` would upload
//   tests/packed/.packed/manifest.json            what npm pack reported (file list, integrity) per package
//   tests/packed/.packed/node_modules/<name>      every tarball unpacked side by side
//   tests/packed/fixtures/<fixture>/node_modules  `npm install --offline` of the fixture's own package.json: the
//                                                 packed tarballs through their `file:` specifiers. No links.
//   tests/packed/fixtures/<fixture>/example/      copies of tests/packed/first-chart, resolving from the fixture
//
// Every fixture sits under the repository, whose root node_modules links the workspace packages; resolution
// from a fixture could fall back to them for anything it did not install. `fixtureGuard` (esbuild) and
// tests/packed/guard/node-guard.mjs (Node) fail any resolution that leaves the fixture, so such a fallback is an
// error rather than a silent pass. The fixtures depend on nothing but the tarballs, so the install is --offline
// and never asks a registry. Installs with real frameworks from a registry are tests/consumers.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { tmpdir } from 'node:os';

const root = path.resolve(import.meta.dirname, '..');
const packedTests = path.join(root, 'tests/packed');
const packed = path.join(packedTests, '.packed');
const windows = process.platform === 'win32';

/** Every published package, dependencies first. */
export const PACKAGES = {
  axylo: 'packages/axylo',
  '@axylo/ssr': 'packages/ssr',
  '@axylo/web-components': 'packages/web-components',
  '@axylo/framework-core': 'packages/framework-core',
  '@axylo/react': 'packages/react',
  '@axylo/vue': 'packages/vue',
  '@axylo/svelte': 'packages/svelte',
  '@axylo/solid': 'packages/solid',
  '@axylo/preact': 'packages/preact',
};

/** The fixtures and the first-chart examples each one carries. What each installs is its own package.json. */
export const FIXTURES = { npm: ['npm.ts'], script: ['script.html'] };

// npm run, npx and Vitest started through them pass their own settings down as npm_config_* variables
// (one of them, allow-scripts, makes a project install refuse to run); the fixtures install with defaults.
const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^npm_/i.test(k)));
/** Runs npm in `cwd` and returns its output, captured in a file because a full inventory overflows a pipe. */
export function runNpm(cwd, args, cache = process.env.npm_config_cache) {
  const temp = fs.mkdtempSync(path.join(tmpdir(), 'axylo-npm-'));
  const output = path.join(temp, 'stdout');
  const fd = fs.openSync(output, 'w');
  try {
    const cli = process.env.npm_execpath;
    const npmCli = cli && /\.[cm]?js$/i.test(cli) ? cli : null;
    execFileSync(npmCli ? process.execPath : windows ? 'npm.cmd' : 'npm', npmCli ? [npmCli, ...args] : args, {
      cwd, shell: windows && !npmCli, env: { ...env, npm_config_cache: cache }, stdio: ['ignore', fd, 'inherit'],
    });
    return fs.readFileSync(output, 'utf8');
  } finally {
    fs.closeSync(fd);
    fs.rmSync(temp, { recursive: true, force: true });
  }
}

const inside = (parent, child) => {
  const relative = path.relative(parent, child);
  return relative !== '' && !relative.startsWith('..') && !path.isAbsolute(relative);
};

/** Files under `dir`, as forward-slash paths relative to it. */
function walk(dir, base = dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(e =>
    e.isDirectory() ? walk(path.join(dir, e.name), base) : [path.relative(base, path.join(dir, e.name)).split(path.sep).join('/')]);
}

/**
 * An esbuild plugin that fails the build when any import resolves outside `roots` (absolute directories):
 * what esbuild would otherwise find by walking up from a fixture into the repository's node_modules.
 */
export function fixtureGuard(roots) {
  return {
    name: 'fixture-guard',
    setup(build) {
      build.onResolve({ filter: /.*/ }, async args => {
        if (args.pluginData?.guarded || args.kind === 'entry-point') return undefined;
        const result = await build.resolve(args.path, {
          kind: args.kind, importer: args.importer, resolveDir: args.resolveDir, namespace: args.namespace, pluginData: { guarded: true },
        });
        if (result.errors.length > 0 || result.external || result.namespace !== 'file') return result;
        if (!roots.some(r => inside(r, result.path))) {
          return { errors: [{ text: `[fixture guard] ${JSON.stringify(args.path)} imported from ${args.importer || '(stdin)'} resolved outside the fixture, to ${result.path}` }] };
        }
        return result;
      });
    },
  };
}

/** Packs the packages into `destination` without installing anything, and returns what npm reported for each. */
export function packTarballs(destination, { cache = process.env.npm_config_cache, log = () => {} } = {}) {
  fs.rmSync(destination, { recursive: true, force: true });
  fs.mkdirSync(destination, { recursive: true });
  const packages = {};
  const workspaces = Object.values(PACKAGES).flatMap(dir => ['--workspace', dir]);
  const reports = JSON.parse(runNpm(root, ['pack', '--json', '--offline', '--ignore-scripts', '--pack-destination', destination, ...workspaces], cache));
  for (const [name, dir] of Object.entries(PACKAGES)) {
    const report = Array.isArray(reports) ? reports.find(r => r.name === name) : reports[name];
    if (!report) throw new Error(`npm pack reported nothing for ${name}`);
    packages[name] = {
      directory: dir,
      version: report.version,
      tarball: report.filename,
      integrity: report.integrity,
      size: report.size,
      unpackedSize: report.unpackedSize,
      files: report.files.map(f => f.path).sort(),
    };
    log(`packed ${report.filename}: ${report.files.length} files, ${report.size} bytes`);
  }
  return packages;
}

export function pack({ build = true, log = console.log } = {}) {
  if (build) log(runNpm(root, ['run', 'build']));
  const cache = path.join(packedTests, '.out/npm-cache');
  const manifest = { packedAt: new Date().toISOString(), packages: packTarballs(packed, { cache, log }) };
  for (const [name, { tarball }] of Object.entries(manifest.packages)) {
    const at = path.join(packed, 'node_modules', name);
    fs.mkdirSync(at, { recursive: true });
    execFileSync('tar', ['-xzf', path.join('..', ...name.split('/').map(() => '..'), tarball), '--strip-components=1'], { cwd: at });
  }

  for (const [fixture, examples] of Object.entries(FIXTURES)) {
    const dir = path.join(packedTests, 'fixtures', fixture);
    for (const generated of ['node_modules', 'example', '.out']) fs.rmSync(path.join(dir, generated), { recursive: true, force: true });
    runNpm(dir, ['install', '--offline', '--ignore-scripts', '--no-audit', '--no-fund', '--no-package-lock', '--loglevel=error'], cache);
    const declared = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8'));
    for (const name of Object.keys(declared.dependencies ?? {}).filter(n => n in PACKAGES)) {
      const at = path.join(dir, 'node_modules', name);
      if (fs.lstatSync(at).isSymbolicLink()) throw new Error(`${fixture}: npm linked ${name} instead of installing the tarball`);
      const files = walk(at).sort();
      if (files.join('\n') !== manifest.packages[name].files.join('\n')) throw new Error(`${fixture}: installed ${name} differs from npm pack's file list`);
    }
    fs.mkdirSync(path.join(dir, 'example'), { recursive: true });
    for (const file of examples) fs.copyFileSync(path.join(packedTests, 'first-chart', file), path.join(dir, 'example', file));
  }
  fs.writeFileSync(path.join(packed, 'manifest.json'), JSON.stringify(manifest, null, 1));
  log(`fixtures installed: ${Object.keys(FIXTURES).join(', ')}`);
  return manifest;
}

if (path.resolve(process.argv[1] ?? '') === import.meta.filename) {
  pack({ build: !process.argv.includes('--no-build') });
}
