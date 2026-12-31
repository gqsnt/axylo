// Shared readout for default and opt-in mounts.
import { elementRoot } from "../theme/root.js";
import type {
  FeaturePlugin,
  FocusCoords,
  KeyboardReading,
  HoverReading,
  LookupIndex,
  LookupMode,
} from "../shell/contracts.js";
import {
  hoverReading,
  mountOf,
  setAttr,
  setAttrs,
  svgNode,
  type ColumnReading,
  type ColumnRow,
  type MountRecord,
} from "../shell/runtime.js";
import { hasHiddenSeries, isSeriesVisible } from "../inspection/visibility.js";
import {
  captureDatum,
  drawGuide,
  guideLayer,
  guideLine,
  seriesAt,
  emphasizeSeries,
  htmlEl,
  makeGuide,
  pointerFrame,
  readouts,
  watchPosition,
  type PointerReadout,
  listen,
} from "./pointer-frame.js";
import type { PointerHost, TooltipOptions } from "./tooltip.js";
import { crosshair, type CrosshairOptions } from "./crosshair.js";

type Readable = LookupIndex & {
  read?(index: number): string | null;
  describe?(index: number): ColumnReading | null;
};

const TIP = "axylo-tooltip";
export const MAX_ROWS = 8;

/**
 * Keep the readout near the sample and within the stage, preferring the side after `at`. A finger covers the
 * contact point and the hand spreads below it, so for `touch` the readout prefers the side before, 32 px clear,
 * and goes after only when there is no room.
 */
export function beside(at: number, size: number, span: number, touch?: boolean): number {
  const gap = touch ? 32 : 12;
  return Math.max(
    0,
    Math.min(
      span - size,
      (touch ? at < size + gap : at + gap + size <= span) ? at + gap : at - size - gap,
    ),
  );
}

export function covers(x: number, y: number, w: number, h: number, point: FocusCoords) {
  return point.x >= x - 6 && point.x <= x + w + 6 && point.y >= y - 6 && point.y <= y + h + 6;
}

function paintHover(
  inner: MountRecord,
  mark: SVGElement,
  index: number,
  point: boolean,
  radius: number,
): void {
  if (index >= 0) {
    const color = point && inner.driver.hoverColor?.(inner.state(), index);
    const dot = point && (color || radius <= 6);
    setAttrs(mark, {
      class: dot ? "axylo-hover-dot" : "axylo-hover",
      fill: dot ? `var(--axylo-active, ${color || mark.getAttribute("stroke")})` : "none",
    });
    if (!inner.guides) guideLayer(inner);
  } else if (inner.guides) setAttrs(mark, { class: "", fill: "none" });
}

export function createTooltip(
  opts: TooltipOptions = {},
  adoptCss?: (element: HTMLElement) => void,
): FeaturePlugin<PointerHost, void, "tooltip"> {
  return {
    id: "tooltip",
    setup(host) {
      adoptCss?.(host.element);
      const inner = mountOf(host.chart);
      const shared: PointerReadout = {};
      readouts.set(host, shared);
      const { svg = inner?.svg, chart } = host;
      const mode =
        opts.mode && opts.mode !== "auto" ? opts.mode : (host.defaultLookupMode ?? "nearest");
      let cleanup: (() => void) | undefined;
      const attach = (node = host.svg) => {
        if (node)
          cleanup = bindReadout(
            host,
            node,
            inner,
            mode,
            opts.radius ?? (mode === "x" ? Infinity : 40),
            opts,
            shared,
          );
      };
      if (svg) attach(svg);
      else
        chart.ready.then(
          () => {
            if (readouts.get(host) === shared) attach();
          },
          () => {},
        );
      return () => {
        readouts.delete(host);
        cleanup?.();
      };
    },
  };
}

/** Options of `interactive()`. */
export interface InteractiveOptions<Point = unknown> {
  /** Options of the tooltip. */
  readonly tooltip?: TooltipOptions<Point>;
  /** Options of the guide. */
  readonly crosshair?: CrosshairOptions;
}

export type Interactive<Point = unknown> = readonly [
  FeaturePlugin<PointerHost<Point>, void, "tooltip">,
  ReturnType<typeof crosshair>,
];

export function createInteractive(
  opts: InteractiveOptions = {},
  adoptCss?: (element: HTMLElement) => void,
): Interactive {
  return [
    createTooltip(opts.tooltip, adoptCss),
    crosshair({ snap: true, ...opts.crosshair }),
  ] as const;
}

export function bindReadout(
  host: PointerHost,
  svg: SVGSVGElement,
  inner: MountRecord | null,
  mode: LookupMode,
  radius: number,
  opts: TooltipOptions = {},
  shared?: PointerReadout,
): () => void {
  const doc = svg.ownerDocument;
  const { chart } = host;
  const driver = inner?.driver;
  const { text: textOf } = opts;
  const overlay = shared?.overlay;
  if (inner) inner.paintHover = paintHover;
  const stage = svg.parentElement ?? host.figure ?? host.element;
  // Readings resolve from pointer coordinates on the svg, so the sheet may skip hit-testing dense paths here.
  setAttr(stage, "data-axylo-coord", "");
  let tip: HTMLDivElement | null = null,
    rect: DOMRect | undefined,
    gone: boolean | undefined,
    // The datum Escape dismissed; the tip stays hidden until the pointer reaches another one.
    dismissed = -1,
    current = -1,
    pinned: (() => number) | undefined,
    width = 0,
    height = 0,
    sx = 1,
    sy = 1,
    strip = true,
    tipWidth = 0,
    tipHeight = 0,
    activePoint: FocusCoords | null | undefined,
    anchorX = 0,
    anchorY = 0,
    lastX = -1,
    lastY = 0,
    lastSide = -1,
    lastPlaceMs = 0,
    keyboard: boolean | undefined,
    // The last pointer was a finger, so the readout goes above it.
    touch: boolean | undefined,
    visibleRows = 0,
    // The class this module last wrote, so steady hover moves skip reading the attribute back.
    tipClass = TIP;
  let offOutside: (() => void) | undefined;
  let offEscape: (() => void) | undefined;
  let columnLookup: Readable | null | undefined;
  let column: ColumnReading | null | undefined;
  let displayed: readonly ColumnRow[] | undefined;
  let observer: ResizeObserver | undefined;
  let head: HTMLDivElement | undefined;
  const rowEls: HTMLDivElement[] = [];
  let more: HTMLDivElement | undefined;
  // The custom renderer whose contents the tip holds, and the datum and data it drew.
  let drawer: PointerHost["renderTooltip"],
    drawn = -1,
    drawnFrom: unknown;
  const stop: ((() => void) | undefined)[] = [];
  const setStageState = (): void =>
    setAttr(
      stage,
      "class",
      (stage.getAttribute("class") ?? "").replace(/ axylo-(tip-strip|pinned)\b/g, "") +
        (strip ? " axylo-tip-strip" : "") +
        (pinned ? " axylo-pinned" : ""),
    );
  const snap = (): void => {
    lastSide = -1;
    if (tip && tipClass !== TIP) tip.setAttribute("class", (tipClass = TIP));
  };
  const place = (): void => {
    const el = tip!;
    if (!tipWidth) {
      setStageState();
      // The width is intrinsic to the readout. Measure again when its content or available space changes.
      tipWidth = el.offsetWidth;
      tipHeight = el.offsetHeight;
    }
    let x = strip ? 0 : beside(anchorX, tipWidth, width);
    let y = beside(anchorY, tipHeight, height, touch);
    // The nearest mark can be far from the pointer on a sparse chart.
    if (activePoint && covers(x, y, tipWidth, tipHeight, activePoint)) {
      if (!strip) x = beside(activePoint.x, tipWidth, width);
      y = beside(activePoint.y, tipHeight, height, touch);
    }
    const side = +(x > anchorX) + 2 * +(y > anchorY);
    const now = performance.now();
    const distance = Math.max(Math.abs(x - lastX), Math.abs(y - lastY));
    const name =
      distance && !pinned && side === lastSide && distance <= 24 && now - lastPlaceMs >= 100
        ? TIP + " axylo-tip-glide"
        : TIP;
    if (name !== tipClass) el.setAttribute("class", (tipClass = name));
    lastSide = side;
    lastPlaceMs = now;
    lastX = x;
    lastY = y;
    // CSSOM keeps the transform compatible with style-src 'self'.
    if (distance) el.style.transform = `translate(${x}px,${y}px)`;
  };
  const viewport = (): DOMRect => {
    if (rect) return rect;
    if (!stop.length) {
      stop.push(
        watchPosition(doc.defaultView, invalidateRect),
        chart.on?.("resize", invalidateRect),
        chart.on?.("render", onRender),
      );
      if (inner) inner.legendChanged = onRender;
    }
    rect = svg.getBoundingClientRect();
    const w = svg.clientWidth || rect.width;
    const h = svg.clientHeight || rect.height;
    sx = rect.width / w || 1;
    sy = rect.height / h || 1;
    width = Math.min(w, stage.clientWidth || w);
    height = Math.min(h, stage.clientHeight || h);
    strip = width < 200 || height < 120;
    return rect;
  };
  let scrub: SVGGElement | undefined;
  const syncScrub = (index: number): void => {
    const marks =
      displayed &&
      inner?.driver.hoverColumn?.(
        inner.state(),
        index,
        displayed.map((row) => row.seriesIndex),
      );
    if (!marks) {
      if (scrub) setAttr(scrub, "display", "none");
      return;
    }
    if (!scrub) {
      scrub = svgNode(doc, "g", { class: "axylo-scrub", "data-axylo-transient": 1 });
      scrub.append(setAttrs(guideLine(doc, "axylo-scrub-guide"), { "stroke-opacity": 0.5 }));
      guideLayer(inner!).append(scrub);
    }
    setAttr(scrub, "display", "inline");
    const { x, top, height } = marks;
    setAttrs(scrub.children[0]!, { x1: x, x2: x, y1: top, y2: top + height });
    let at = 1;
    for (const { x, y, color } of marks.dots) {
      // Both circles are retained as the pointer crosses neighboring columns.
      for (let dot = 0; dot < 2; dot++) {
        let circle = scrub.children[at++];
        if (!circle) {
          circle = svgNode(doc, "circle", {
            class: dot ? "axylo-scrub-dot" : "axylo-halo",
            r: dot ? 4 : 6.5,
            "data-axylo-transient": 1,
          });
          if (!dot) setAttrs(circle, { fill: "none", "stroke-width": 3, "stroke-opacity": 0.22 });
          scrub.append(circle);
        }
        setAttrs(circle, { cx: x, cy: y, [dot ? "fill" : "stroke"]: color });
      }
    }
    while (scrub.children.length > at) scrub.lastElementChild!.remove();
  };
  // Only layout changes (resize, scroll) expire the rect; a resize already reads layout, so a pin re-places.
  const invalidateRect = (): void => {
    rect = undefined;
    tipWidth = 0;
    snap();
  };
  const visibleRow = (r: ColumnRow): boolean => isSeriesVisible(chart, r.seriesIndex);
  const onRender = (): void => {
    // A keyboard focus paint follows the input that already placed the tip.
    if (!keyboard) {
      column = undefined;
      snap();
    }
    if (!offEscape) return;
    if (keyboard && inner && !pinned) {
      if (columnLookup === host.lookup?.() && rect) return;
      const reading = inner.host.chart.readout();
      if (!reading) return clearHover();
      const p = driver?.focusCoords?.(inner.state(), reading.index);
      return apply(p?.x ?? anchorX, p?.y ?? anchorY, reading, p);
    }
    if (inner && (pinned || hasHiddenSeries(chart))) {
      const index = pinned ? pinned() : current;
      const reading = inner.readPoint(index);
      if (!reading || !isSeriesVisible(chart, seriesAt(inner, index, reading))) {
        pin();
        return clearHover();
      }
      if (pinned) {
        viewport();
        const coords = driver?.focusCoords?.(inner.state(), index);
        return apply(coords?.x ?? anchorX, coords?.y ?? anchorY, reading, coords);
      }
    }
    if (overlay?.active || columnLookup !== host.lookup?.()) return rect ? apply(anchorX, anchorY) : clearHover();
    const emphasis = stage.getAttribute("data-axylo-emphasis");
    if (emphasis) emphasizeSeries(svg, +emphasis, true);
    // A render or streamed append repaints inside the same box: re-reading geometry here would force a
    // layout in the write phase, and the cached rect, tip size and place all stay valid. Moves that follow
    // a repaint jump, so a streaming chart never animates its readout. The scrub dots follow new data.
    syncScrub(current);
  };

  const div = (cls: string) => htmlEl(doc, "div", cls);
  // Reuse nodes and write labels as text so the same readout works under Trusted Types.
  const writeText = (el: Element, text: string): void => {
    const old = el.textContent;
    if (old === text) return;
    // Tabular digits usually change the value without changing the box. Browsers report the
    // actual border box asynchronously, including font and wrapping changes of equal-length text.
    if (!observer && old?.length !== text.length) tipWidth = 0;
    // Rewriting the one Text node in place saves a node removal and insertion per pointer move.
    const first = el.firstChild as Text | null;
    if (first?.nodeType === 3 && !first.nextSibling) first.data = text;
    else el.textContent = text;
  };
  const render = (header: string, rows: readonly ColumnRow[]): void => {
    const el = tip!;
    const count = Math.min(rows.length, MAX_ROWS);
    if (visibleRows !== count) tipWidth = 0;
    if (!visibleRows) el.replaceChildren((head ??= div("axylo-tip-head")));
    writeText(head!, header);
    for (let k = 0; k < count; k++) {
      const r = rows[k]!;
      let row = rowEls[k];
      if (!row) {
        row = rowEls[k] = div("axylo-tip-row");
        const sw = svgNode(doc, "svg", { class: "axylo-tip-swatch", width: 8, height: 8 });
        sw.append(svgNode(doc, "circle", { cx: 4, cy: 4, r: 4 }));
        row.append(sw, doc.createElement("span"), doc.createElement("span"));
      }
      if (row.parentNode !== el) el.append(row);
      if (row.hidden) row.hidden = false;
      const cells = row.children;
      setAttr(cells[0]!.children[0]!, "fill", r.color);
      writeText(cells[1]!, r.name);
      writeText(cells[2]!, r.value);
    }
    for (let k = count; k < visibleRows; k++) rowEls[k]!.hidden = true;
    visibleRows = count;
    const extra = rows.length - count;
    if (extra) {
      more ??= div("axylo-tip-more");
      if (more.parentNode !== el) el.append(more);
      writeText(more, `+${extra} more`);
    }
    if (more?.hidden === !!extra) {
      more.hidden = !extra;
      tipWidth = 0;
    }
  };

  const closeCustom = (): void => {
    const draw = drawer;
    drawer = undefined;
    draw?.(tip!, null);
  };
  const hideTip = (): void => {
    if (tip && !tip.hidden) tip.hidden = true;
    closeCustom();
    displayed = undefined;
    if (scrub) setAttr(scrub, "display", "none");
  };
  const clearHover = (): void => {
    if (!offEscape) return;
    offOutside?.();
    offOutside = undefined;
    offEscape();
    offEscape = undefined;
    overlay?.clear();
    hideTip();
    snap();
    emphasizeSeries(svg, "");
    if (inner) inner.hover(-1, null);
    else host.emit?.("hover", null);
  };
  const openTip = (): HTMLDivElement => {
    if (!tip) {
      tip = div(TIP);
      tip.setAttribute("role", "presentation");
      // Inside the stage, chrome above the plot (title, legend) cannot shift the tip off its datum.
      stop.push(listen(tip, { pointerleave: leave }));
      stage.append(tip);
      const Observer = doc.defaultView?.ResizeObserver;
      if (Observer) {
        // The observer runs after layout, including for font changes and wrapping with unchanged text length.
        observer = new Observer(([entry]) => {
          const box = entry?.borderBoxSize?.[0];
          if (!box || tip!.hidden) return;
          const w = Math.round(box.inlineSize);
          const h = Math.round(box.blockSize);
          if (!w || (w === tipWidth && h === tipHeight)) return;
          tipWidth = w;
          tipHeight = h;
          snap();
          place();
        });
        observer.observe(tip, { box: "border-box" });
      }
    }
    if (tip.hidden) tip.hidden = false;
    return tip;
  };
  const apply = (
    px: number,
    py: number,
    focus?: KeyboardReading<unknown>,
    coords?: FocusCoords | null,
  ): void => {
    const lookup = host.lookup?.() as Readable | null | undefined;
    let index = focus?.index ?? -1;
    if (index < 0) {
      const hit = lookup?.hit(px, py, mode);
      if (!hit || !(hit.distance <= radius)) return clearHover();
      index = hit.index;
    }
    const hidden = hasHiddenSeries(chart);
    // A new lookup reflects new data or geometry. Row indices identify a rank across series.
    const hitRow = (r: ColumnRow): boolean => r.index === index;
    const sameColumn = lookup === columnLookup && column?.rows.some(hitRow);
    if (!sameColumn) {
      columnLookup = lookup;
      column =
        !textOf &&
        mode === "x" &&
        (inner?.state() as { ys?: readonly unknown[] } | undefined)?.ys?.length !== 1
          ? lookup?.describe?.(index)
          : null;
    }
    let rows = column?.rows;
    if (rows && hidden) {
      let k = 0;
      rows =
        sameColumn &&
        displayed &&
        rows.every((r) => !visibleRow(r) || r === displayed![k++]) &&
        k === displayed.length
          ? displayed
          : rows.filter(visibleRow);
    }
    if (rows && rows.length > MAX_ROWS) {
      const active = rows.findIndex(hitRow);
      if (active >= MAX_ROWS) {
        const ordered = rows.slice();
        ordered.splice(MAX_ROWS - 1, 0, ...ordered.splice(active, 1));
        rows = ordered;
      }
    }
    if (!pinned && rows?.length && !rows.some(hitRow)) index = rows[0]!.index;
    if (!rows?.[1]) rows = undefined;
    if (index === dismissed) return clearHover();
    const reading = focus?.index === index ? focus : (inner?.readPoint(index) ?? null);
    const series = rows ? -1 : seriesAt(inner, index, reading);
    if (!rows && hidden && !isSeriesVisible(chart, series)) return clearHover();
    const point = coords ?? driver?.focusCoords?.(inner!.state(), index);
    const detail = (inner ? hoverReading(inner, index, reading, point, null, px, py) : { index, px, py }) as
      | { -readonly [K in keyof HoverReading]: HoverReading[K] }
      | null;
    const text = textOf ? textOf(index, detail!) : lookup?.read ? lookup.read(index) : reading?.text;
    if (!text || gone) return clearHover();
    if (detail) detail.label = text;
    dismissed = -1;
    // Leave a stable route through the gap between the pointer and the readout.
    if (
      pinned ||
      !offEscape ||
      (!(rows && sameColumn) && (current !== index || Math.hypot(px - anchorX, py - anchorY) > 18))
    ) {
      anchorX = px;
      anchorY = py;
    }
    current = index;
    activePoint = point;
    const custom = opts.render ?? host.renderTooltip;
    keyboard = !!focus && !pinned;
    offEscape ??= listen(doc, { keydown: key });
    if (touch) offOutside ??= listen(doc, {
      pointerdown(e) {
        if (touch && !e.composedPath?.().includes(stage) && !stage.contains?.(e.target as Node)) {
          pin();
          clearHover();
        }
      },
    }, true);
    const painted =
      rows &&
      custom === undefined &&
      !focus &&
      !pinned &&
      overlay?.paint(column!.header, rows, anchorX, anchorY, width, height, point);
    if (painted) hideTip();
    else {
      overlay?.clear();
      const el = custom === false ? null : openTip();
      if (custom && el) {
        if (drawer !== custom) {
          closeCustom();
          el.replaceChildren();
          visibleRows = 0;
          setAttr(el, "data-axylo-custom", "");
        }
        if (drawer !== custom || drawn !== index || drawnFrom !== lookup || rows !== displayed) {
          drawer = custom;
          drawn = index;
          drawnFrom = lookup;
          tipWidth = 0;
          custom(el, detail);
          if (gone) return;
        }
      } else if (el) {
        if (drawer) {
          closeCustom();
          el.replaceChildren();
          tipWidth = 0;
          setAttr(el, "data-axylo-custom", null);
        }
        if (!rows) {
          if (visibleRows) {
            visibleRows = tipWidth = 0;
            el.textContent = text;
          } else writeText(el, text);
        } else if (rows !== displayed) render(column!.header, rows);
      }
      if (rows !== displayed) {
        displayed = rows;
        syncScrub(index);
      }
      if (el) place();
    }
    if (inner) {
      emphasizeSeries(svg, series < 0 ? "" : series, !!pinned);
      inner.hover(index, detail, painted ? null : (point ?? null));
    } else host.emit?.("hover", detail);
  };

  const move = (clientX: number, clientY: number): void => {
    if (pinned) return;
    if (keyboard) snap();
    const box = viewport();
    const x = (clientX - box.left) / sx,
      y = (clientY - box.top) / sy;
    if (overlay?.contains(x, y)) return;
    apply(x, y);
    shared?.guide?.(x, y);
  };
  const pointer = pointerFrame(move, () => doc.defaultView);

  const leave = (e: PointerEvent): void => {
    pointer.cancel();
    const related = e.relatedTarget as Node | null;
    if (
      pinned ||
      related === svg ||
      svg.contains?.(related) ||
      (tip && (related === tip || tip.contains?.(related)))
    )
      return;
    clearHover();
    shared?.leave?.();
  };
  const key = (e: KeyboardEvent): void => {
    if (e.key !== "Escape" || !offEscape) return;
    dismissed = current;
    pointer.cancel();
    clearHover();
    // Unpinning hands the keyboard back to the chart, so arrow keys continue from the reading focus.
    if (pinned) {
      pin();
      svg.focus?.();
    }
  };
  const pin = (next?: () => number) => {
    pinned = next;
    setStageState();
  };
  // Click pins the active datum; a second click releases it and the readout follows the pointer again.
  let contact: PointerEvent | undefined, suppressClick = false;
  const click = (): void => {
    // A tooltip the page draws keeps following the mouse. A tap still holds it, since a finger cannot hover.
    if (!offEscape || suppressClick || (opts.render === false && !touch)) return;
    pin(pinned ? undefined : inner ? captureDatum(inner, current) : () => current);
    if (overlay?.active) onRender();
    snap();
  };
  if (inner) inner.pick = (clientX, clientY) => {
    const box = viewport();
    const x = (clientX - box.left) / sx,
      y = (clientY - box.top) / sy;
    if (!pinned && overlay?.contains(x, y)) return current;
    const lookup = host.lookup?.() as Readable | null | undefined;
    const hit = lookup?.hit(x, y, mode);
    if (!hit || !(hit.distance <= radius)) return -1;
    if (isSeriesVisible(chart, seriesAt(inner, hit.index))) return hit.index;
    const shown = mode === "x" ? lookup?.describe?.(hit.index)?.rows.find(visibleRow) : undefined;
    return shown?.index ?? -1;
  };
  const off = listen(svg, {
    pointermove(e) {
      if (contact && contact.pointerId === e.pointerId &&
          Math.hypot(contact.clientX - e.clientX, contact.clientY - e.clientY) >= 2)
        suppressClick = true;
      if ((touch = e.pointerType === "touch")) lastSide = -1;
      pointer.move(e);
    },
    pointerup(e) {
      if (!contact || contact.pointerId !== e.pointerId) return;
      contact = undefined;
      if (touch && !suppressClick && offEscape) {
        click();
        suppressClick = true;
      }
    },
    pointercancel() {
      contact = undefined;
      suppressClick = true;
      pointer.cancel();
      clearHover();
    },
    pointerdown(e) {
      contact = e;
      suppressClick = false;
      if (touch && pinned) pin();
      // Touch and pen have no hover. A tap inspects while leaving page scrolling alone.
      if (!e.pointerType || e.pointerType === "mouse") return;
      touch = e.pointerType === "touch";
      lastSide = -1;
      move(e.clientX, e.clientY);
    },
    pointerleave: leave,
    keydown: key,
    click,
  });
  const offFocus = chart.on?.("focus", (detail) => {
    const reading = detail as KeyboardReading<unknown> | null;
    if (!reading) return clearHover();
    if (!inner || elementRoot(svg).activeElement !== svg) return;
    if (pinned) pin();
    const coords = driver?.focusCoords?.(inner.state(), reading.index);
    viewport();
    apply(coords?.x ?? anchorX, coords?.y ?? anchorY, reading, coords);
  });
  return () => {
    gone = true;
    observer?.disconnect();
    pointer.cancel();
    for (const dispose of stop) dispose?.();
    if (inner) inner.legendChanged = inner.paintHover = inner.pick = undefined;
    off();
    offFocus?.();
    setAttr(stage, "data-axylo-coord", null);
    offOutside?.();
    offEscape?.();
    overlay?.clear();
    emphasizeSeries(svg, null);
    if (tip) {
      closeCustom();
      strip = false;
      pin();
      scrub?.remove();
      tip.remove();
    }
  };
}

/** Default line only snaps one vertical guide; it has no free-pointer controller. */
export const snappedLineGuide: FeaturePlugin<PointerHost, void, "crosshair"> = {
  id: "crosshair",
  setup(host) {
    const inner = mountOf(host.chart)!;
    let line: SVGLineElement | undefined;
    const off = host.chart.on?.("hover", (detail) => {
      const x = (detail as HoverReading | null)?.fx;
      const plot = host.geometry?.()?.plot;
      if (x === undefined || !plot || readouts.get(host)?.overlay?.active) {
        if (line) setAttr(line, "display", "none");
        return;
      }
      const at = Math.max(plot.left, Math.min(plot.left + plot.width, x));
      line ??= makeGuide(guideLayer(inner));
      drawGuide(line, at, at, plot.top, plot.top + plot.height, true);
    });
    return () => {
      off?.();
      line?.remove();
    };
  },
};
