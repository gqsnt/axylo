// The same deterministic columns for every library: a random walk per series, from a fixed seed.
function random(seed) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}

/** `series` columns of `length` values over one x column. */
export function columns(length, series, seed = 1) {
  const next = random(seed);
  const x = Float64Array.from({ length }, (_, i) => i);
  const ys = Array.from({ length: series }, (_, s) => {
    let value = 50 + 25 * s;
    return Float64Array.from(x, () => (value += next() * 4 - 2));
  });
  return { x, ys, names: ys.map((_, s) => `Series ${s + 1}`) };
}

/** The window of `length` points starting at `start`. */
export const slice = ({ x, ys, names }, start, length) =>
  ({ x: x.subarray(start, start + length), ys: ys.map(y => y.subarray(start, start + length)), names });
