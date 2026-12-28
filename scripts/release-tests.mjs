// The current vNext evidence matrix is intentionally separate from acceptance/.
// Run a complete configuration and require actual passing cases in each named file.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
export const required = {
  unit: [
    'packages/axylo/test/animate.test.ts',
    'packages/axylo/test/c4-cartesian-feel.test.ts',
    'packages/axylo/test/c4-defaults-entries.test.ts',
    'packages/axylo/test/c44-compact-isolated-samples.test.ts',
    'packages/axylo/test/c55-text-legibility.test.ts',
    'packages/axylo/test/vnext-c7-w1a-device-columns.test.ts',
    'packages/axylo/test/vnext-c7-w1b-tooltip.test.ts',
    'packages/axylo/test/vnext-cartesian.test.ts',
    'packages/axylo/test/vnext-core-charts.test.ts',
    'packages/axylo/test/vnext-k2a-format-donut.test.ts',
    'packages/axylo/test/vnext-k2cd-theme-alloc.test.ts',
    'packages/axylo/test/vnext-k3a-line-zoom.test.ts',
    'packages/axylo/test/vnext-k3b-scatter-bubble.test.ts',
    'packages/axylo/test/vnext-s1a-ux-chrome.test.ts',
    'packages/axylo/test/w11-a11y-highcontrast.test.ts',
    'packages/axylo/test/w12-time-axis-dates.test.ts',
    'packages/axylo/test/w27-shown-number-noise.test.ts',
    'packages/axylo/test/w6-cartesian-bar-baseline.test.ts',
    'packages/axylo/test/shell-contracts.test.ts',
    'packages/axylo/test/shell-runtime.test.ts',
    'packages/axylo/test/vnext-line.test.ts',
    'packages/axylo/test/vnext-p1c-compact-perf.test.ts',
    'packages/axylo/test/c15-four-charts.test.ts',
    'packages/axylo/test/vnext-k4-delta-stream.test.ts',
    'packages/axylo/test/vnext-sync-export.test.ts',
    'packages/axylo/test/w7-a11y-keyboard.test.ts',
    'packages/ssr/test/adoption.test.ts',
    'packages/ssr/test/w28-extreme-ranges.test.ts',
    'packages/ssr/test/conformance-missing-labels.test.ts',
    'packages/web-components/test/web-components.test.ts',
    'apps/docs/test/compile-examples.test.ts',
    'apps/docs/test/examples-ssr.test.ts',
    'apps/docs/test/framework-docs.test.ts',
  ],
  browser: [
    'apps/docs/test/node.browser.test.ts',
    'apps/docs/test/examples.browser.test.ts',
    'apps/docs/test/site.browser.test.ts',
    'apps/docs/test/diagnostics.browser.test.ts',
  ],
  dist: [
    'tests/dist/node.test.ts',
    'tests/dist/package-contents.test.ts',
    'tests/dist/licence.test.ts',
    'tests/dist/satellites.test.ts',
    'tests/dist/snippets.test.ts',
    'tests/dist/types.test.ts',
    'tests/dist/bundlers.test.ts',
    'tests/dist/tree-shaking.test.ts',
  ],
  'dist-browser': [
    'tests/dist/first-chart.browser.test.ts',
    'tests/dist/vnext-all-charts.browser.test.ts',
    'tests/dist/c3-ecosystem.browser.test.ts',
    'tests/dist/csp.browser.test.ts',
    'tests/dist/export.browser.test.ts',
    'tests/dist/lifecycle.browser.test.ts',
  ],
  protocol: ['bench/ref/test/plan.test.mjs', 'bench/ref/test/smoke.test.mjs', 'bench/ref/test/parity.test.mjs'],
};

export function checkResults(report, files) {
  assert.equal(report.success, true);
  for (const file of files) {
    const matches = report.testResults.filter(test => path.resolve(root, test.name) === path.resolve(root, file));
    assert.equal(matches.length, 1, 'Expected one result for ' + file);
    const suite = matches[0];
    assert.equal(suite.status, 'passed', file);
    assert.ok(suite.assertionResults.length > 0, 'No assertions in ' + file);
    for (const result of suite.assertionResults)
      assert.equal(result.status, 'passed', file + ' / ' + result.fullName);
  }
}

function run(mode) {
  assert.ok(Object.hasOwn(required, mode), 'Expected one of ' + Object.keys(required).join(', '));
  const folder = fs.mkdtempSync(path.join(tmpdir(), 'axylo-results-'));
  const output = path.join(folder, 'results.json');
  const args = ['node_modules/vitest/vitest.mjs', 'run', mode.endsWith('browser') ? '--maxWorkers=1' : '--maxWorkers=2', '--reporter=default',
    '--reporter=json', '--outputFile.json=' + output];
  if (mode.startsWith('dist')) args.push('--config', 'tests/dist/vitest.config.ts');
  else if (mode === 'protocol') args.push('--config', 'bench/ref/vitest.config.ts');
  else args.push('--configLoader', 'native');
  try {
    execFileSync(process.execPath, args, {
      cwd: root, stdio: 'inherit',
      env: { ...process.env, AXYLO_BROWSER: mode.endsWith('browser') ? '1' : '', AXYLO_ENGINE: 'chromium' },
    });
    checkResults(JSON.parse(fs.readFileSync(output, 'utf8')), required[mode]);
    console.log(mode + ' required suites passed:', required[mode].join(', '));
  } finally {
    fs.rmSync(folder, { recursive: true, force: true });
  }
}

if (path.resolve(process.argv[1] ?? '') === import.meta.filename) run(process.argv[2]);
