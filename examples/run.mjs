// Runs one example against this checkout, for as long as the packages are not on npm.
//
//   npm run example react             installs examples/react with npm and starts it
//   bun run example react             the same with Bun
//
// Build the packages first (npm run build). The example's own package.json is used as it is: its Axylo packages come
// from a local registry (scripts/registry.mjs) that serves this checkout.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { packTarballs } from '../scripts/pack.mjs';
import { startRegistry } from '../scripts/registry.mjs';

const examples = fs.readdirSync(import.meta.dirname).filter(name => fs.existsSync(path.join(import.meta.dirname, name, 'package.json')));
const [name] = process.argv.slice(2).filter(argument => !argument.startsWith('--'));
if (!examples.includes(name)) {
  console.error(`Usage: npm run example <name> (or: bun run example <name>)\n\nExamples: ${examples.join(', ')}`);
  process.exit(1);
}
const invokedByBun = /^bun\//i.test(process.env.npm_config_user_agent ?? '');
const manager = process.argv.includes('--bun') || (!process.argv.includes('--npm') && invokedByBun) ? 'bun' : 'npm';
const directory = path.join(import.meta.dirname, name);
const cache = path.resolve(import.meta.dirname, '../node_modules/.cache/axylo-examples');

const baseEnv = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^npm_/i.test(key)));
const run = (args, env = {}) => new Promise((resolve, reject) => {
  const child = spawn(manager, args, { cwd: directory, stdio: 'inherit', shell: process.platform === 'win32', env: { ...baseEnv, ...env } });
  child.on('exit', status => status === 0 ? resolve() : reject(new Error(`${manager} ${args.join(' ')} exited with ${status}`)));
});

// Installs afresh: the version number stays the same while the packages change. The caches are this script's own,
// so an unpublished build never reaches other projects.
for (const stale of ['node_modules', 'package-lock.json', 'bun.lock']) fs.rmSync(path.join(directory, stale), { recursive: true, force: true });
fs.rmSync(path.join(cache, 'bun'), { recursive: true, force: true });
const registry = await startRegistry(path.join(cache, 'tarballs'), packTarballs(path.join(cache, 'tarballs')));
try {
  await run(['install'], {
    npm_config_registry: registry.url,
    npm_config_cache: path.join(cache, 'npm'),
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
