import { afterAll, afterEach, beforeAll, beforeEach, expect, it } from "vitest";
import { chromium, type Browser, type Page } from "playwright-core";
import { build } from "esbuild";

declare const Axylo: typeof import("../../src/index") & typeof import("../../src/features/brush");
let browser: Browser, page: Page, bundle: string;

beforeAll(async () => {
  const result = await build({
    stdin: { contents: 'export * from "axylo"; export { brush } from "axylo/features/brush";', resolveDir: process.cwd() },
    logOverride: { "ignored-bare-import": "silent" }, bundle: true, globalName: "Axylo", format: "iife", write: false, tsconfigRaw: {},
  });
  bundle = result.outputFiles[0]!.text;
  browser = await chromium.launch({ channel: "chrome" });
});
beforeEach(async () => {
  page = await browser.newPage({ hasTouch: true, locale: "en-US" });
  await page.setContent('<button>Outside</button><div id="chart" style="width:540px;height:320px"></div>');
  await page.addStyleTag({ path: "packages/axylo/dist/axylo.css" });
  await page.addScriptTag({ content: bundle });
});
afterEach(() => page?.close());
afterAll(() => browser?.close());

it("commits both accessible names and the focused reading before opening a single-page table", async () => {
  const result = await page.evaluate(async () => {
    const host = document.querySelector<HTMLElement>("#chart")!;
    const data = (y: number) => ({ x: [1, 2, 3], series: [{ values: [10, y, 30] }] });
    const chart = Axylo.line(host, { data: data(20), label: "Before" });
    await chart.ready;
    let selected = "";
    chart.on("select", detail => { selected = (detail as { text: string }).text; });
    chart.focus(1);
    chart.update({ data: data(42), label: "Revenue", unit: "$" });
    await new Promise(requestAnimationFrame);
    await new Promise(requestAnimationFrame);
    const svg = host.querySelector(".axylo-svg")!;
    svg.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" }));
    const live = host.querySelector("[aria-live]")!.textContent;
    const tip = host.querySelector(".axylo-tooltip")?.textContent;
    chart.openTable();
    return { selected, live, tip, reading: chart.readout()?.text };
  });
  expect(result.selected).toContain("$42");
  expect(result.tip).toContain("$42");
  expect(result.live).toBe(result.selected);
  expect(result.reading).toBe(result.selected);
  for (const selector of ["figure", ".axylo-svg"])
    expect(await page.locator(selector).getAttribute("aria-label")).toBe("Revenue");
  expect(await page.locator("caption").textContent()).toBe("Revenue");
  expect(await page.locator(".axylo-svg[inert]").count()).toBe(1);
  expect(await page.locator(".axylo-pager button:visible").allTextContents()).toEqual(["Close"]);
  await page.keyboard.press("Shift+Tab");
  expect(await page.locator(".axylo-svg:focus").count()).toBe(0);
  await page.getByText("Close").click();
  expect(await page.locator(".axylo-svg:focus:not([inert])").count()).toBe(1);
});

it("tracks the selected key and reconciles the replacement point on eviction", async () => {
  const readings = await page.evaluate(async () => {
    const host = document.querySelector<HTMLElement>("#chart")!;
    const chart = Axylo.line(host, {
      data: { x: [0], series: [{ values: [10] }] }, yDomain: [0, 100],
    }, { features: [Axylo.tooltip(), Axylo.stream({ keep: 3 })] });
    await chart.ready;
    let selected = "";
    chart.on("select", detail => { selected = (detail as { text: string }).text; });
    const read = async () => {
      await new Promise(requestAnimationFrame);
      await new Promise(requestAnimationFrame);
      const live = host.querySelector("[aria-live]")!.textContent;
      const tip = host.querySelector(".axylo-tooltip")?.textContent;
      host.querySelector(".axylo-svg")!.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" }));
      return { selected, live, tip, reading: chart.readout()?.text };
    };
    chart.stream.appendBatch([0, 1, 2], [[10, 20, 30]]);
    await new Promise(requestAnimationFrame);
    chart.focus(1);
    const results = [await read()];
    for (const x of [3, 4]) {
      chart.stream.append(x, 10 * (x + 1));
      results.push(await read());
    }
    return results;
  });
  readings.forEach(({ selected, live, tip, reading }, i) => {
    const value = i < 2 ? "20" : "30";
    expect(selected).toContain(value);
    expect(live).toBe(selected);
    expect(tip).toContain(value);
    expect(reading).toBe(selected);
  });
});

it("retains touch readings through pointerleave and separates brushes from clicks", async () => {
  await page.evaluate(async () => {
    await Axylo.line(document.querySelector<HTMLElement>("#chart")!, {
      data: { x: [0, 1, 2], series: [{ values: [2, 8, 4] }] },
    }, { features: [Axylo.tooltip(), Axylo.brush()] }).ready;
  });
  await page.touchscreen.tap(278, 156);
  const tip = page.locator(".axylo-tooltip");
  await tip.waitFor({ state: "visible", timeout: 2000 });
  expect(await page.locator(".axylo-pinned").count()).toBe(1);
  expect(await page.locator(".axylo-svg").evaluate(el => getComputedStyle(el).outlineStyle)).toBe("none");
  await page.getByText("Outside").tap();
  expect(await tip.isVisible()).toBe(false);
  await page.mouse.move(110, 125);
  await page.mouse.down();
  await page.mouse.move(400, 180, { steps: 4 });
  await page.mouse.up();
  expect(await page.locator(".axylo-pinned").count()).toBe(0);
  await page.mouse.click(250, 150);
  expect(await page.locator(".axylo-pinned").count()).toBe(1);
});

for (const forced of [false, true]) {
  it("keeps a scrollable legend and matching strokes with forced colors " + forced, async () => {
    if (forced) await page.emulateMedia({ forcedColors: "active" });
    const metrics = await page.evaluate(async () => {
      const host = document.querySelector<HTMLElement>("#chart")!;
      host.style.cssText = "width:280px;height:240px";
      const series = Array.from({ length: 12 }, (_, i) => ({ name: "Subscription " + i, values: [i, i + 2] }));
      await Axylo.line(host, { data: { x: [1, 2], series } }).ready;
      await new Promise(requestAnimationFrame);
      const legend = host.querySelector<HTMLElement>(".axylo-legend")!;
      const dash = (el: Element | null) => el?.getAttribute("stroke-dasharray") ?? null;
      return {
        stage: host.querySelector(".axylo-stage")!.clientHeight,
        scroll: legend.scrollHeight > legend.clientHeight,
        font: getComputedStyle(legend.querySelector("button")!).fontSize,
        lines: Array.from(host.querySelectorAll(".axylo-line"), dash),
        swatches: Array.from(legend.querySelectorAll("button"), b => dash(b.querySelector("[stroke-dasharray]"))),
      };
    });
    expect(metrics.stage).toBeGreaterThanOrEqual(120);
    expect(metrics.scroll).toBe(true);
    expect(metrics.font).toBe("12px");
    expect(metrics.swatches).toEqual(metrics.lines);
    expect(new Set(metrics.lines.slice(8)).size).toBe(4);
    if (forced) expect(new Set(metrics.lines).size).toBe(12);
  });
}

it("separates the corner tick, title and direct labels", async () => {
  const metrics = await page.evaluate(async () => {
    const host = document.querySelector<HTMLElement>("#chart")!;
    const d = Date.UTC(2026, 11, 3);
    const series = [{ name: "Alpha", values: [5000, 7000] }, { name: "Beta", values: [6000, 5500] }];
    await Axylo.line(host, { data: { x: [d, d + 864e5], series },
      yDomain: [5000, 7000], time: true, unit: "€", xAxis: { label: "Reporting day" } }).ready;
    await new Promise(requestAnimationFrame);
    const boxes = (selector: string) => Array.from(host.querySelectorAll(selector), el => el.getBoundingClientRect());
    const ticks = boxes(".axylo-x text");
    const title = Array.from(host.querySelectorAll("text")).find(el => el.textContent === "Reporting day")!;
    return {
      corner: ticks[0]!.top - Math.max(...boxes(".axylo-y text").map(r => r.bottom)),
      title: title.getBoundingClientRect().top - ticks[0]!.bottom,
      legend: host.querySelector(".axylo-legend")!.clientHeight,
      labels: boxes(".axylo-ed-label").length,
    };
  });
  expect(metrics.corner).toBeGreaterThanOrEqual(0);
  expect(metrics.title).toBeGreaterThanOrEqual(0);
  expect(metrics.legend).toBe(0);
  expect(metrics.labels).toBe(2);
});

it("meets 4.5:1 for every direct label in both color schemes", async () => {
  const ratios = await page.evaluate(async () => {
    const host = document.querySelector<HTMLElement>("#chart")!;
    const series = Array.from({ length: 8 }, (_, i) => ({ name: "Group " + i, values: [i, i + 1] }));
    await Axylo.line(host, { data: { x: [1, 2], series } }).ready;
    const context = document.createElement("canvas").getContext("2d")!;
    const luminance = (paint: string) => {
      context.fillStyle = paint;
      context.fillRect(0, 0, 1, 1);
      const rgb = context.getImageData(0, 0, 1, 1).data;
      return [0.2126, 0.7152, 0.0722].reduce((sum, weight, i) => {
        const c = rgb[i]! / 255;
        return sum + weight * (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
      }, 0);
    };
    return ["light", "dark"].flatMap(scheme => {
      host.style.colorScheme = scheme;
      const bg = luminance(scheme === "dark" ? "#16181d" : "#ffffff");
      return Array.from(host.querySelectorAll(".axylo-ed-label"), el => {
        const ink = luminance(getComputedStyle(el).fill);
        return (Math.max(ink, bg) + 0.05) / (Math.min(ink, bg) + 0.05);
      });
    });
  });
  expect(ratios).toHaveLength(16);
  expect(Math.min(...ratios)).toBeGreaterThanOrEqual(4.5);
});

it("removes hidden contributions from the active bar tooltip", async () => {
  await page.evaluate(async () => {
    await Axylo.bar(document.querySelector<HTMLElement>("#chart")!, {
      categories: ["Q1"], mode: "stacked", yAxis: { format: v => "$" + v },
      series: [{ name: "Past", values: [100] }, { name: "New", values: [4] }, { name: "Renewed", values: [5] }],
    }).ready;
  });
  await page.locator(".axylo-legend button").first().click();
  await page.evaluate(() => new Promise(requestAnimationFrame));
  await page.mouse.move(260, 183);
  const tip = page.locator(".axylo-tooltip");
  await tip.waitFor({ state: "visible", timeout: 2000 });
  expect(await tip.innerText()).toContain("Total $9");
  expect(await tip.innerText()).not.toContain("Past");
});

it("keeps calendar and ring text inside the chart and leaves space between bullet numbers", async () => {
  const layouts = await page.evaluate(async () => {
    const host = document.querySelector<HTMLElement>("#chart")!;
    host.style.cssText = "width:320px;height:220px;font:16px Arial";
    const inspect = async (chart: { ready: Promise<void>; destroy(): void }, selector: string) => {
      await chart.ready;
      const bounds = host.getBoundingClientRect();
      const labels = Array.from(host.querySelectorAll(selector), el => {
        const { top, bottom, left, right } = el.getBoundingClientRect();
        return { text: el.textContent, left, right, inside: left >= bounds.left && right <= bounds.right &&
          top >= bounds.top && bottom <= bounds.bottom };
      });
      chart.destroy();
      return labels;
    };
    const calendar = await inspect(Axylo.calendar(host, { dates: ["2026-02-02"], values: [4],
      startDate: "2026-01-01", endDate: "2026-12-31" }), ".axylo-tick");
    const ring = await inspect(Axylo.polarBar(host, { categories: ["Customer experience team",
      "Research department", "Northwest region", "Marketing department"], values: [4, 6, 8, 2] }), ".axylo-axis-label");
    const bullet = await inspect(Axylo.bullet(host, { value: 3500, max: 10001 }), ".axylo-tick");
    const name = "Large enterprise manufacturing";
    const slope = await inspect(Axylo.slope(host, { columns: ["A", "B"],
      series: [{ name, values: [1, 3] }] }), ".axylo-label");
    const sankey = await inspect(Axylo.sankey(host, { links: [{ source: "Start", target: name, value: 8 }] }),
      ".axylo-node-label");
    return { calendar, ring, bullet, slope, sankey };
  });
  for (const labels of [layouts.calendar, layouts.ring, layouts.bullet]) {
    expect(labels.length).toBeGreaterThan(1);
    expect(labels.filter(label => !label.inside)).toEqual([]);
  }
  expect(layouts.bullet.every((l, i, a) => !i || l.left > a[i - 1]!.right)).toBe(true);
  for (const labels of [layouts.slope, layouts.sankey]) {
    const name = labels.find(l => l.text?.startsWith("La"))!.text!;
    expect(name.endsWith("…")).toBe(true);
    expect("Large enterprise manufacturing".startsWith(name.slice(0, -1))).toBe(true);
  }
});

it("places a tooltip clear of a snapped point away from the pointer", async () => {
  await page.evaluate(async () => {
    await Axylo.line(document.querySelector<HTMLElement>("#chart")!, {
      data: { x: [0, 1, 2], series: [{ name: "Revenue", values: [2, 5, 6] }] }, yDomain: [0, 10],
    }).ready;
  });
  const svg = page.locator(".axylo-svg");
  const point = await svg.evaluate(el => {
    const rect = el.getBoundingClientRect();
    const [x, y] = el.querySelector(".axylo-line")!.getAttribute("d")!.split("L")[1]!.split(",").map(Number);
    return { x: rect.x + x!, y: rect.y + y! };
  });
  await page.mouse.move(point.x - 55, point.y - 20);
  const tip = page.locator(".axylo-tooltip");
  await tip.waitFor({ state: "visible", timeout: 2000 });
  const rect = (await tip.boundingBox())!;
  expect(point.x < rect.x || point.x > rect.x + rect.width ||
    point.y < rect.y || point.y > rect.y + rect.height).toBe(true);
});
