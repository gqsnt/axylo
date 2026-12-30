// Type-checks every project in parallel. The framework packages and the packed tests read the built declarations
// of the packages they depend on, so run `npm run build` first.
import { spawn } from 'node:child_process';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const projects = [
  ...['axylo', 'ssr', 'web-components', 'framework-core', 'react', 'vue', 'svelte', 'solid', 'preact'].map(name => `packages/${name}`),
  'tests/packed',
];

const check = project => new Promise(resolve => {
  const tsc = spawn(process.execPath, [path.join(root, 'node_modules/typescript/bin/tsc'), '-p', project, '--noEmit'], { cwd: root });
  let output = '';
  for (const stream of [tsc.stdout, tsc.stderr]) stream.on('data', chunk => { output += chunk; });
  tsc.on('close', status => resolve({ project, status, output }));
});

const results = await Promise.all(projects.map(check));
for (const { project, output } of results.filter(r => r.status !== 0)) console.error(`${project}\n${output}`);
if (results.some(r => r.status !== 0)) process.exitCode = 1;
else console.log(`${projects.length} projects type-check`);
