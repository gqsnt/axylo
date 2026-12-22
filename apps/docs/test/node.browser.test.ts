/**
 * Runs in Node, after `npm run build`, with the browser suite (it needs the packed packages, not a browser).
 * The Node examples quoted on the Diagnostics page (apps/docs/examples/node, copied into the packed consumer)
 * run against the installed tarball: check.mjs and validate.ts as scripts, chart-data.test.ts as a Vitest test
 * in a run of its own rooted in the consumer.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { stripVTControlCharacters } from 'node:util';
import { buildSite } from '../lib/site.mjs';
import { repoRoot } from '../lib/examples.mjs';
import { consumerDir, installed } from '../lib/consumer.mjs';

beforeAll(async () => { await buildSite(); }, 180_000);

describe('Node examples, against the packed package', () => {
  it.each([
    { build: 'production', flags: [] },
    { build: 'development', flags: ['--conditions=development'] },
  ])('check.mjs reports the gap warning in the $build build', ({ flags }) => {
    const out = execFileSync(process.execPath, [...flags, 'check.mjs'], { cwd: path.join(consumerDir, 'src/node'), encoding: 'utf8' });
    expect(out.trim().split('\n')).toEqual([expect.stringMatching(/^AX103 warning(?: .+)?$/)]);
  });

  it('validate.ts runs and finds nothing blocking', () => {
    const out = execFileSync(process.execPath, ['--experimental-strip-types', '--no-warnings', path.join(consumerDir, 'src/node/validate.ts')], { cwd: consumerDir, encoding: 'utf8' });
    expect(out.trim()).toBe('Checked "Orders per day": 0 diagnostics, none blocking.');
  });

  it('chart-data.test.ts passes as a test', () => {
    fs.writeFileSync(path.join(consumerDir, 'vitest.config.mjs'), "export default { test: { include: ['src/node/*.test.ts'] } };\n");
    const vitest = path.join(repoRoot, 'node_modules/vitest/vitest.mjs');
    const out = execFileSync(process.execPath, [vitest, 'run', '--root', consumerDir, '--config', path.join(consumerDir, 'vitest.config.mjs')], { cwd: consumerDir, encoding: 'utf8', env: { ...process.env, AXYLO_BROWSER: '' } });
    expect(stripVTControlCharacters(out)).toMatch(/Tests\s+1 passed \(1\)/);
  });

  it.each([
    { flavour: 'prod', flags: [] },
    { flavour: 'dev', flags: ['--conditions=development'] },
  ])('the $flavour example resolves the installed tarball, not the workspace', ({ flavour, flags }) => {
    const url = execFileSync(process.execPath, [...flags, '--input-type=module', '-e', "console.log(import.meta.resolve('axylo'))"], { cwd: path.join(consumerDir, 'src/node'), encoding: 'utf8' }).trim();
    const resolved = fs.realpathSync(fileURLToPath(url));
    expect(resolved).toBe(path.join(fs.realpathSync(installed('axylo')), 'dist', flavour, 'index.js'));
  });
});
