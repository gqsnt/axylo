// Run on the reference machine, not a heterogeneous shared CI runner.
import { execFileSync } from 'node:child_process';
import { cpus, loadavg, platform, arch } from 'node:os';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
console.log(`graph-2k reference gate: Node ${process.version}; ${platform()} ${arch()}; ${cpus()[0]?.model ?? 'unknown CPU'}; load ${loadavg().map(value => value.toFixed(2)).join(', ')}`);
execFileSync(process.execPath, [
  path.join(root, 'node_modules/vitest/vitest.mjs'), 'run',
  '--configLoader', 'native', '--maxWorkers=1', '--reporter=default', '--silent=false',
  'packages/axylo/test/vnext-p1b-dense-perf.test.ts',
], {
  cwd: root,
  stdio: 'inherit',
  env: { ...process.env, AXYLO_BROWSER: '', AXYLO_GRAPH_PERF: '1' },
});
