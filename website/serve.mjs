// Builds the website, serves it, and builds it again when one of its files or a built package changes.
//   npm run docs:dev [-- --port 4000]
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { spawnSync } from 'node:child_process';
import { distDir, repoRoot, websiteRoot } from './lib/repo.mjs';
import { serve } from './lib/serve.mjs';

const { values } = parseArgs({ options: { port: { type: 'string', default: '4000' } } });
// A process per build, so that changes to the generator itself are picked up too.
const build = () => spawnSync(process.execPath, [path.join(websiteRoot, 'build.mjs')], { stdio: 'inherit' }).status === 0;

if (!build()) process.exit(1);
const server = await serve(distDir, { port: Number(values.port) });
console.log(`Serving ${server.url('')}`);

let timer;
const changed = (_event, file) => {
  if (file && /^(dist|\.cache)/.test(file)) return;
  clearTimeout(timer);
  timer = setTimeout(build, 150);
};
fs.watch(websiteRoot, { recursive: true }, changed);
fs.watch(path.join(repoRoot, 'packages/axylo/dist'), () => changed());
