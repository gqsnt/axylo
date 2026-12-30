/** Deterministic datasets for the scale tests: a seeded generator, so every run and engine sees the same bits. */

/** mulberry32: small, fast, and identical in every engine. */
export function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A ring through every node, then random chords: 2,000 nodes and 4,000 edges by default. */
export function graphDataset({ nodes = 2000, edges = 4000, seed = 47 } = {}) {
  const next = rng(seed);
  const source = new Int32Array(edges);
  const target = new Int32Array(edges);
  for (let i = 0; i < edges; i++) {
    if (i < nodes) {
      source[i] = i;
      target[i] = (i + 1) % nodes;
      continue;
    }
    const from = Math.floor(next() * nodes);
    source[i] = from;
    target[i] = (from + 1 + Math.floor(next() * (nodes - 1))) % nodes;
  }
  return { nodes, source, target };
}

/** Independent uniform dimensions, each a column of its own. */
export function parallelDataset({ rows = 10000, dimensions = 8, seed = 53 } = {}) {
  const next = rng(seed);
  const dims = Array.from({ length: dimensions }, () =>
    Float64Array.from({ length: rows }, () => Math.round(next() * 10000) / 100),
  );
  return { names: dims.map((_, i) => `D${i}`), dims };
}

/** Uniform points on an increasing integer x, with one far outlier above the cloud. */
export function scatterDataset({ points, seed = 3 }: { points: number; seed?: number }) {
  const next = rng(seed);
  const x = new Float64Array(points);
  const y = new Float64Array(points);
  let at = 0;
  let lo = Infinity;
  let hi = -Infinity;
  for (let i = 0; i < points; i++) {
    at += 1 + Math.floor(next() * 9);
    x[i] = at;
    y[i] = Math.round(next() * 100000) / 100;
    lo = Math.min(lo, y[i]!);
    hi = Math.max(hi, y[i]!);
  }
  y[Math.floor(points * 0.37)] = Math.round((hi + (hi - lo) + 1) * 100) / 100;
  return { x, ys: [y] };
}
