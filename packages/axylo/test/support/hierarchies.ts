/** Shared generators of the hierarchy tests. */
import fc from 'fast-check';
import { ratio, type HierarchyModel, type HierarchyNode } from '../../src/hierarchy/tree';

/** Share of the parent (0–1), or null for the root and for a node whose parent has nothing to share. */
export function shareOfParent(m: HierarchyModel, i: number): number | null {
  const p = m.parent[i]!;
  return p < 0 ? null : ratio(m, i, p);
}

/** Share of the whole tree (0–1), or null when the tree has nothing to share. */
export const shareOfRoot = (m: HierarchyModel, i: number): number | null => ratio(m, i, 0);

/** Random nested trees of integer leaves (some zero), up to `depth` levels. */
export function arbTree(depth: number): fc.Arbitrary<HierarchyNode> {
  const leaf = fc.record({ label: fc.string({ maxLength: 6 }), value: fc.integer({ min: 0, max: 1000 }) });
  const { tree } = fc.letrec<{ tree: HierarchyNode }>(tie => ({
    tree: fc.oneof(
      { depthSize: 'small', maxDepth: depth },
      leaf,
      fc.record({ label: fc.string({ maxLength: 6 }), children: fc.array(tie('tree'), { minLength: 1, maxLength: 6 }) }),
    ),
  }));
  return fc.record({ label: fc.constant('Root'), children: fc.array(tree, { minLength: 1, maxLength: 7 }) });
}
