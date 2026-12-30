export function violinFixture() {
  let state = 12345;
  const random = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
  const g: string[] = [],
    v = new Float64Array(50_000);
  for (let i = 0; i < v.length; i++) {
    const group = i % 10;
    g.push("group" + group);
    v[i] = group + random() + random() + random() - 1.5;
  }
  return { columns: { g, v } };
}

/** Alternate execution order so a consistently warmer CPU or a GC phase does not favour either implementation. */
export function pairedTimings(
  before: () => unknown,
  after: () => unknown,
  warmup = 7,
  repeats = 11,
) {
  const measure = (f: () => unknown) => {
    const start = performance.now();
    f();
    return performance.now() - start;
  };
  const original: number[] = [],
    candidate: number[] = [];
  for (let i = 0; i < warmup + repeats; i++) {
    const pair =
      i % 2 ? [measure(after), measure(before)].reverse() : [measure(before), measure(after)];
    if (i >= warmup) {
      original.push(pair[0]!);
      candidate.push(pair[1]!);
    }
  }
  const median = (values: number[]) =>
    [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)]!;
  return { original, candidate, before: median(original), after: median(candidate) };
}
