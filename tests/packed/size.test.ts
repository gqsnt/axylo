/** The size budget: every packed entry within its cap, and no cap left without an entry. */
import { expect, it } from 'vitest';
import caps from '../../scripts/size-caps.json' with { type: 'json' };
// @ts-expect-error scripts/size.mjs is plain JavaScript without declarations
import { measure as untyped } from '../../scripts/size.mjs';

const measure = untyped as () => Promise<{ key: string; minifiedBytes: number; gzipBytes: number; capBytes: number; over: boolean }[]>;
const rows = await measure();

it('every entry is within its cap', () => {
  expect(rows.filter(row => row.over)).toEqual([]);
});

it('every cap belongs to a measured entry', () => {
  const measured = new Set(rows.map(row => row.key));
  expect(Object.keys(caps.gzip9Bytes).filter(key => !measured.has(key))).toEqual([]);
});

it('a bare import costs nothing', () => {
  const bare = rows.filter(row => row.key.startsWith('bare:'));
  expect(bare.length).toBeGreaterThan(10);
  for (const row of bare) expect(row.minifiedBytes, row.key).toBe(0);
});
