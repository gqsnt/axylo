import { expect, it } from "vitest";
import { area, bar, candlestick, cartesian, compact, horizon, line, timeAxis, zoom } from "../../src/index";
import { annotations, legend } from "../../src/features/chrome";
import { brush } from "../../src/features/brush";
import { internalsOf } from "../../src/shell/runtime";
import { FakeDocument, FakeElement } from "../support/fake-dom";
import { calendarAxis, compactNumber } from "../../src/features/editorial";
import { encodeBandPath } from "../../src/charts/band-path";
import { linearTicks } from "../../src/charts/cartesian-core";

class Node extends FakeElement {
  get className() { return this.getAttribute("class") ?? ""; }
  set className(value: string) { this.setAttribute("class", value); }
  get localName() { return this.tagName; }
  get parentElement() { return this.parentNode; }
  get lastElementChild() { return this.children.at(-1) ?? null; }
  override get clientWidth() { return 540; }
  override get clientHeight() { return 320; }
}
class Doc extends FakeDocument {
  override createElement(name: string) { return new Node(this, name); }
  override createElementNS(ns: string, name: string) { return new Node(this, name, ns); }
}
function fixture() {
  const doc = new Doc();
  const host = doc.createElement("div");
  doc.body.append(host);
  const all = (cls: string) => host.all(e => !!e.getAttribute("class")?.split(" ").includes(cls));
  return { target: host as unknown as HTMLElement, host, all, get: (cls: string) => all(cls)[0]! };
}
const frame = () => new Promise(resolve => setTimeout(resolve, 40));

it("retains cent-sized differences on large balances in paths, ticks and readings", async () => {
  for (const base of [1e10, 1e12, 1234567890]) {
    const { target, get } = fixture();
    const values = [base, base + 0.01, base + 0.02];
    const chart = line(target, { data: { x: [0, 1, 2], series: [{ values }] }, unit: "$" });
    await chart.ready;
    const ticks = get("axylo-y").children;
    expect(ticks.length).toBeGreaterThan(2);
    expect(new Set(ticks.map(t => t.textContent)).size).toBe(ticks.length);
    expect(new Set(ticks.map(t => t.getAttribute("y"))).size).toBe(ticks.length);
    expect(new Set(internalsOf(chart)!.table(0, 3).rows.map(r => r[1])).size).toBe(3);
    chart.destroy();
  }
  expect(compactNumber(1e10 + 0.01, "$")).toBe("$10.00000000001B");
  expect(linearTicks(0, 3, 7)).toEqual([0, 1, 2, 3]);
});

it("keeps isolated samples visible, without connecting through JSON gaps", async () => {
  for (const values of [[7], [4, null, 7], [4, undefined, 7], [4, NaN, 7]] as number[][]) {
    const { target, get } = fixture();
    const chart = area(target, { data: { x: values.map((_, i) => i), series: [{ values }] } });
    await chart.ready;
    const path = get("axylo-area-line");
    expect(path.getAttribute("stroke-linecap")).toBe("round");
    expect(path.getAttribute("d")!.match(/h0/g)).toHaveLength(values.length === 1 ? 1 : 2);
    expect(path.getAttribute("d")).not.toMatch(/NaN|L/);
    chart.update({ data: { x: values.map((_, i) => i), series: [{ values }] }, mode: "stacked" });
    await frame();
    expect(get("axylo-area-dot").getAttribute("d")!.match(/h0/g)).toHaveLength(values.length === 1 ? 1 : 2);
    chart.destroy();
  }
  const d = encodeBandPath([0, 4], null, [1, -3], null, [0, 4], [-3, 1],
    { left: 0, top: 0, width: 40, height: 40 }, 1, [1, -3]);
  expect(d).toBe("M0,0L10,10L0,10ZM10,10L40,40L40,10Z");
});

it("keeps compact paths and editorial coordinates finite across gaps and extreme spans", async () => {
  for (const values of [[4, null, 7], [4, undefined, 7], [-1e308, 0, 1e308], [0, 1e-320, 2e-320]] as number[][]) {
    const { target, host } = fixture();
    for (const kind of ["line", "bar", "area"] as const) {
      const spark = compact(target, { values, kind });
      const d = host.find(el => el.tagName === "path")!.getAttribute("d")!;
      expect(d).not.toMatch(/NaN|Infinity/);
      if (values[1] == null) expect(d.match(/M/g)).toHaveLength(2);
      spark.destroy();
    }
    const chart = line(target, { data: { x: [0, 1, 2], series: [{ values }] } });
    await chart.ready;
    for (const el of host.all(() => true))
      for (const attr of el.attributes.values()) expect(attr).not.toMatch(/NaN|Infinity/);
    chart.destroy();
  }
});

it("uses the supplied calendar tick generator across the shared axes", async () => {
  const t = Date.UTC(2026, 11, 3);
  const x = [t, t + 864e5, t + 2 * 864e5], y = [2, 3, 4], series = [{ values: y }];
  const xAxis = { ticks: () => [x[1]!], format: (v: number) => new Date(v).toISOString().slice(0, 10) };
  for (const mount of [
    (el: HTMLElement) => area(el, { data: { x, series }, xAxis }),
    (el: HTMLElement) => horizon(el, { x, series, xAxis }),
    (el: HTMLElement) => candlestick(el, { x, open: y, high: y, low: y, close: y, xAxis }),
  ]) {
    const { target, get } = fixture();
    const chart = mount(target);
    await chart.ready;
    expect(get("axylo-x").children.map(el => el.textContent)).toEqual(["2026-12-04"]);
    chart.destroy();
  }
});

it("distinguishes milliseconds, seconds and both occurrences of a repeated hour", () => {
  for (const axis of [timeAxis({ timeZone: "America/New_York" }), calendarAxis("America/New_York")]) {
    const start = Date.UTC(2026, 10, 1, 5);
    for (const span of [100, 2000, 7200000]) {
      const ticks = axis.ticks(start, start + span, 4);
      expect(ticks.length).toBeGreaterThan(2);
      expect(new Set(ticks.map(axis.format)).size).toBe(ticks.length);
    }
  }
});

it("positions labels in visible x order and updates the complete editorial frame", async () => {
  const { target, get, all } = fixture();
  const series = [{ name: "A", values: [90, 40, 10] }, { name: "B", values: [10, 60, 90] }];
  const initial = { data: { x: [2, 1, 0], series }, title: "First", source: "Old" };
  const chart = line(target, initial);
  await chart.ready;
  const above = () => +all("axylo-ed-label")[0]!.getAttribute("y")! < +all("axylo-ed-label")[1]!.getAttribute("y")!;
  expect(above()).toBe(true);
  chart.update({ ...initial, xDomain: [0, 1] });
  await frame();
  expect(above()).toBe(false);
  const day = Date.UTC(2026, 11, 3);
  chart.update({ data: { x: [day, day + 864e5, day + 1728e5], series },
    title: "Next", subtitle: "New", time: { locale: "en-US" }, unit: "€" });
  await frame();
  expect(get("axylo-ed-title").textContent).toBe("Next");
  expect(get("axylo-ed-sub").textContent).toBe("New");
  expect(all("axylo-ed-source")).toHaveLength(0);
  expect(get("axylo-x").children[0]!.textContent).toBe("Dec 3");
  expect(internalsOf(chart)!.table(0, 1).rows[0]).toEqual(["Dec 3, 2026", "€90", "€10"]);
  chart.destroy();
});

it("recomputes visible stacks and carries units into totals and table cells", async () => {
  const { target, all } = fixture();
  const chart = bar(target, { categories: ["Q1"], mode: "stacked", yAxis: { format: v => "$" + v },
    series: [{ name: "A", values: [100] }, { name: "B", values: [4] }] }, { features: [legend()] });
  await chart.ready;
  const inner = internalsOf(chart)!;
  chart.legend.toggle(0);
  await frame();
  expect(inner.host.geometry!()!.yDomain).toEqual([0, 4]);
  expect(all("axylo-bar")).toHaveLength(1);
  expect(inner.readPoint(1)?.text).toBe("Q1: B: $4; Total $4");
  expect(inner.table(0, 1).rows[0]).toContain("Total $4");
  chart.legend.toggle(0);
  await frame();
  expect(inner.readPoint(1)?.text).toContain("Total $104");
  chart.destroy();
});

it.each(["area", "bar"])("recomputes normalized %s shares when series are toggled", async kind => {
  const { target, get } = fixture();
  const series = [{ name: "A", values: [1, 0] }, { name: "B", values: [3, 0] }];
  const chart = kind === "area"
    ? area(target, { mode: "normalized", data: { x: [0, 1], series } }, { features: [legend()] })
    : bar(target, { mode: "normalized", orientation: "horizontal", categories: ["Q1", "Q2"], series }, { features: [legend()] });
  await chart.ready;
  const inner = internalsOf(chart)!;
  const axis = get(kind === "area" ? "axylo-y" : "axylo-x");
  expect(axis.children.map(t => t.textContent)).toContain("100%");
  expect(inner.readPoint(1)?.text).toContain("A: 25%, B: 75%");
  chart.legend.toggle(0);
  await frame();
  expect(inner.readPoint(1)?.text).toContain("B: 100%; Total 100%");
  expect(inner.readPoint(1)?.text).not.toContain("A:");
  chart.legend.toggle(0);
  await frame();
  expect(inner.readPoint(1)?.text).toContain("A: 25%, B: 75%");
  chart.destroy();
});

it("maps horizontal gestures to value options and category annotations from the top", async () => {
  const { target, get, all } = fixture();
  const chart = bar(target, {
    orientation: "horizontal", categories: ["A", "B", "C", "D"], yDomain: [0, 100],
    series: [{ values: [10, 20, 40, 80] }],
  }, { features: [zoom(), brush({ mode: "zoom" }), annotations({ items: [{ kind: "line", axis: "y", value: 0 }] })] });
  await chart.ready;
  expect(+get("axylo-annotation-line").getAttribute("y1")!).toBe(47);
  const svg = get("axylo-svg");
  const wheel = (deltaY: number) => svg.dispatch("wheel", { deltaY, clientX: 288, deltaX: 0 });
  expect(wheel(100).defaultPrevented).toBe(false);
  expect(wheel(-100).defaultPrevented).toBe(true);
  await frame();
  expect(all("axylo-bar")).toHaveLength(1);
  const inner = internalsOf(chart)!;
  expect(inner.host.options()).not.toHaveProperty("xDomain");
  for (const [type, clientX] of [["pointerdown", 50], ["pointermove", 300], ["pointerup", 300]])
    svg.dispatch(String(type), { clientX, clientY: 100, button: 0 });
  await frame();
  expect(inner.host.options()).not.toHaveProperty("xDomain");
  expect(all("axylo-bar")).toHaveLength(1);
  chart.destroy();
});

it("projects annotations on the requested value axis", async () => {
  const { target, all } = fixture();
  const chart = cartesian(target, {
    yDomain: [0, 10], yRightDomain: [100, 200],
    layers: [
      { kind: "line", x: [1, 2], y: [3, 5] },
      { kind: "line", yAxis: "right", x: [1, 2], y: [130, 150] },
    ],
  }, { features: [annotations({ items: [
    { kind: "line", axis: "y", value: 5 },
    { kind: "line", axis: "y", value: 150, yAxis: "right" },
  ] })] });
  await chart.ready;
  const labels = all("axylo-annotation-line");
  expect(labels).toHaveLength(2);
  expect(labels[0]!.getAttribute("y1")).toBe(labels[1]!.getAttribute("y1"));
  chart.destroy();
});

it("zooms back to the ordered data extent and releases the wheel at the limit", async () => {
  const { target, get } = fixture();
  const data = (end: number) => ({ x: [end, 0, 5], series: [{ values: [4, 5, 6] }] });
  const chart = line(target, { data: data(10), xDomain: [2, 8] }, { features: [zoom({ factor: 4 })] });
  await chart.ready;
  const out = () => get("axylo-svg").dispatch("wheel", { deltaY: 100, deltaX: 0, clientX: 250 }).defaultPrevented;
  expect(out()).toBe(true);
  expect(chart.zoom.domain()).toEqual([0, 10]);
  expect(out()).toBe(false);
  chart.update({ data: data(20), xDomain: [2, 8] });
  await frame();
  expect(out()).toBe(true);
  expect(chart.zoom.domain()).toEqual([0, 20]);
  expect(out()).toBe(false);
  chart.destroy();
});

it("pads the first and last candles, sizes clustered bodies locally and clips volume", async () => {
  const { target, all } = fixture();
  const options = { x: [0, 1, 10, 11], open: [2, 2, 2, 2], close: [3, 3, 3, 3],
    high: [4, 4, 4, 4], low: [1, 1, 1, 1], volume: [1, 1, 2, 3] };
  const chart = candlestick(target, options);
  await chart.ready;
  const geo = () => internalsOf(chart)!.host.geometry!()!;
  expect(geo().xDomain).toEqual([-0.5, 11.5]);
  const bars = (cls: string) => all(cls).flatMap(el =>
    Array.from(el.getAttribute("d")!.matchAll(/M([\d.-]+),[\d.-]+h([\d.-]+)/g),
      m => [+m[1]!, +m[1]! + +m[2]!] as const));
  const bodies = bars("axylo-candle-up");
  expect(bodies).toHaveLength(4);
  expect(bodies[0]![1]).toBeLessThan(bodies[1]![0]);
  chart.update({ ...options, xDomain: [0, 11] });
  await frame();
  const { left, width } = geo().plot;
  const volume = bars("axylo-volume-up");
  expect(volume).toHaveLength(4);
  expect(volume[0]![0]).toBeCloseTo(left, 1);
  expect(volume[3]![1]).toBeCloseTo(left + width, 1);
  chart.destroy();
});
