// Round 17 DX/SRE: values at the ends of the double range. A sensor that reports in SI base units (1e-320 is
// far below any of them, but a span of 1e-310 is not exotic for a difference of nearly equal readings) or a
// feed that uses +/-Number.MAX_VALUE as its "no limit" sentinel is ordinary finite data. Spec 3.5: what cannot
// be drawn is reported; what can be drawn is drawn. Finite data must never end as NaN or Infinity geometry.
import { describe, expect, it } from "vitest";
import type { Diagnostic } from "axylo/shell";
import { funnelDriver, lineDriver } from "axylo";
import { renderToString } from "../src/index.js";

const WIDTH = 640;
const HEIGHT = 360;
const MAX = Number.MAX_VALUE;

function linePoints(values: readonly number[]): { x: number; y: number }[] {
  const heard: Diagnostic[] = [];
  const { svg } = renderToString(
    lineDriver,
    {
      label: "Extreme",
      data: { x: values.map((_, i) => i + 1), series: [{ name: "A", values }] },
    },
    { width: WIDTH, height: HEIGHT, sink: { report: (d) => heard.push(d) } },
  );
  expect(heard).toEqual([]);
  expect(svg).not.toMatch(/NaN|Infinity/);
  const d = /<path class="axylo-line"[^>]* d="([^"]*)"/.exec(svg)?.[1];
  expect(d).toBeDefined();
  return d!
    .slice(1)
    .split("L")
    .map((pair) => {
      const [x, y] = pair.split(",").map(Number);
      return { x: x!, y: y! };
    });
}

const LINE_CASES: readonly (readonly [string, readonly number[]])[] = [
  ["subnormal values (multiples of 5e-324)", [10, 22, 18, 30].map((v) => v * Number.MIN_VALUE)],
  ["a span of 2e-319", [10, 22, 18, 30].map((v) => v * 1e-320)],
  ["a span of 2e-307, whose reciprocal factor overflows", [1e-307, 2.2e-307, 1.8e-307, 3e-307]],
  ["a span of 1.6e308 that overflows only after widening", [-8e307, 8e307, 0, 4e307]],
  ["the exact finite maximum extrema", [-MAX, 0, MAX]],
  ["near the finite maximum", [MAX * 0.99, MAX]],
  ["near the negative finite maximum", [-MAX, -MAX * 0.99]],
  ["constant finite maximum", [MAX, MAX]],
  ["constant negative finite maximum", [-MAX, -MAX]],
];

describe("@axylo/ssr: finite values at the ends of the double range", () => {
  for (const [name, values] of LINE_CASES)
    it(`line: ${name} draw inside the plot, in data order`, () => {
      const points = linePoints(values);
      expect(points).toHaveLength(values.length);
      for (const { x, y } of points) {
        expect(Number.isFinite(x)).toBe(true);
        expect(Number.isFinite(y)).toBe(true);
        expect(x).toBeGreaterThanOrEqual(0);
        expect(x).toBeLessThanOrEqual(WIDTH);
        expect(y).toBeGreaterThanOrEqual(0);
        expect(y).toBeLessThanOrEqual(HEIGHT);
      }
      // SVG y grows downward: a larger value sits strictly higher on the page.
      for (let i = 0; i < values.length; i++)
        for (let j = 0; j < values.length; j++)
          if (values[i]! > values[j]!) expect(points[i]!.y).toBeLessThan(points[j]!.y);
    });

  it("line: opposite finite X and Y extrema draw in the plot", () => {
    const values = [-MAX, -MAX / 2, 0, MAX / 2, MAX];
    const options = { label: "Extreme", data: { x: values, series: [{ name: "A", values }] } };
    const heard: Diagnostic[] = [];
    const { svg } = renderToString(lineDriver, options, { width: WIDTH, height: HEIGHT, sink: { report: d => heard.push(d) } });
    expect(heard).toEqual([]);
    const path = /<path class="axylo-line"[^>]* d="([^"]*)"/.exec(svg)![1]!;
    expect(path).not.toMatch(/NaN|Infinity/);
    const points = path.slice(1).split("L").map(pair => pair.split(",").map(Number));
    expect(points).toHaveLength(5);
    for (let i = 0; i < points.length; i++) {
      expect(points[i]![0]).toBeGreaterThanOrEqual(0);
      expect(points[i]![0]).toBeLessThanOrEqual(WIDTH);
      expect(points[i]![1]).toBeGreaterThanOrEqual(0);
      expect(points[i]![1]).toBeLessThanOrEqual(HEIGHT);
      if (i) {
        expect(points[i]![0]).toBeGreaterThan(points[i - 1]![0]!);
        expect(points[i]![1]).toBeLessThan(points[i - 1]![1]!);
      }
      // Independently known equal quarter fractions across both full domains.
      const [x0, y0] = points[0]!, [x1, y1] = points[4]!;
      expect((points[i]![0]! - x0!) / (x1! - x0!)).toBeCloseTo(i / 4, 3);
      expect((y0! - points[i]![1]!) / (y0! - y1!)).toBeCloseTo(i / 4, 3);
    }
  });

  it("line: singleton X at the finite maximum draws valid geometry", () => {
    const options = { data: { x: [MAX], series: [{ name: "A", values: [1] }] } };
    const heard: Diagnostic[] = [];
    const { svg } = renderToString(lineDriver, options, { width: WIDTH, height: HEIGHT, sink: { report: d => heard.push(d) } });
    expect(heard).toEqual([]);
    const path = /<path class="axylo-line"[^>]* d="([^"]*)"/.exec(svg)![1]!;
    expect(path).not.toMatch(/NaN|Infinity/);
  });

  it("line: an ordinary range still draws the same path (the exact branch is only for unusable factors)", () => {
    // Domain 10..30 over the default 640 x 360 box: the lowest value is on the baseline, the highest at the top,
    // and 22 and 18 sit at 60% and 40% of the way between them.
    const [a, b, c, d] = linePoints([10, 22, 18, 30]);
    const height = a!.y - d!.y;
    expect(height).toBeGreaterThan(0);
    expect(a!.y - b!.y).toBeCloseTo(height * 0.6, 0);
    expect(a!.y - c!.y).toBeCloseTo(height * 0.4, 0);
  });

  const stages = (scale: number) => ({
    label: "Signup",
    stages: [
      { name: "Visit", value: 1000 * scale },
      { name: "Signup", value: 420 * scale },
      { name: "Activate", value: 180 * scale },
    ],
  });
  const polygons = (options: unknown): number[][] => {
    const { svg } = renderToString(funnelDriver, options as never, {
      width: WIDTH,
      height: HEIGHT,
    });
    return [...svg.matchAll(/<polygon points="([^"]*)"/g)].map((m) =>
      m[1]!.split(/[ ,]+/).map(Number),
    );
  };


  it("funnel: values near Number.MAX_VALUE keep stage widths in proportion to the values", () => {
    // 600 px of plot times 1e307 is past Number.MAX_VALUE; the values themselves are not.
    for (const scale of [1, 1e304, MAX / 1000]) {
      const shapes = polygons(stages(scale));
      expect(shapes).toHaveLength(3);
      for (const shape of shapes)
        for (const v of shape) {
          expect(Number.isFinite(v)).toBe(true);
          expect(v).toBeGreaterThanOrEqual(0);
          expect(v).toBeLessThanOrEqual(WIDTH);
        }
      // Points run along the top edge first: its width is the stage's own value against the largest.
      const top = shapes.map((shape) => Math.abs(shape[2]! - shape[0]!));
      expect(top[0]).toBeGreaterThan(0);
      expect(top[1]! / top[0]!).toBeCloseTo(0.42, 2);
      expect(top[2]! / top[0]!).toBeCloseTo(0.18, 2);
    }
  });
});

describe("extreme cartesian lookup", () => {
  it("finds positions and readings across an overflowing span", async () => {
    const { createAlignedLookup } = await import("../../axylo/src/charts/cartesian-core.js");
    const x = [-MAX, -MAX / 2, 0, MAX / 2, MAX];
    const hit = createAlignedLookup(x, [x], null, 5, [-MAX, MAX], [-MAX, MAX], { left: 10, top: 20, width: 100, height: 100 }).hit;
    for (const [index, px, py] of [[0, 10, 120], [1, 35, 95], [2, 60, 70], [3, 85, 45], [4, 110, 20]] as const) {
      expect(hit(px, py)).toEqual({ index, distance: 0 });
    }
  });
});
