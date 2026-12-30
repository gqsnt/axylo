/** Reads the drawn line geometry back from SVG, independently of the encoder that wrote it. */
import type { lineDriver } from "../../src/charts/line";

/** The part of an element these readers use, shared by browser elements and the fake DOM. */
export interface ReadableElement {
  readonly parentNode: ReadableElement | null;
  getAttribute(name: string): string | null;
  closest(selector: string): ReadableElement | null;
  querySelector(selector: string): ReadableElement | null;
  querySelectorAll(selector: string): readonly ReadableElement[];
}

export interface Stroke {
  readonly series: string | null;
  readonly polylines: number[][];
}

/** "M1 2L3 4L5 6M7 8L9 10" becomes [[1, 2, 3, 4, 5, 6], [7, 8, 9, 10]]. Null for any other command. */
export function parsePolylines(d: string | null): number[][] | null {
  if (!d || /[^ML0-9.,\s+\-e]/.test(d)) return null;
  const lines: number[][] = [];
  let current: number[] | undefined;
  for (const [, command, x, y] of d.matchAll(
    /([ML])\s*(-?[\d.]+(?:e[-+]?\d+)?)[\s,]+(-?[\d.]+(?:e[-+]?\d+)?)/g,
  )) {
    if (command === "M" || !current) lines.push((current = []));
    current.push(Number(x), Number(y));
  }
  return lines;
}

function translation(node: ReadableElement, svg: ReadableElement): [number, number] {
  let tx = 0;
  let ty = 0;
  for (let at: ReadableElement | null = node; at && at !== svg; at = at.parentNode) {
    const transform = at.getAttribute?.("transform") ?? "";
    for (const [, x, y] of transform.matchAll(
      /translate\(\s*([-+.\deE]+)(?:[\s,]+([-+.\deE]+))?\s*\)/g,
    )) {
      tx += Number(x);
      ty += Number(y ?? 0);
    }
  }
  return [tx, ty];
}

function clipRect(svg: ReadableElement, node: ReadableElement) {
  for (let at: ReadableElement | null = node; at && at !== svg; at = at.parentNode) {
    const id = /url\(["']?#([^"')]+)/.exec(at.getAttribute?.("clip-path") ?? "")?.[1];
    const rect = id ? svg.querySelector(`[id="${id}"] rect`) : null;
    if (!rect) continue;
    const [x, y, width, height] = ["x", "y", "width", "height"].map((k) => Number(rect.getAttribute(k)));
    return { x: x!, y: y!, width: width!, height: height! };
  }
  return null;
}

/** Every stroked series under `root` in plot coordinates, with its transforms applied, and the plot's clip. */
export function strokesOf(root: ReadableElement) {
  const svg = root.querySelector("svg")!;
  const strokes: Stroke[] = [];
  let plot: ReturnType<typeof clipRect> = null;
  for (const path of svg.querySelectorAll(".axylo-series path, path.axylo-line")) {
    const stroke = path.getAttribute("stroke");
    const fill = path.getAttribute("fill");
    const parsed = parsePolylines(path.getAttribute("d"));
    if (!parsed?.length || !stroke || stroke === "none" || (fill && fill !== "none")) continue;
    const [tx, ty] = translation(path, svg);
    const polylines = parsed.map((line) => line.map((v, i) => v + (i % 2 ? ty : tx)));
    const series = path.closest("[data-series]")?.getAttribute("data-series") ?? null;
    const known = series === null ? undefined : strokes.find((s) => s.series === series);
    if (known) known.polylines.push(...polylines);
    else strokes.push({ series, polylines });
    plot ??= clipRect(svg, path);
  }
  return { plot, strokes };
}

/** A user-land driver that delegates to `base` and records the newest x and x domain of each commit. */
export function trackCommits(base: typeof lineDriver) {
  let newestX = NaN;
  let xDomain: readonly [number, number] | null = null;
  const record = (state: Parameters<typeof base.measureAndRender>[0]) => {
    if (!state.plot) return;
    if (state.n > 0) newestX = state.x[state.n - 1]!;
    xDomain = [state.xDomain[0], state.xDomain[1]];
  };
  const driver: typeof base = {
    ...base,
    measureAndRender(state, ...rest) {
      const out = base.measureAndRender(state, ...rest);
      record(state);
      return out;
    },
    patchFast(state, ...rest) {
      const committed = base.patchFast!(state, ...rest);
      if (committed) record(state);
      return committed;
    },
    viewFast(state, ...rest) {
      const committed = base.viewFast!(state, ...rest);
      if (committed) record(state);
      return committed;
    },
  };
  return { driver, newestX: () => newestX, xDomain: () => xDomain };
}
