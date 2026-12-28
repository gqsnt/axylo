import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import { checkResults, required } from '../../scripts/release-tests.mjs';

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


test('legacy ledger accounts for every original criterion and journey without granting legacy passes', () => {
  const read = relative => fs.readFileSync(new URL(relative, import.meta.url), 'utf8');
  const matrix = JSON.parse(read('../../acceptance/matrix.json'));
  const journeys = JSON.parse(read('../../acceptance/journeys.json'));
  const ledger = read('../../docs/evidence/v1-legacy-mapping.md');
  const [criteria, rest] = ledger.split('## Historical journeys');
  const journeyRows = rest.split('## Decision boundary')[0];
  const ids = text => [...text.matchAll(/^\| `([^`]+)` \|/gm)].map(match => match[1]);
  assert.deepEqual(ids(criteria).sort(), matrix.map(item => item.id).sort());
  assert.deepEqual(ids(journeyRows).sort(), journeys.map(item => item.id).sort());
  const statuses = [...criteria.matchAll(/^\| `[^`]+` \| ([^|]+) \|/gm)].map(match => match[1]);
  assert.equal(statuses.length, matrix.length);
  for (const status of statuses) assert.ok(['current-equivalent', 'changed contract', 'partial', 'unqualified', 'historical only'].includes(status));
  const gated = Object.values(required).flat();
  for (const [, file] of ledger.matchAll(/`((?:packages|tests|apps)\/[^`]+\.test\.ts)`/g)) {
    assert.ok(fs.existsSync(new URL('../../' + file, import.meta.url)), 'missing current test ' + file);
    assert.ok(gated.includes(file), 'current test not bound to complete passing release run: ' + file);
  }
});
