// Pointer selection, custom tooltips and reset resilience, driven in Chrome against the built package.
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { chromium, type Browser, type Page } from "playwright-core";
import { build } from "esbuild";

declare const Axylo: typeof import("../../src/index") &
  typeof import("../../src/features/brush") &
  typeof import("../../src/features/interactive") &
  typeof import("../../src/features/chrome") & { base: typeof import("../../src/charts/line-base") };
declare const picked: unknown[];
let browser: Browser, page: Page, bundle: string;

beforeAll(async () => {
  const result = await build({
    stdin: {
      contents: `export * from "axylo"; export { brush } from "axylo/features/brush";
        export { interactive } from "axylo/features/interactive"; export { legend } from "axylo/features/chrome";
        export * as base from "axylo/charts/line-base";`,
      resolveDir: process.cwd(),
    },
    logOverride: { "ignored-bare-import": "silent" }, bundle: true, globalName: "Axylo", format: "iife", write: false, tsconfigRaw: {},
  });
  bundle = result.outputFiles[0]!.text;
  browser = await chromium.launch({ channel: "chrome" });
});
beforeEach(async () => {
  page = await browser.newPage({ hasTouch: true, locale: "en-US" });
  page.setDefaultTimeout(5000);
  await page.setContent('<div id="chart" style="width:540px;height:320px"></div>');
  await page.addStyleTag({ path: "packages/axylo/dist/axylo.css" });
  await page.addScriptTag({ content: `${bundle}; var picked = [];` });
});
afterEach(() => page?.close());
afterAll(() => browser?.close());

/** Client position of a datum, from the chart's own focus ring geometry. */
const centreOf = (selector: string) => page.locator(selector).evaluate((el) => {
  const box = el.getBoundingClientRect();
  return [box.x + box.width / 2, box.y + box.height / 2] as const;
});
const selections = () => page.evaluate(() => picked);

describe("click selection", () => {
  it("chooses the clicked bar each time, although the first click pinned the tooltip", async () => {
    await page.evaluate(async () => {
      const chart = Axylo.bar(document.querySelector<HTMLElement>("#chart")!, {
        categories: ["Q1", "Q2", "Q3"], series: [{ name: "New", values: [90, 78, 108] }],
      });
      chart.on("select", (detail) => picked.push([detail?.point.category, detail?.point.y]));
      await chart.ready;
    });
    const [left, , width] = await page.locator(".axylo-svg").evaluate((el) => {
      const b = el.getBoundingClientRect();
      return [b.x, b.y, b.width];
    }) as [number, number, number];
    for (const share of [0.25, 0.55, 0.85]) await page.mouse.click(left + width * share, 200);
    expect(await selections()).toEqual([["Q1", 90], ["Q2", 78], ["Q3", 108]]);
  });

  it("treats a one-pixel pan as a pan, and a later click without a pointer as Enter", async () => {
    await page.evaluate(async () => {
      const chart = Axylo.mount(document.querySelector<HTMLElement>("#chart")!, Axylo.lineDriver, {
        options: { data: { x: [1, 2, 3, 4, 5], series: [{ name: "A", values: [4, 7, 5, 8, 6] }] } },
        features: [Axylo.zoom()],
      });
      chart.on("select", (detail) => picked.push(detail?.point.x));
      await chart.ready;
      chart.zoom.setDomain([2, 4]);
      chart.focus(2);
    });
    await page.waitForTimeout(50);
    const [x, y] = await centreOf(".axylo-svg");
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 1, y);
    await page.mouse.up();
    expect(await selections()).toEqual([]);
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 1, y);
    await page.waitForTimeout(50);
    await page.mouse.move(x, y);
    await page.mouse.up();
    expect(await selections()).toEqual([]);
    await page.locator(".axylo-svg").evaluate((svg) => svg.dispatchEvent(new PointerEvent("click", { bubbles: true, detail: 0 })));
    expect(await selections()).toEqual([3]);
    await page.mouse.click(x, y);
    expect((await selections()).length).toBe(2);
  });

  it("still chooses when the view changes under a pointer that stays where it is", async () => {
    await page.evaluate(async () => {
      const chart = Axylo.mount(document.querySelector<HTMLElement>("#chart")!, Axylo.lineDriver, {
        options: { data: { x: [1, 2, 3, 4, 5], series: [{ name: "A", values: [5, 5, 5, 5, 5] }] }, yDomain: [0, 10] },
        features: [Axylo.zoom()],
      });
      chart.on("select", (detail) => picked.push(detail?.point.x));
      chart.on("view", () => { document.body.dataset.viewed = ""; });
      await chart.ready;
      document.querySelector(".axylo-svg")!.addEventListener("pointerdown", () => chart.zoom.setDomain([2, 4]));
      chart.focus(2);
    });
    const [x, y] = await page.locator("[data-axylo-transient]").first().evaluate((el) => {
      const box = el.getBoundingClientRect();
      return [box.x + box.width / 2, box.y + box.height / 2] as const;
    });
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.locator("body[data-viewed]").waitFor();
    await page.mouse.up();
    expect(await selections()).toEqual([3]);
  });

  it("ignores a click on a line chart without series", async () => {
    const problems: string[] = [];
    page.on("pageerror", (error) => problems.push(error.message));
    await page.evaluate(async () => {
      const chart = Axylo.base.line(document.querySelector<HTMLElement>("#chart")!, { data: { x: [1, 2], series: [] } });
      chart.on("select", (detail) => picked.push(detail));
      await chart.ready;
    });
    const [x, y] = await centreOf(".axylo-svg");
    await page.mouse.click(x, y);
    expect(await selections()).toEqual([]);
    expect(problems).toEqual([]);
  });

  it("keeps a saved hover detail about the data it was read from", async () => {
    await page.evaluate(async () => {
      const chart = Axylo.mount(document.querySelector<HTMLElement>("#chart")!, Axylo.lineDriver, {
        options: { data: { x: [1, 2, 3], series: [{ name: "A", values: [4, 4, 4] }, { name: "B", values: [5, 5, 5] }] } },
        features: [Axylo.tooltip()],
      });
      const seen: NonNullable<import("../../src/index").ChartEvents["hover"]>[] = [];
      chart.on("hover", (detail) => { if (detail) seen.push(detail); });
      await chart.ready;
      Object.assign(window, { later: () => {
        chart.update({ data: { x: [1, 2, 3], series: [{ name: "A", values: [900, 900, 900] }, { name: "B", values: [800, 800, 800] }] } });
        picked.push(seen[0]!.rows.map((row) => row.value));
      } });
    });
    const [x, y] = await centreOf(".axylo-svg");
    await page.mouse.move(x, y);
    await page.waitForTimeout(50);
    await page.evaluate(() => (window as unknown as { later(): void }).later());
    expect(await selections()).toEqual([["4", "5"]]);
  });

  for (const features of ["none", "tooltip"] as const)
    it(`gives a click and a tap the keyboard's reading with ${features}`, async () => {
      await page.evaluate(async (features) => {
        const chart = Axylo.mount(document.querySelector<HTMLElement>("#chart")!, Axylo.scatterDriver, {
          options: { series: [{ name: "A", x: [1, 2, 3], y: [10, 30, 20] }] },
          ...(features === "tooltip" && { features: [Axylo.tooltip()] }),
        });
        chart.on("select", (detail) => picked.push(detail));
        await chart.ready;
        chart.focus(1);
        document.querySelector(".axylo-svg")!.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" }));
      }, features);
      await page.waitForTimeout(50);
      const [x, y] = await centreOf('.axylo-overlay [d^="M"], .axylo-transient-svg [d^="M"]');
      await page.mouse.click(x, y);
      await page.touchscreen.tap(x, y);
      const [keyboard, click, tap] = await selections() as [unknown, unknown, unknown];
      expect(keyboard).toMatchObject({ index: 1, point: { pointIndex: 1, x: 2, y: 30 } });
      expect(click).toEqual(keyboard);
      expect(tap).toEqual(keyboard);
      // Far from every datum, a click chooses nothing.
      await page.mouse.click(x, y + 150);
      expect(await selections()).toHaveLength(3);
    });

  it("leaves drags, brushes and secondary buttons out", async () => {
    await page.evaluate(async () => {
      const chart = Axylo.line(document.querySelector<HTMLElement>("#chart")!, {
        data: { x: [0, 1, 2], series: [{ values: [2, 8, 4] }] },
      }, { features: [Axylo.tooltip(), Axylo.brush()] });
      chart.on("select", (detail) => picked.push(detail?.point.x));
      await chart.ready;
    });
    await page.mouse.move(110, 125);
    await page.mouse.down();
    await page.mouse.move(400, 180, { steps: 4 });
    await page.mouse.up();
    // A drag that returns to where it began is still a drag.
    await page.mouse.down();
    await page.mouse.move(200, 125, { steps: 3 });
    await page.mouse.move(400, 180, { steps: 3 });
    await page.mouse.up();
    await page.mouse.click(300, 150, { button: "right" });
    expect(await selections()).toEqual([]);
    await page.mouse.click(300, 150);
    expect(await selections()).toEqual([1]);
  });

  it("skips a series the legend hides", async () => {
    await page.evaluate(async () => {
      const chart = Axylo.line(document.querySelector<HTMLElement>("#chart")!, {
        data: { x: [0, 1, 2], series: [{ name: "Low", values: [1, 1, 1] }, { name: "High", values: [9, 9, 9] }] },
      }, { features: [Axylo.tooltip(), Axylo.legend()] });
      chart.on("select", (detail) => picked.push(detail?.point.seriesName));
      await chart.ready;
    });
    const at = await page.locator('[data-series="1"].axylo-line, .axylo-line[data-series="1"], [data-series="1"]').first()
      .evaluate((el) => { const b = el.getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2] as const; });
    await page.mouse.click(...at);
    await page.getByRole("button", { name: "High" }).click();
    await page.mouse.click(...at);
    expect(await selections()).toEqual(["High", "Low"]);
  });

  it("works in the feature-free line entry", async () => {
    await page.evaluate(async () => {
      const chart = Axylo.base.line(document.querySelector<HTMLElement>("#chart")!, {
        data: { x: [0, 1, 2], series: [{ name: "Low", values: [1, 1, 1] }, { name: "High", values: [9, 9, 9] }] },
      });
      chart.on("select", (detail) => picked.push(detail?.text));
      await chart.ready;
    });
    await page.mouse.click(300, 40);
    await page.mouse.move(300, 40);
    await page.mouse.down();
    await page.mouse.move(420, 40);
    await page.mouse.up();
    expect(await selections()).toEqual(["High, 1: 9"]);
  });
});

describe("custom tooltips", () => {
  it("keeps the whole hover detail with render: false and draws nothing", async () => {
    const detail = await page.evaluate(async () => {
      const chart = Axylo.mount(document.querySelector<HTMLElement>("#chart")!, Axylo.lineDriver, {
        // Unsorted on purpose: the source position is not the drawn rank.
        options: { data: { x: [3, 1, 2], series: [{ name: "API", values: [30, 10, 20] }, { name: "DB", values: [3, 1, 2] }] } },
        features: [Axylo.tooltip({ render: false })],
      });
      let last: unknown;
      chart.on("hover", (hover) => { if (hover) last = { ...hover }; picked.push(hover === null); });
      await chart.ready;
      const box = document.querySelector(".axylo-svg")!.getBoundingClientRect();
      const move = (x: number) => document.querySelector(".axylo-svg")!.dispatchEvent(
        new PointerEvent("pointermove", { clientX: box.x + x, clientY: box.y + 60, bubbles: true }));
      move(530);
      await new Promise(requestAnimationFrame);
      return JSON.parse(JSON.stringify(last));
    });
    expect(detail).toMatchObject({
      seriesIndex: 0, sourceIndex: 0, header: "3",
      point: { seriesName: "API", x: 3, y: 30 },
      rows: [{ name: "API", value: "30", seriesIndex: 0 }, { name: "DB", value: "3", seriesIndex: 1 }],
    });
    expect(detail.anchor).toEqual({ x: detail.fx, y: detail.fy });
    expect(await page.locator(".axylo-tooltip").count()).toBe(0);
    // A click selects but does not freeze a tooltip the page draws.
    await page.mouse.click(300, 100);
    expect(await page.locator(".axylo-pinned").count()).toBe(0);
    await page.mouse.move(700, 500);
    expect((await selections()).at(-1)).toBe(true);
  });

  it("draws custom contents in the positioned element, redraws them per datum and closes them", async () => {
    await page.evaluate(async () => {
      await Axylo.mount(document.querySelector<HTMLElement>("#chart")!, Axylo.lineDriver, {
        options: { data: { x: [1, 2, 3], series: [{ name: "API", values: [10, 20, 30] }, { name: "DB", values: [1, 2, 3] }] } },
        features: Axylo.interactive({ tooltip: { render(element, hover) {
          picked.push(hover?.sourceIndex ?? null);
          element.textContent = hover && `${hover.header}/${hover.rows.map((r) => r.value).join("+")}`;
        } } }),
      }).ready;
    });
    const tip = page.locator(".axylo-tooltip");
    await page.mouse.move(90, 100);
    await tip.waitFor({ state: "visible" });
    expect(await tip.textContent()).toBe("1/10+1");
    expect(await tip.evaluate((el) => { const s = getComputedStyle(el); return [s.padding, s.borderWidth, s.boxShadow]; }))
      .toEqual(["0px", "0px", "none"]);
    // Moving within one datum redraws nothing.
    await page.mouse.move(92, 101);
    expect(await selections()).toEqual([0]);
    await page.mouse.move(520, 100);
    expect(await tip.textContent()).toBe("3/30+3");
    await page.mouse.move(700, 500);
    expect(await tip.isVisible()).toBe(false);
    expect(await selections()).toEqual([0, 2, null]);
  });

  it("passes the datum to the text option", async () => {
    await page.evaluate(async () => {
      await Axylo.mount(document.querySelector<HTMLElement>("#chart")!, Axylo.barDriver, {
        options: { categories: ["NL", "DE"], series: [{ name: "A", values: [1, 2] }, { name: "B", values: [3, 4] }] },
        features: [Axylo.tooltip<import("../../src/index").BarPoint>({
          text: (_, { point, sourceIndex, rows }) => `${point.category} #${sourceIndex} of ${rows.length}`,
        })],
      }).ready;
    });
    await page.mouse.move(450, 200);
    expect(await page.locator(".axylo-tooltip").textContent()).toBe("DE #1 of 2");
  });
});

it("keeps tooltip and legend boxes under a reset in a later cascade layer", async () => {
  await page.addStyleTag({ content: "@layer base{*,::before,::after{margin:0;padding:0;border:0 solid}}*{padding:0}" });
  await page.evaluate(async () => {
    await Axylo.line(document.querySelector<HTMLElement>("#chart")!, {
      data: { x: [1, 2, 3], series: [{ name: "A", values: [1, 2, 3] }, { name: "B", values: [3, 2, 1] }] },
    }, { features: [Axylo.tooltip(), Axylo.legend()] }).ready;
  });
  await page.mouse.move(300, 100);
  const boxOf = (selector: string) => page.locator(selector).first().evaluate((el) => {
    const s = getComputedStyle(el);
    return [s.padding, s.borderTopWidth];
  });
  expect(await boxOf(".axylo-tooltip")).toEqual(["8px 10px", "1px"]);
  expect(await boxOf(".axylo-legend button")).toEqual(["2px 7px", "1px"]);
  // The page's own class rule still wins.
  await page.addStyleTag({ content: ".axylo-tooltip{padding:3px}" });
  expect((await boxOf(".axylo-tooltip"))[0]).toBe("3px");
});
