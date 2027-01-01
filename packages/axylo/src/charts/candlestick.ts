import type {
  AnyFeature,
  CapabilitiesOf,
  Diagnostic,
  DiagnosticSink,
  FeatureIdCheck,
  LookupIndex,
  MountOptions,
  ShellChart,
  ShellHost,
} from "../shell/contracts.js";
import { FRAME_LAYERS, frameLayer, X_AXIS_LAYER } from "../shell/layers.js";
import { setAttr, svgNode, type NumberText, type TableDriver } from "../shell/runtime.js";
import { mountCssChart as mount } from "./basic-core.js";
import { navigateIndex, noHit, pageOf, report, wrapPrepared } from "./basic-core.js";
import {
  axes,
  inPlot,
  inRange,
  numberText,
  plotFor,
  plotGeometry,
  pointFocusCoords,
  resolveOrderedX,
  round,
  sortFiniteX,
  xReadout,
  validDomains,
  type CartesianOptions,
} from "./basic-cartesian.js";
import { domainOf, lowerBound, project, type Domain, type Plot } from "./cartesian-core.js";
import { beginMarks } from "./extension-core.js";
import { BG_INK } from "./polar-core.js";

/** Options of `candlestick()`. */
export interface CandlestickOptions extends CartesianOptions {
  /** Columns are borrowed, never copied. */
  readonly x: ArrayLike<number>;
  /** First price of each period. */
  readonly open: ArrayLike<number>;
  /** Highest price of each period. */
  readonly high: ArrayLike<number>;
  /** Lowest price of each period. */
  readonly low: ArrayLike<number>;
  /** Last price of each period. */
  readonly close: ArrayLike<number>;
  /** Drawn as bars in a pane under the prices. */
  readonly volume?: ArrayLike<number>;
  /** Paint when the close is at or above the open. Defaults to `#2a9d58`. */
  readonly upColor?: string;
  /** Paint when the close is below the open. Defaults to `#d1495b`. */
  readonly downColor?: string;
}
export interface CandlestickPoint {
  readonly index: number;
  readonly x: number;
  readonly open: number;
  readonly high: number;
  readonly low: number;
  readonly close: number;
  readonly volume: number | null;
}
interface CandlestickState {
  readonly options: CandlestickOptions;
  readonly formatX: NumberText;
  readonly sink: DiagnosticSink;
  /** Source rows in x order (null when already sorted). */
  readonly order: Uint32Array | null;
  /** One bit per source row. Invalid volume does not hide a candle. */
  readonly omitted: Uint8Array | null;
  readonly finiteX: number;
  readonly shown: number;
  readonly xDomain: Domain;
  readonly range: Domain;
  readonly yDomain: Domain;
  readonly maxVolume: number;
  /** Only a new layout stales the lookup; both panes use this full plot. */
  plot: (Plot & { lookup?: LookupIndex }) | null;
  pricePlot: Plot | null;
  first: number;
  end: number;
}

const rowOf = (s: CandlestickState, rank: number): number => s.order?.[rank] ?? rank;
const omittedAt = (mask: Uint8Array | null, i: number): number =>
  (mask?.[i >>> 3] ?? 0) & (1 << (i & 7));

function projector(domain: Domain, start: number, size: number) {
  const [lo, hi] = domain;
  const scale = size / (hi - lo);
  // Keep the normalized projection for overflowing spans and subnormal domains.
  return scale && Number.isFinite(scale)
    ? (value: number) => start + (value - lo) * scale
    : (value: number) => project(value, domain, start, size);
}

const directions = ["up", "hollow", "down"];

function paintBodies(
  marks: ReturnType<typeof beginMarks>,
  kind: "candle" | "volume",
  paths: readonly string[],
  colors: readonly string[],
): void {
  const opacity = kind === "volume" ? 0.5 : null;
  // Paths are up, the rising hollows (candles only) and down. The hollows sit between the
  // bodies, which they never overlap: a falling body that disappears is then the last path
  // and is removed rather than recycled.
  paths.forEach((d, i) => {
    if (d)
      marks.write("path", {
        class: `axylo-${kind}-${directions[i]}`,
        d,
        fill: colors[i]!,
        "fill-opacity": opacity,
      });
  });
  marks.finish();
}

function pointOf(s: CandlestickState, rank: number): CandlestickPoint {
  const i = rowOf(s, rank),
    o = s.options;
  return {
    index: i,
    x: o.x[i]!,
    open: o.open[i]!,
    high: o.high[i]!,
    low: o.low[i]!,
    close: o.close[i]!,
    volume: o.volume?.[i] ?? null,
  };
}

/** The candlestick chart type, for `mount()`, the framework packages and server rendering. */
export const candlestickDriver: TableDriver<
  CandlestickOptions,
  CandlestickState,
  CandlestickPoint
> = {
  cssTheme: true,
  adoptSvg: true,
  preservesOverlay: true,
  kind: "candlestick",
  defaultLookupMode: "x",
  prepare(options, sink) {
    if (!validDomains(options, sink)) return { ok: false };
    const { x, open, high, low, close, volume } = options,
      n = x.length,
      fin = Number.isFinite;
    if (
      open.length !== n ||
      high.length !== n ||
      low.length !== n ||
      close.length !== n ||
      (volume && volume.length !== n)
    ) {
      report(
        sink,
        { code: "AX100", severity: "error", field: "open" },
        __DEV__
          ? "The x, open, high, low, close and volume columns must have the same length."
          : "",
      );
      return { ok: false };
    }
    let omitted: Uint8Array | null = null;
    let xmin = Infinity,
      xmax = -Infinity,
      ymin = Infinity,
      ymax = -Infinity,
      maxVolume = 0,
      sorted = true,
      previousX = -Infinity,
      finiteX = 0,
      bad = 0,
      firstBad = -1,
      ohlc = 0,
      firstOhlc = -1,
      neg = 0,
      firstNeg = -1,
      badVol = 0,
      firstBadVol = -1;
    for (let i = 0; i < n; i++) {
      const t = x[i]!,
        o = open[i]!,
        h = high[i]!,
        l = low[i]!,
        c = close[i]!;
      const hasX = fin(t);
      if (hasX) {
        finiteX++;
        if (t < previousX) sorted = false;
        previousX = t;
      } else previousX = Infinity;
      // Checked one by one: a sum of finite values can overflow, and Infinity - Infinity hides which column failed.
      const finite = hasX && fin(o) && fin(h) && fin(l) && fin(c);
      if (!finite || l > Math.min(o, c) || h < Math.max(o, c)) {
        const byte = i >>> 3;
        omitted ??= new Uint8Array(Math.ceil(n / 8));
        omitted[byte] = omitted[byte]! | (1 << (i & 7));
        if (finite) {
          if (!ohlc++) firstOhlc = i;
        } else if (!bad++) firstBad = i;
        continue;
      }
      if (t < xmin) xmin = t;
      if (t > xmax) xmax = t;
      if (l < ymin) ymin = l;
      if (h > ymax) ymax = h;
      if (volume) {
        const v = volume[i]!;
        if (!fin(v)) {
          if (!badVol++) firstBadVol = i;
        } else if (v < 0) {
          if (!neg++) firstNeg = i;
        } else if (v > maxVolume) maxVolume = v;
      }
    }
    const warn = (
      code: Diagnostic["code"],
      field: string,
      index: number,
      count: number,
      msg: string,
    ): void => {
      if (count) report(sink, { code, severity: "warning", field, index, count }, msg);
    };
    warn(
      "AX103",
      "x",
      firstBad,
      bad,
      __DEV__ ? "Candles with a non-finite value are omitted." : "",
    );
    warn(
      "AX180",
      "high",
      firstOhlc,
      ohlc,
      __DEV__
        ? `${ohlc} candles have a high below the larger of open and close, or a low above the smaller; they are left out and stay in the table.`
        : "",
    );
    warn("AX181", "volume", firstNeg, neg, __DEV__ ? "Negative volume bars are left out." : "");
    warn(
      "AX103",
      "volume",
      firstBadVol,
      badVol,
      __DEV__ ? "Non-finite volume bars are left out." : "",
    );
    if (options.strict && (bad || ohlc || neg || badVol)) return { ok: false };
    const order = sorted ? null : sortFiniteX(x);
    let extent = domainOf(xmin, xmax, false);
    if (!options.xDomain && xmin < xmax) {
      const at = (rank: number) => x[order?.[rank] ?? rank]!;
      const left = xmin - (at(lowerBound(finiteX, xmin, at, true)) - xmin) / 2;
      const right = xmax + (xmax - at(lowerBound(finiteX, xmax, at) - 1)) / 2;
      extent = [fin(left) ? left : xmin, fin(right) ? right : xmax];
    }
    return wrapPrepared({
      options,
      formatX: xReadout(options, sink),
      sink,
      order,
      omitted,
      finiteX,
      shown: n - bad - ohlc,
      maxVolume,
      plot: null,
      pricePlot: null,
      first: 0,
      end: 0,
      range: options.xDomain ?? (xmin <= xmax ? [xmin, xmax] as const : extent),
      xDomain: options.xDomain ?? extent,
      yDomain: options.yDomain ?? domainOf(ymin, ymax),
    });
  },
  measureAndRender(s, env, svg, dirty) {
    if (!(dirty & 3) && s.plot) return;
    const full = plotFor(svg, env, s.sink);
    if (!full) {
      s.plot = s.pricePlot = null;
      return;
    }
    const { options: o, omitted, order, finiteX } = s,
      { x, open, close, high, low, volume: vol } = o,
      fin = Number.isFinite,
      // The volume pane takes the bottom fifth of the plot, below the price pane.
      pane = vol ? Math.round(full.height * 0.2) : 0,
      price: Plot = (s.pricePlot = {
        ...full,
        height: full.height - pane - (pane ? 4 : 0),
      }),
      group = axes(
        svg,
        env,
        price,
        o,
        s.sink,
        s.xDomain,
        s.yDomain,
        undefined,
        undefined,
        undefined,
        undefined,
        true,
      ),
      xg = frameLayer(svg, X_AXIS_LAYER);
    if (o.xAxis?.label) full.height -= 18;
    const plotLeft = (full.left = price.left),
      plotWidth = (full.width = price.width);
    if (xg) setAttr(xg, "transform", pane ? `translate(0,${full.height - price.height})` : null);
    const row = order ? (rank: number) => order[rank]! : (rank: number) => rank,
      at = (rank: number): number => x[row(rank)]!,
      [x0, x1] = s.xDomain,
      // Auto domains cover the drawn rows. Omitted rows can still fall outside that domain.
      windowed = o.xDomain || omitted,
      // Candles in view, not in the data, so a zoomed window of a long series keeps its bodies.
      n = Math.max(
        1,
        windowed ? lowerBound(finiteX, x1, at, true) - lowerBound(finiteX, x0, at) : finiteX,
      ),
      dense = n > plotWidth,
      body = Math.max(1, (plotWidth / n) * 0.7),
      half = body / 2,
      right = plotLeft + plotWidth,
      base = full.top + full.height,
      // Keep the original operation order at clipping boundaries.
      projectX = windowed
        ? (value: number) => project(value, s.xDomain, plotLeft, plotWidth)
        : projector(s.xDomain, plotLeft, plotWidth),
      px = (rank: number): number => projectX(at(rank)),
      py = projector(s.yDomain, price.top + price.height, -price.height),
      volumeAt = (i: number): number => {
        const v = vol![i]!;
        return fin(v) && v >= 0 ? v : -1;
      };
    // Sparse glyphs can cross an edge even with their centre outside. Dense bars are already
    // confined to plot columns, so their envelopes only take samples whose centres are in view.
    const position = dense ? at : px;
    const first = (s.first = windowed
      ? lowerBound(finiteX, dense ? x0 : plotLeft - half, position, !dense)
      : 0);
    const end = (s.end = windowed
      ? lowerBound(finiteX, dense ? x1 : right + half, position, dense, first)
      : finiteX);
    s.plot = full;
    // Rising and falling differ in fill as well as hue (the hollow-candle convention), so the
    // direction survives colour-vision deficiency, greyscale print and forced colours: the two
    // default inks are only 1.26:1 apart in luminance. Bodies keep their full outline; a
    // background-coloured inset (bodies[1]) leaves a 1px rim in the rising ink and hides the wick.
    const bodies = ["", "", ""],
      bars = pane ? ["", "", ""] : null;
    let wicks = "",
      saturated = 0,
      maxVol = 0;
    const drawVolume = (direction: number, left: number, w: number, value: number): void => {
      const height = value === Infinity ? pane : maxVol ? (value / maxVol) * pane : 0;
      bars![direction] += `M${round(left)},${round(base - height)}h${w}V${base}h${-w}Z`;
    };
    const draw = (
      cx: number,
      left: number,
      oo: number,
      cc: number,
      hi: number,
      lo: number,
      w = 1,
    ): number => {
      // 0 rising, 2 falling: the index of its body path.
      const direction = cc >= oo ? 0 : 2,
        top = py(direction ? oo : cc),
        height = Math.max(1, py(direction ? cc : oo) - top);
      wicks += `M${round(cx)},${round(py(hi))}V${round(py(lo))}`;
      bodies[direction] += `M${round(left)},${round(top)}h${w}v${round(height)}h${-w}Z`;
      if (!direction && w >= 4 && height >= 3)
        bodies[1] += `M${round(left + 1)},${round(top + 1)}h${round(w - 2)}v${round(height - 2)}h${round(2 - w)}Z`;
      return direction;
    };
    if (!dense) {
      if (pane)
        for (let rank = first; rank < end; rank++) {
          const i = row(rank);
          if (!omitted || !omittedAt(omitted, i)) maxVol = Math.max(maxVol, volumeAt(i));
        }
      let previous = first ? px(first - 1) : -Infinity;
      let current = first < end ? px(first) : Infinity;
      for (let rank = first; rank < end; rank++) {
        const i = row(rank);
        const cx = current;
        current = rank + 1 < finiteX ? px(rank + 1) : Infinity;
        const pitch = Math.min(cx - previous, current - cx);
        previous = cx;
        if (omitted && omittedAt(omitted, i)) continue;
        const w = Math.max(0.01, round(Math.min(body, pitch * 0.7))),
          left = cx - w / 2,
          direction = draw(cx, left, open[i]!, close[i]!, high[i]!, low[i]!, w);
        if (maxVol) {
          const v = volumeAt(i);
          if (v < 0) continue;
          // The volume layer sits outside the price clip.
          const vl = Math.max(plotLeft, left);
          const span = round(Math.min(right, left + w) - vl);
          if (span > 0) drawVolume(direction, vl, span, v);
        }
      }
    } else if (first < end) {
      // The sorted run is a finished price candle as soon as its column changes. Only
      // volume needs to wait until the largest visible column sum is known.
      const w = Math.ceil(plotWidth);
      const volume = pane ? new Float64Array(2 * Math.min(w, end - first)) : null;
      const span = x1 - x0;
      // Multiplying by a reciprocal can shift a sample across an exact column boundary.
      const offset = fin(span)
        ? (rank: number) => ((at(rank) - x0) / span) * plotWidth
        : (rank: number) => project(at(rank), s.xDomain, 0, plotWidth);
      const columnAt = (rank: number): number =>
        Math.min(w - 1, Math.max(0, Math.floor(offset(rank))));
      let used = 0;
      let nextColumn = columnAt(first);
      for (let rank = first; rank < end;) {
        const column = nextColumn;
        let stop = rank + 1;
        // Sorted x puts every intervening rank in this column when the block's last rank is here.
        while (stop + 16 <= end && columnAt(stop + 15) === column) stop += 16;
        while (stop < end && (nextColumn = columnAt(stop)) === column) stop++;
        let firstRow = -1,
          lastRow = -1,
          peak = -Infinity,
          trough = Infinity,
          sum = -1;
        for (; rank < stop; rank++) {
          const i = row(rank);
          if (omitted && omittedAt(omitted, i)) continue;
          if (firstRow < 0) firstRow = i;
          lastRow = i;
          peak = Math.max(peak, high[i]!);
          trough = Math.min(trough, low[i]!);
          if (volume) {
            const v = volumeAt(i);
            if (v >= 0) sum = Math.max(0, sum) + v;
          }
        }
        if (firstRow < 0) continue;
        const left = plotLeft + column;
        const direction = draw(left + 0.5, left, open[firstRow]!, close[lastRow]!, peak, trough);
        if (volume && sum >= 0) {
          if (sum !== Infinity) maxVol = Math.max(maxVol, sum);
          else saturated++;
          // A signed one-based column keeps the direction even at column zero.
          volume[used++] = direction ? -(column + 1) : column + 1;
          volume[used++] = sum;
        }
      }
      for (let j = 0; j < used; j += 2) {
        const key = volume![j]!;
        drawVolume(
          key < 0 ? 2 : 0,
          plotLeft + (Math.abs(key) - 1),
          1,
          volume![j + 1]!,
        );
      }
    }
    if (saturated)
      report(
        s.sink,
        { code: "AX181", severity: "warning", field: "volume", count: saturated },
        __DEV__
          ? `${saturated} volume columns sum past the largest number and are drawn at the top of the volume scale.`
          : "",
      );
    const colors = [
      o.upColor ?? "#2a9d58",
      // The chart's own surface: empty on a dark page, Canvas in forced colours.
      BG_INK,
      o.downColor ?? "#d1495b",
    ];
    setAttr(group, "data-series", 0);
    const marks = beginMarks(group);
    if (wicks)
      marks.write("path", { class: "axylo-wick", d: wicks, stroke: "currentColor", fill: "none" });
    paintBodies(marks, "candle", bodies, colors);
    let volume: Element | undefined;
    let overlay: Element | null = null;
    // The volume and overlay layers follow the shared frame.
    for (let i = FRAME_LAYERS, child; (child = svg.children[i]); i++) {
      const cls = child.getAttribute("class");
      if (cls === "axylo-volume") volume = child;
      else if (cls === "axylo-overlay") overlay = child;
    }
    if (bars) {
      volume ??= svg.insertBefore(
        svgNode(svg.ownerDocument, "g", { class: "axylo-volume", "data-series": 0 }),
        overlay,
      );
      paintBodies(beginMarks(volume), "volume", bars, colors);
    } else volume?.remove();
  },
  summary(s) {
    const { shown } = s;
    const n = s.options.x.length;
    return `${s.options.label ?? "Candlestick chart"}: ${n} candles${shown < n ? `, ${shown} drawn` : ""}, x from ${numberText(s.range[0])} to ${numberText(s.range[1])}, prices from ${numberText(s.yDomain[0])} to ${numberText(s.yDomain[1])}${s.options.volume ? `, volume up to ${numberText(s.maxVolume)}` : ""}.`;
  },
  readPoint(s, index) {
    if (!inRange(index, s.options.x.length)) return null;
    const p = pointOf(s, index);
    return {
      index,
      point: p,
      text: `${s.formatX(p.x)}: open ${numberText(p.open)}, high ${numberText(p.high)}, low ${numberText(p.low)}, close ${numberText(p.close)}${p.volume === null ? "" : `, volume ${numberText(p.volume)}`}`,
    };
  },
  navigate: (s, index, key) => navigateIndex(s.options.x.length, index, key),
  table: (s, page, size, raw: NumberText = numberText) =>
    pageOf(["X", "Open", "High", "Low", "Close", "Volume"], s.options.x.length, page, size, (i) => {
      const p = pointOf(s, i);
      return [
        raw(p.x),
        raw(p.open),
        raw(p.high),
        raw(p.low),
        raw(p.close),
        p.volume === null ? "" : raw(p.volume),
      ];
    }),
  createLookup(s) {
    const plot = s.plot;
    if (!plot) return { hit: noHit };
    if (plot.lookup) return plot.lookup;
    const x = s.options.x,
      [x0, x1] = s.xDomain;
    const { first, end, omitted } = s;
    const gaps = omitted && new Uint32Array(Math.min(s.finiteX - s.shown, end - first));
    let gapCount = 0;
    // A gap stores the rank minus the number of earlier gaps. An upper bound then
    // restores all omissions before a drawable rank, including consecutive ones.
    if (gaps?.length) {
      for (let rank = first; rank < end; rank++) {
        if (omittedAt(omitted, rowOf(s, rank))) {
          gaps[gapCount] = rank - gapCount;
          gapCount++;
        }
      }
    }
    const stop = end - gapCount;
    const gapAt = (j: number) => gaps![j]!;
    const rankAt = (k: number) => k + lowerBound(gapCount, k, gapAt, true);
    const at = (k: number) => x[rowOf(s, rankAt(k))]!;
    return (plot.lookup = {
      hit(px, py) {
        if (stop === first || !inPlot(plot, px, py)) return null;
        const target = x0 + ((px - plot.left) / plot.width) * (x1 - x0);
        let lo = lowerBound(stop - 1, target, at, false, first);
        if (lo > first && Math.abs(at(lo - 1) - target) <= Math.abs(at(lo) - target)) lo--;
        return {
          index: rankAt(lo),
          distance: Math.abs(project(at(lo), s.xDomain, plot.left, plot.width) - px),
        };
      },
    });
  },
  geometry: (s) => plotGeometry(s.pricePlot, s.xDomain, s.yDomain),
  focusCoords(s, index) {
    if (!inRange(index, s.options.x.length)) return null;
    const i = rowOf(s, index);
    return !omittedAt(s.omitted, i)
      ? pointFocusCoords(s.pricePlot, s.options.x[i]!, s.options.close[i]!, s.xDomain, s.yDomain)
      : null;
  },
  keyOf(s, index) {
    if (!inRange(index, s.options.x.length)) return null;
    const xv = s.options.x[rowOf(s, index)]!;
    return Number.isFinite(xv) ? xv : null;
  },
  resolveKey: (s, key) => resolveOrderedX(s.options.x, s.order, s.finiteX, key),
};

export type CandlestickHost = ShellHost<CandlestickOptions, CandlestickPoint>;
type CandlestickFeature = AnyFeature<CandlestickHost>;

/** Mounts a candlestick chart into `element`, with only the features you pass. */
export function candlestick<const Features extends readonly CandlestickFeature[]>(
  element: HTMLElement,
  options: CandlestickOptions,
  extra: Omit<MountOptions<CandlestickOptions, Features & FeatureIdCheck<Features>>, "options"> & {
    readonly features: Features & FeatureIdCheck<Features>;
  },
): ShellChart<CandlestickOptions, CandlestickPoint, CapabilitiesOf<Features>>;
/** Mounts a candlestick chart into `element`, with only the features you pass. */
export function candlestick<
  const Features extends readonly CandlestickFeature[] | undefined = undefined,
>(
  element: HTMLElement,
  options: CandlestickOptions,
  extra?: Omit<
    MountOptions<CandlestickOptions, Features & FeatureIdCheck<NonNullable<Features>>>,
    "options"
  >,
): ShellChart<CandlestickOptions, CandlestickPoint>;
export function candlestick(
  element: HTMLElement,
  options: CandlestickOptions,
  extra?: Omit<
    MountOptions<CandlestickOptions, readonly CandlestickFeature[] | undefined>,
    "options"
  >,
): ShellChart<CandlestickOptions, CandlestickPoint> {
  return mount(element, candlestickDriver, { ...extra, options });
}
