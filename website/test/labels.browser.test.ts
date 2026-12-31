/**
 * No label of a live example runs into another or out of its chart: every example at the width of a documentation page
 * and of a phone, and the gallery on a desktop and on a phone.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Page } from "playwright-core";
import { listExamples } from "../lib/examples.mjs";
import { startSite } from "./support";

let site: Awaited<ReturnType<typeof startSite>>;
beforeAll(async () => { site = await startSite(); });
afterAll(async () => { await site?.close(); });

/** The labels that collide or are cut off, in words. Runs in the page. */
function collisions(): string[] {
  // A box of text has room above and below its letters, in proportion to their size, so boxes may share some of that.
  const SIDEWAYS = 0.5;
  const UPRIGHT = 0.25;
  const EDGE = 1.5;
  const shown = (element: Element) => {
    for (let at: Element | null = element; at; at = at.parentElement) {
      const style = getComputedStyle(at);
      if (style.display === "none" || style.visibility === "hidden" || Number(style.opacity) === 0) return false;
    }
    return true;
  };
  const found: string[] = [];
  for (const svg of document.querySelectorAll("svg.axylo-svg, svg.axylo-compact")) {
    const frame = svg.getBoundingClientRect();
    const chart = svg.closest("[id]")?.id;
    const labels = [...svg.querySelectorAll("text")].filter((text) => text.textContent!.trim() && shown(text)).map((text) => ({
      text: text.textContent!.trim(), box: text.getBoundingClientRect(), size: parseFloat(getComputedStyle(text).fontSize),
      // The upright box of a turned label is larger than the label.
      turned: [text, text.parentElement!].some((e) => e.getAttribute("transform")?.includes("rotate")),
    })).filter(({ box }) => box.width > 0);
    labels.forEach((a, i) => {
      if (Math.max(frame.left - a.box.left, a.box.right - frame.right, frame.top - a.box.top, a.box.bottom - frame.bottom) > EDGE) found.push(`${chart}: "${a.text}" is cut off`);
      for (const b of labels.slice(i + 1)) {
        if (a.turned || b.turned) continue;
        const width = Math.min(a.box.right, b.box.right) - Math.max(a.box.left, b.box.left);
        const height = Math.min(a.box.bottom, b.box.bottom) - Math.max(a.box.top, b.box.top);
        if (width > SIDEWAYS && height > UPRIGHT * Math.max(a.size, b.size)) found.push(`${chart}: "${a.text}" and "${b.text}" overlap by ${width.toFixed(1)} × ${height.toFixed(1)} px`);
      }
    });
  }
  return found;
}

async function withPage<T>(file: string, width: number, read: (page: Page) => Promise<T>) {
  const context = await site.browser.newContext({ viewport: { width, height: 800 }, locale: "en-US", reducedMotion: "reduce" });
  try {
    const page = await context.newPage();
    await page.goto(site.url(file));
    return await read(page);
  } finally { await context.close(); }
}

/** Charts draw on the frame after they are measured. */
const settle = (page: Page) => page.evaluate(() => new Promise((resolve) => { requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(resolve))); }));

describe.concurrent("examples", () => {
  it.each(listExamples().filter((example) => !example.noMarks).map((example) => example.name))("%s", async (name) => {
    for (const width of [742, 348]) {
      const found = await withPage(`docs/examples/${name}.html`, width, async (page) => {
        await page.locator("svg.axylo-svg, svg.axylo-compact, .axylo-figure").first().waitFor({ state: "attached" });
        await settle(page);
        return page.evaluate(collisions);
      });
      expect(found, `${width} px`).toEqual([]);
    }
  });
});

it.each([1440, 390])("gallery at %i px", async (width) => {
  const found = await withPage("gallery/index.html", width, async (page) => {
    const charts = page.locator("[data-example]");
    for (let i = 0; i < await charts.count(); i++) {
      await charts.nth(i).scrollIntoViewIfNeeded();
      await charts.nth(i).locator("svg > *").first().waitFor({ state: "attached" });
    }
    await settle(page);
    return page.evaluate(collisions);
  });
  expect(found).toEqual([]);
});

it("notices labels that overlap or are cut off", async () => {
  const found = await withPage("docs/examples/pie-basic.html", 742, async (page) => {
    await page.setContent('<div id="chart"><svg class="axylo-svg" width="200" height="60"><text x="20" y="30">Revenue</text><text x="50" y="32">Costs</text><text x="180" y="50">Profit</text><text x="20" y="55" visibility="hidden">Hidden</text></svg></div>');
    return page.evaluate(collisions);
  });
  expect(found).toEqual([expect.stringMatching(/^chart: "Revenue" and "Costs" overlap by /), 'chart: "Profit" is cut off']);
});
