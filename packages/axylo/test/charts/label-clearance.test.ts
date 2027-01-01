import { describe, expect, it } from "vitest";
import { cartesianDriver } from "../../src/charts/cartesian";
import { chordDriver } from "../../src/charts/chord";
import { donutDriver } from "../../src/charts/donut";
import { gaugeDriver } from "../../src/charts/gauge";
import { slopeDriver } from "../../src/charts/slope";
import { treeDriver } from "../../src/charts/tree";
import { violinDriver } from "../../src/charts/violin";
import type { ChartDriver, RenderEnv } from "../../src/shell/contracts";
import { FakeDocument, type FakeElement } from "../support/fake-dom";

// Names keep a size of their own and stay clear of the marks around them.
function draw<O, S, P>(driver: ChartDriver<O, S, P>, options: O, width: number, height: number) {
  const prepared = driver.prepare(options, { report() {} });
  if (!prepared.ok) throw new Error("Rejected fixture");
  const svg = new FakeDocument().createElementNS("http://www.w3.org/2000/svg", "svg");
  const env: RenderEnv = { width, height, locale: "en", theme: { values: {}, forcedColors: false } };
  driver.measureAndRender(prepared.state, env, svg as unknown as SVGSVGElement, 31);
  return { svg, state: prepared.state };
}
const texts = (svg: FakeElement, name: string) =>
  svg.all((e) => e.tagName === "text" && !!e.getAttribute("class")?.includes(name));

describe("labels and the marks around them", () => {
  it("writes slope and chord names at 12 px, whatever the size of the page's text", () => {
    const slope = draw(slopeDriver, { columns: ["2025", "2026"], series: [{ name: "Asia Pacific", values: [1, 2] }] }, 640, 300);
    const chord = draw(chordDriver, { labels: ["North", "South"], matrix: [[0, 4], [3, 0]] }, 400, 400);
    const names = [...texts(slope.svg, "axylo-label"), ...texts(chord.svg, "axylo-slice-label")];
    expect(names.map((e) => e.textContent)).toEqual(["Asia Pacific", "North", "South"]);
    expect(names.map((e) => e.getAttribute("font-size"))).toEqual(["12", "12", "12"]);
  });

  it("names a branch of a horizontal tree on the side its link does not come from", () => {
    const { svg } = draw(treeDriver, {
      orientation: "horizontal",
      data: { label: "Root", children: [
        { label: "Upper", children: [{ label: "a", value: 1 }, { label: "b", value: 1 }] },
        { label: "Lower", children: [{ label: "c", value: 1 }, { label: "d", value: 1 }] },
      ] },
    }, 640, 300);
    const label = (name: string) => Number(texts(svg, "axylo-label").find((e) => e.textContent === name)!.getAttribute("y"));
    const dots = svg.all((e) => e.tagName === "circle");
    // Depth first: Root, Upper, a, b, Lower, c, d.
    const [root, upper, , , lower] = dots.map((e) => Number(e.getAttribute("cy")));
    // The root is in the middle: its links reach the upper branch from below and the lower branch from above.
    expect(upper).toBeLessThan(root!);
    expect(lower).toBeGreaterThan(root!);
    expect(label("Upper")).toBeLessThan(upper!);
    expect(label("Lower")).toBeGreaterThan(lower! + 11); // Its baseline: 11 px of text above it.
  });

  it("leaves out the gauge number under the needle and keeps the others", () => {
    const at = (value: number) =>
      texts(draw(gaugeDriver, { value, min: 0, max: 100 }, 360, 280).svg, "axylo-tick").map((e) => e.textContent);
    expect(at(50)).toEqual(["0", "20", "40", "60", "80", "100"]);
    expect(at(60)).toEqual(["0", "20", "40", "80", "100"]);
    expect(at(0)).toContain("0");
  });

  it("marks every observation of a short line beside bars", () => {
    const x = [1, 2, 3, 4, 5, 6];
    const { svg } = draw(cartesianDriver, { layers: [{ kind: "line", x, y: [2, 3, 2, 4, 5, 6] }] }, 300, 240);
    const d = svg.all((e) => !!e.getAttribute("class")?.includes("axylo-cartesian-marker")).map((e) => e.getAttribute("d")).join("");
    expect(d.match(/M/g)).toHaveLength(x.length);
  });

  it("cuts a trimmed violin at its samples", () => {
    const series = [{ name: "Free", values: [2, 3, 3, 4, 5, 8, 14] }];
    const open = draw(violinDriver, { series }, 400, 300).state;
    const trimmed = draw(violinDriver, { series, trim: true }, 400, 300);
    expect(open.yDomain[0]).toBeLessThan(0);
    expect(trimmed.state.yDomain[0]).toBeGreaterThanOrEqual(0);
    expect(trimmed.state.yDomain[1]).toBeGreaterThanOrEqual(14);
    // The outline spans exactly the pixels between the smallest and the largest sample.
    const { plot, yDomain: [lo, hi] } = trimmed.state;
    const px = (v: number) => plot!.top + plot!.height * (1 - (v - lo) / (hi - lo));
    const shape = trimmed.svg.all((e) => !!e.getAttribute("class")?.includes("axylo-violin-density"))[0]!;
    const ys = [...shape.getAttribute("d")!.matchAll(/,(-?[\d.]+)/g)].map((m) => Number(m[1]));
    expect(Math.max(...ys)).toBeCloseTo(px(2), 0);
    expect(Math.min(...ys)).toBeCloseTo(px(14), 0);
  });

  it("keeps a large total in a donut clear of the subtitle under it", () => {
    const data = [{ label: "A", value: 60_000 }, { label: "B", value: 40_000 }];
    const size = (centerLabel: string | { value: string; subtitle: string }) =>
      Number(texts(draw(donutDriver, { data, centerLabel }, 640, 480).svg, "axylo-value")[0]!.getAttribute("font-size"));
    // 18 px separate the middle of the value from the top of the subtitle, and a comma reaches 0.53 em below the middle.
    expect(0.53 * size({ value: "100,000", subtitle: "sessions" })).toBeLessThan(18);
    expect(size("100,000")).toBeGreaterThan(size({ value: "100,000", subtitle: "sessions" }));
  });

  it("keeps the long numbers at the sides of a gauge off their ticks", () => {
    const { svg } = draw(gaugeDriver, { value: 99.62, min: 98, max: 100 }, 400, 360);
    const [side] = texts(svg, "axylo-tick").filter((e) => e.textContent === "98.4");
    const ends = svg.all((e) => e.getAttribute("class") === "axylo-gauge-ticks-major")[0]!.getAttribute("d")!
      .split("M").slice(1).map((d) => d.split("L")[1]!.split(",").map(Number) as [number, number]);
    // The second major tick, at 98.4, points at its number from the left. Digits are about 0.55 em wide.
    const left = Number(side!.getAttribute("x")) - (4 * 0.55 * Number(side!.getAttribute("font-size"))) / 2;
    expect(left - ends[1]![0]).toBeGreaterThan(2);
  });
});
