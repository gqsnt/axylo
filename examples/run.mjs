// Runs one example against this checkout, for as long as the packages are not on npm.
//
//   npm run example react              installs examples/react with npm and starts it
//   bun run example react              the same with Bun
//   node examples/run.mjs react --pnpm the same with pnpm
//
// Build the packages first (npm run build). The example's own package.json is used as it is: its Axylo packages come
// from a local registry (scripts/registry.mjs) that serves this checkout.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { packTarballs } from '../scripts/pack.mjs';
import { startRegistry } from '../scripts/registry.mjs';

const MANAGERS = ['npm', 'bun', 'pnpm'];
const examples = fs.readdirSync(import.meta.dirname).filter(name => fs.existsSync(path.join(import.meta.dirname, name, 'package.json')));
const [name] = process.argv.slice(2).filter(argument => !argument.startsWith('--'));
if (!examples.includes(name)) {
  console.error(`Usage: npm run example <name> | bun run example <name> | node examples/run.mjs <name> --pnpm\n\nExamples: ${examples.join(', ')}`);
  process.exit(1);
}
const explicit = MANAGERS.find(candidate => process.argv.includes(`--${candidate}`));
const detected = MANAGERS.find(candidate => new RegExp(`^${candidate}/`, 'i').test(process.env.npm_config_user_agent ?? ''));
const manager = explicit ?? detected ?? 'npm';
const directory = path.join(import.meta.dirname, name);
const cache = path.resolve(import.meta.dirname, '../node_modules/.cache/axylo-examples');

const baseEnv = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^(npm|pnpm)_/i.test(key)));
const run = (args, env = {}) => new Promise((resolve, reject) => {
  const child = spawn(manager, args, { cwd: directory, stdio: 'inherit', shell: process.platform === 'win32', env: { ...baseEnv, ...env } });
  child.on('exit', status => status === 0 ? resolve() : reject(new Error(`${manager} ${args.join(' ')} exited with ${status}`)));
});

// Installs afresh: the version number stays the same while the packages change. The caches are this script's own,
// so an unpublished build never reaches other projects.
for (const stale of ['node_modules', 'package-lock.json', 'bun.lock', 'pnpm-lock.yaml']) {
  fs.rmSync(path.join(directory, stale), { recursive: true, force: true });
}
for (const staleCache of ['bun', 'pnpm-store', 'pnpm-cache', 'pnpm-state']) {
  fs.rmSync(path.join(cache, staleCache), { recursive: true, force: true });
}
const registry = await startRegistry(path.join(cache, 'tarballs'), packTarballs(path.join(cache, 'tarballs')));
try {
  const installArgs = manager === 'pnpm' ? ['install', '--no-frozen-lockfile'] : ['install'];
  await run(installArgs, {
    npm_config_registry: registry.url,
    npm_config_cache: path.join(cache, 'npm'),
    npm_config_store_dir: path.join(cache, 'pnpm-store'),
    npm_config_cache_dir: path.join(cache, 'pnpm-cache'),
    npm_config_state_dir: path.join(cache, 'pnpm-state'),
    BUN_CONFIG_REGISTRY: registry.url,
    BUN_INSTALL_CACHE_DIR: path.join(cache, 'bun'),
  });
} finally {
  await registry.close();
}
if (name === 'ssr') {
  await run(['run', 'build']);
  await run(['run', 'start']);
} else await run(['run', 'dev']);
