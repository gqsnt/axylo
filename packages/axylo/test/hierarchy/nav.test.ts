/**
 * Hierarchical keyboard movement of the treemap and sunburst drivers: ArrowLeft / ArrowRight siblings, Home / End
 * first and last sibling, ArrowDown first child, ArrowUp parent, Enter / Space open a branch or select a leaf,
 * Escape leaves the branch in view.
 */
import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { childAt, childCount, within } from '../../src/hierarchy/tree';
import { sunburstDriver } from '../../src/charts/sunburst';
import { treemapDriver, type HierarchyData } from '../../src/charts/treemap';
import type { NavigationKey } from '../../src/shell/contracts';
import { arbTree } from '../support/hierarchies';

type Kind = 'treemap' | 'sunburst';
const prepare = (data: HierarchyData, kind: Kind) => {
  const r = (kind === 'treemap' ? treemapDriver : sunburstDriver).prepare({ data }, { report() {} });
  if (!r.ok) throw new Error('Valid hierarchy was rejected');
  return r.state;
};
type State = ReturnType<typeof prepare>;
/** The view after `key` on `focus` with `root` in view: a driver answers a bare index when only the focus moves. */
const press = (s: State, root: number, focus: number, key: NavigationKey, kind: Kind) => {
  s.rootIndex = root;
  const r = (kind === 'treemap' ? treemapDriver : sunburstDriver).navigate(s, focus, key);
  const next = typeof r === 'number' ? { focus: r, select: false } : { focus: r.focus, select: r.select };
  return { root: s.rootIndex, ...next };
};

const FIXTURE = { label: 'R', children: [
  { label: 'A', children: [{ label: 'a1', value: 1 }, { label: 'a2', value: 2 }, { label: 'a3', value: 3 }] },
  { label: 'B', value: 4 },
  { label: 'C', children: [{ label: 'c1', value: 5 }] },
] };
// Pre-order: R0 A1 a1 2 a2 3 a3 4 B5 C6 c1 7
const KINDS = ['treemap', 'sunburst'] as const;
const KEYS: readonly NavigationKey[] = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown', 'Enter', ' ', 'Escape'];

describe.each(KINDS)('%s keyboard movement', kind => {
  const at = (focus: number, key: NavigationKey, root = 0) => press(prepare(FIXTURE, kind), root, focus, key, kind);

  it('siblings, ends, child and parent on the fixture', () => {
    expect(at(1, 'ArrowRight').focus).toBe(5);
    expect(at(5, 'ArrowRight').focus).toBe(6);
    expect(at(6, 'ArrowRight').focus).toBe(6);
    expect(at(1, 'ArrowLeft').focus).toBe(1);
    expect(at(3, 'Home').focus).toBe(2);
    expect(at(2, 'End').focus).toBe(4);
    expect(at(1, 'ArrowDown').focus).toBe(2);
    expect(at(5, 'ArrowDown').focus).toBe(5);
    expect(at(3, 'ArrowUp').focus).toBe(1);
    expect(at(0, 'ArrowUp')).toEqual({ root: 0, focus: 0, select: false });
  });

  it('Enter and Space open a branch and focus its first child', () => {
    expect(at(1, 'Enter')).toMatchObject({ root: 1, focus: 2 });
    expect(at(6, ' ')).toMatchObject({ root: 6, focus: 7 });
    // On the branch in view (the whole plot, or the center) they go into it.
    expect(at(1, 'Enter', 1)).toEqual({ root: 1, focus: 2, select: false });
  });

  it('up from the branch in view shows its parent; its siblings are out of reach', () => {
    expect(at(1, 'ArrowUp', 1)).toEqual({ root: 0, focus: 0, select: false });
    expect(at(2, 'ArrowUp', 1)).toEqual({ root: 1, focus: 1, select: false });
    expect(at(1, 'ArrowRight', 1).focus).toBe(1);
  });

  it('for any tree and node, Escape after Enter returns to the view it came from, on the same node', () => {
    fc.assert(fc.property(arbTree(4), fc.nat(), (tree, pick) => {
      const s = prepare(tree, kind), m = s.model;
      const n = 1 + (pick % (m.count - 1));
      const p = m.parent[n]!;
      const leaf = childCount(m, n) === 0;
      const r = press(s, p, n, 'Enter', kind);
      // A treemap leaf is selected where it is, never opening its parent. A sunburst centers any arc.
      if (kind === 'treemap' && leaf) {
        expect(r).toEqual({ root: p, focus: n, select: true });
        return;
      }
      expect(r).toMatchObject({ root: n, focus: leaf ? n : childAt(m, n, 0) });
      expect(press(s, n, r.focus, 'Escape', kind)).toEqual({ root: p, focus: n, select: false });
      // A centered leaf has nothing to go into: activating it again goes back too.
      if (leaf) expect(press(s, n, n, 'Enter', kind)).toEqual({ root: p, focus: n, select: false });
    }), { numRuns: 200 });
  });

  it('for any tree, node and key: focus stays in the view and the moves are consistent', () => {
    fc.assert(fc.property(arbTree(4), fc.nat(), fc.constantFrom(...KEYS), (tree, pick, key) => {
      const s = prepare(tree, kind), m = s.model;
      const focus = pick % m.count;
      const p = m.parent[focus]!;
      const root = p >= 0 && pick % 2 ? p : 0;
      const r = press(s, root, focus, key, kind);
      expect(within(m, r.root, r.focus)).toBe(true);
      const again = (next: NavigationKey) => press(s, r.root, r.focus, next, kind).focus;
      if (key === 'PageUp' || key === 'PageDown') expect(r).toEqual({ root, focus, select: false });
      if (key === 'ArrowDown' && childCount(m, focus) > 0) expect(m.parent[r.focus]).toBe(focus);
      if (key === 'ArrowUp' && p >= 0) expect(r.focus).toBe(p);
      if ((key === 'ArrowLeft' || key === 'ArrowRight' || key === 'Home' || key === 'End') && focus !== root) expect(m.parent[r.focus]).toBe(p);
      if (key === 'Home' && focus !== root) expect(r.focus).toBe(childAt(m, p, 0));
      if (key === 'End' && focus !== root) expect(r.focus).toBe(childAt(m, p, childCount(m, p) - 1));
      if (key === 'ArrowRight' && r.focus !== focus) expect(again('ArrowLeft')).toBe(focus);
      if (key === 'ArrowDown' && r.focus !== focus) expect(again('ArrowUp')).toBe(focus);
      if ((key === 'Enter' || key === ' ') && childCount(m, focus) > 0) { expect(r.root).toBe(focus); expect(m.parent[r.focus]).toBe(focus); }
      if ((key === 'Enter' || key === ' ') && childCount(m, focus) === 0) expect(r.select).toBe(true);
    }), { numRuns: 400 });
  });
});

describe('activating a leaf', () => {
  it('a treemap selects it where it is', () => {
    const at = (focus: number, root: number) => press(prepare(FIXTURE, 'treemap'), root, focus, 'Enter', 'treemap');
    expect(at(3, 0)).toEqual({ root: 0, focus: 3, select: true });
    expect(at(5, 0)).toEqual({ root: 0, focus: 5, select: true });
    expect(at(3, 1)).toEqual({ root: 1, focus: 3, select: true });
  });

  it('a sunburst centers it, then goes up one level with focus kept on it', () => {
    const at = (focus: number, key: NavigationKey, root: number) => press(prepare(FIXTURE, 'sunburst'), root, focus, key, 'sunburst');
    expect(at(3, 'Enter', 0)).toMatchObject({ root: 3, focus: 3 });
    expect(at(5, 'Enter', 0)).toMatchObject({ root: 5, focus: 5 });
    expect(at(3, 'Enter', 3)).toEqual({ root: 1, focus: 3, select: false });
    expect(at(5, ' ', 5)).toEqual({ root: 0, focus: 5, select: false });
  });
});
