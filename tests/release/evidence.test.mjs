import assert from 'node:assert/strict';
import test from 'node:test';
import { checkResults } from '../../scripts/release-tests.mjs';

test('a green run must contain the required file and passing assertions', () => {
  const name = 'tests/dist/snippets.test.ts';
  const suite = { name, status: 'passed', assertionResults: [{ status: 'passed' }] };
  const check = (...testResults) => checkResults({ success: true, testResults }, [name]);
  check(suite);
  assert.throws(() => check());
  assert.throws(() => check({ ...suite, name: 'other/snippets.test.ts' }));
  assert.throws(() => check(suite, suite));
  assert.throws(() => check({ ...suite, assertionResults: [] }));
  for (const status of ['pending', 'skipped', 'failed', 'todo']) {
    assert.throws(() => check({ ...suite, assertionResults: [...suite.assertionResults, { status }] }));
  }
});
