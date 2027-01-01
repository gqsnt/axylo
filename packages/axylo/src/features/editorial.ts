// axylo/features/editorial: editorial defaults for the batteries root only; lean leaves never import this.
import { lowerBound, project, xAt } from "../charts/cartesian-core.js";
import type { LineHost, LineState } from "../charts/line.js";
import { labelRows } from "../charts/labels.js";
import { createTimeAxis } from "./time.js";
import { dateFormatter } from "../format/date.js";
import { emphasizeSeries, htmlEl, listen } from "./pointer-frame.js";
import { foregrounds, mountOf, setAttr, svgNode, updateSvg } from "../shell/runtime.js";
import { trimChildren } from "../shell/dom.js";
import { frameLayer, SERIES_LAYER } from "../shell/layers.js";
import { resizeCurves } from "../defaults/curves.js";
import { AXYLO_EDITORIAL_CHART_CSS } from "../theme/feel-css.js";

/**
 * Compact number text that stays exact: the unit absorbs magnitude, the mantissa keeps every significant digit, so nice ticks read "1.25M" while a readout of 1234567.89 is "1.23456789M", never a rounded lie.
 */
export function compactNumber(v: number, unit = ""): string {
  if (!Number.isFinite(v)) return "No data";
  const sign = v < 0 ? "-" : "";
  // Shift the decimal point in the shortest round-trip spelling. Repeated division
  // can lose cents or introduce a spurious trailing digit at financial magnitudes.
  const a = Math.abs(v);
  const [whole, fraction = ""] = String(a).split(".");
  const shift = a >= 1e3 && a < 1e21 ? Math.min(4, Math.floor((whole!.length - 1) / 3)) : 0;
  const cut = whole!.length - 3 * shift;
  const text = shift
    ? whole!.slice(0, cut) + ("." + whole!.slice(cut) + fraction).replace(/\.?0+$/, "") + "KMBT"[shift - 1]
    : String(a);
  if (!unit) return sign + text;
  return /^[$€£¥]$/.test(unit)
    ? sign + unit + text
    : sign + text + (unit === "%" ? unit : " " + unit);
}

export interface CalendarAxis {
  readonly ticks: (min: number, max: number, count: number) => number[];
  readonly format: (v: number) => string;
  readonly read: (v: number) => string;
}

/**
 * Explicit time semantics: ticks and readout share one zone. Ticks carry context only where it changes (first tick,
 * month/year boundary) and are handed to the very next render; any other call is a reading and gets the full date.
 */
export function calendarAxis(timeZone = "UTC", locale?: string): CalendarAxis {
  const axis = createTimeAxis({ locale, timeZone });
  const date = (fields: Intl.DateTimeFormatOptions) => dateFormatter(locale, timeZone, fields);
  const year = date({ year: "numeric" }), month = date({ month: "short" });
  const day = date({ day: "numeric" }), monthDay = date({ month: "short", day: "numeric" });
  const clock = dateFormatter("en-GB", timeZone, { timeStyle: "medium", hourCycle: "h23" });
  let pending: Map<number, string> | undefined;
  let intraday = false, multiDay = false;
  const result: CalendarAxis = {
    ticks(min, max, count) {
      const days = (max - min) / 864e5;
      if (days >= 1 && clock(min) === "00:00:00" && clock(max) === "00:00:00")
        count = Math.min(count, Math.round(days));
      const ticks = [...axis.ticks(min, max, count)];
      const step = days / count;
      intraday = step <= 0.5;
      multiDay = days >= 1;
      const map = new Map<number, string>();
      let previous = "";
      for (const t of ticks) {
        const monthly = step > 7;
        const context = monthly ? year(t) : month(t);
        const label = intraday ? axis.format(t)
          : context === previous ? (monthly ? month : day)(t)
          : monthly ? axis.format(t) : monthDay(t);
        map.set(t, label);
        previous = context;
      }
      pending = map;
      queueMicrotask(() => {
        if (pending === map) pending = undefined;
      });
      return ticks;
    },
    format(v) {
      return pending?.get(v) ?? result.read(v);
    },
    read(v) {
      if (!Number.isFinite(v)) return "No data";
      if (intraday) return multiDay ? axis.format(v) : date({ dateStyle: "medium" })(v) + ", " + axis.format(v);
      if (clock(v) === "00:00:00" && !(v % 1000)) return date({ dateStyle: "medium" })(v);
      return date({ dateStyle: "medium", timeStyle: "short", hourCycle: "h23" })(v);
    },
  };
  return result;
}

/** Container size bucket at the 240 / 480 / 960 / 1600 px breakpoints; it restyles text, never removes an axis. */
export const sizeOf = (w: number): "xs" | "s" | "m" | "l" =>
  w < 480 ? "xs" : w < 960 ? "s" : w < 1600 ? "m" : "l";

/**
 * Place labels in their desired vertical order with at least one gap between neighbours.
 * Return null when they cannot fit, so the caller can keep the legend instead.
 */
export function relaxLabels(
  want: Float64Array,
  gap: number,
  top: number,
  bottom: number,
): Float64Array | null {
  const positions = want.slice();
  return positionLabels(positions, gap, top, bottom) ? positions : null;
}

function positionLabels(ys: number[] | Float64Array, gap: number, top: number, bottom: number) {
  const n = ys.length;
  if (n * gap > bottom - top) return false;
  const order = [...ys.keys()].sort((a, b) => ys[a]! - ys[b]!);
  const place = labelRows(n, gap, top, bottom);
  for (const i of order) ys[i] = place(ys[i]!);
  return true;
}

// The frame and label rules live in the feel sheet so dist/axylo.css carries them for pages that link the
// stylesheet. The grid rule stays out of it: line() draws its grid as one <path>, so `.axylo-grid line` never
// matches the editorial chart, and its bytes would push the linked sheet past its cap.
export const EDITORIAL_CSS: string = AXYLO_EDITORIAL_CHART_CSS;

interface EditorialText {
  readonly title?: string;
  readonly subtitle?: string;
  readonly source?: string;
}

/** End-of-line labels, hover focus-dimming, size bucket and the title/subtitle/source frame. */
export function editorial({ title: heading, subtitle: sub, source: credit }: EditorialText = {}, autoLegend = false) {
  return {
    id: "editorial",
    setup(host: LineHost) {
      const el = host.element,
        svg = host.svg,
        doc = el.ownerDocument;
      if (!svg) return;
      const stop = resizeCurves(svg, true);
      const figure = host.figure;
      const frame = new Map<string, HTMLElement>();
      const updateFrame = () => {
        if (!figure) return;
        const { title = heading, subtitle = sub, source = credit } = host.options() as EditorialText;
        for (const [key, value] of [["title", title], ["sub", subtitle], ["source", source]] as const) {
          let node = frame.get(key);
          if (!value) {
            node?.remove();
            frame.delete(key);
            continue;
          }
          if (!node) {
            node = htmlEl(doc, "p", "axylo-ed-" + key);
            frame.set(key, node);
            figure.insertBefore(node, key === "source" ? null : figure.children[+(key === "sub" && !!title)] ?? null);
          }
          if (node.textContent !== value) node.textContent = value;
        }
      };
      updateFrame();
      const inner = mountOf(host.chart)!;
      let size: ReturnType<typeof sizeOf>;
      let paintedSize: typeof size | undefined;
      let g: SVGGElement | undefined;
      // The host can be wider than the stage or the caller's fixed viewport.
      inner.measure = () => {
        size = sizeOf(el.clientWidth);
      };
      // Reuses the legend's emphasis marker so CSS dims every other series; labels carry data-ed, not data-series.
      let off: (() => void) | undefined;
      const legend = autoLegend && figure && Array.from(figure.children).find((c) => c.getAttribute("class") === "axylo-legend");
      const removeGroup = () => {
        if (legend) setAttr(legend, "data-direct", null);
        if (!g) return;
        foregrounds.delete(svg);
        off?.();
        off = undefined;
        g.remove();
        g = undefined;
      };
      const draw = () => {
        updateFrame();
        if (size !== paintedSize) setAttr(el, "data-axylo-size", (paintedSize = size));
        const geo = size === "xs" ? undefined : host.geometry?.();
        if (!geo?.yDomain) {
          removeGroup();
          return;
        }
        const { x, n, order, ys: columns, names, colors, xDomain } = inner.state() as LineState;
        const { plot, yDomain } = geo;
        const row = (rank: number) => order?.[rank] ?? rank;
        const at = (rank: number) => xAt(x, row(rank));
        const end = lowerBound(n, xDomain[1], at, true);
        const marks = frameLayer(svg, SERIES_LAYER)?.children;
        const shown: number[] = [];
        const xs: number[] = [], ys: number[] = [];
        for (let i = 0; i < columns.length; i++) {
          if (marks?.[i]?.getAttribute("display") === "none") continue;
          for (let k = end - 1; k >= 0 && at(k) >= xDomain[0]; k--) {
            const v = columns[i]![row(k)]!;
            if (!Number.isFinite(v) || v < yDomain[0] || v > yDomain[1]) continue;
            xs.push(project(at(k), xDomain, plot.left, plot.width));
            ys.push(project(v, yDomain, plot.top + plot.height, -plot.height) - 4);
            shown.push(i);
            break;
          }
        }
        // The large bucket needs more room for its 13 px labels and their halos.
        const gap = size === "l" ? 16 : 13;
        if (!shown.length || shown.some(i => names[i]!.length * 8 > plot.width) || !positionLabels(ys, gap, plot.top + gap - 3, plot.top + plot.height)) {
          removeGroup();
          return;
        }
        if (legend) setAttr(legend, "data-direct", shown.length === columns.length ? "" : null);
        if (!g) {
          g = svgNode(doc, "g", { "aria-hidden": "true" });
          foregrounds.set(svg, g);
          const focus = (e: Event) => {
            const s = (e.target as Element).getAttribute?.("data-ed");
            emphasizeSeries(svg, e.type === "pointerover" && s != null ? +s : null);
          };
          off = listen(g, { pointerover: focus, pointerout: focus });
        }
        for (let j = 0; j < shown.length; j++) {
          const i = shown[j]!;
          const t =
            g.children[j] ??
            svgNode(doc, "text", {
              class: "axylo-ed-label",
              "text-anchor": "end",
            });
          updateSvg(
            t,
            {
              "data-ed": i,
              x: Math.max(plot.left + names[i]!.length * 8, xs[j]! - 2),
              y: ys[j]!,
              // The stroke palette targets 3:1. Keep the hue, moving small text toward the
              // scheme's ink. Custom paints (including gradients) use the reference ink.
              fill: host.options().data.series[i]?.color
                ? "var(--axylo-text,var(--axylo-default-reference,currentColor))"
                : `color-mix(in srgb,${colors[i]} 65%,light-dark(black,white))`,
            },
            names[i]!,
          );
          if (!t.parentNode) g.append(t);
        }
        trimChildren(g, shown.length);
        if (g !== svg.lastElementChild) svg.append(g);
      };
      const offRender = host.chart.on("render", draw);
      return () => {
        inner.measure = undefined;
        stop();
        offRender();
        removeGroup();
        frame?.forEach((p) => p.remove());
        el.removeAttribute("data-axylo-size");
      };
    },
  } as const;
}
