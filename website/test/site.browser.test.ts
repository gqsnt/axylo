/**
 * Every page of the website loads without errors, fits a phone, and has no accessibility violation axe-core can find.
 * The charts inside example frames are checked by examples.browser.test.ts.
 */
import fs from "node:fs";
import { createRequire } from "node:module";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { diagnostics } from "../data/diagnostics.mjs";
import { pages } from "../data/nav.mjs";
import { startSite } from "./support";

const axe = fs.readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");
let site: Awaited<ReturnType<typeof startSite>>;

beforeAll(async () => { site = await startSite(); });
afterAll(async () => { await site?.close(); });

const all = [
  "index.html", "gallery/index.html", "benchmarks/index.html",
  ...pages.map((p) => `docs/${p.page}.html`),
  ...diagnostics.map((d) => `docs/diagnostics/${d.code}.html`),
];

async function open(file: string, options: { width: number; colorScheme: "light" | "dark" }) {
  const context = await site.browser.newContext({ viewport: { width: options.width, height: 900 }, colorScheme: options.colorScheme, locale: "en-US", bypassCSP: true });
  const page = await context.newPage();
  const errors: string[] = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (r) => { if (r.status() >= 400) errors.push(`HTTP ${r.status()} ${r.url()}`); });
  await page.goto(site.url(file));
  return { page, errors, close: () => context.close() };
}

describe.concurrent("pages", () => {
  it.each(all)("%s", async (file) => {
    for (const options of [{ width: 320, colorScheme: "dark" }, { width: 1280, colorScheme: "light" }] as const) {
      const { page, errors, close } = await open(file, options);
      const titles = await page.evaluate(() => [...document.querySelectorAll("iframe")].map((f) => f.title));
      expect(titles.every((title) => title.startsWith("Live example: "))).toBe(true);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${options.width} px scrolls sideways`).toBeLessThanOrEqual(0);
      await page.addScriptTag({ content: axe });
      const violations = await page.evaluate(async () => {
        const { axe } = window as unknown as { axe: { run(context: unknown, options: unknown): Promise<{ violations: { id: string; nodes: { target: string[] }[] }[] }> } };
        const result = await axe.run({ exclude: [["iframe"]] }, { iframes: false, resultTypes: ["violations"] });
        return result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).slice(0, 3).join(", ")}`);
      });
      expect(violations, `${options.width} px, ${options.colorScheme}`).toEqual([]);
      expect(errors).toEqual([]);
      await close();
    }
  });
});

it("draws every chart of the gallery under its own Content Security Policy", async () => {
  const context = await site.browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();
  const errors: string[] = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(site.url("gallery/index.html"));
  const charts = page.locator("[data-example]");
  for (let i = 0; i < await charts.count(); i++) {
    await charts.nth(i).scrollIntoViewIfNeeded();
    await charts.nth(i).locator("svg.axylo-svg > *").first().waitFor({ state: "attached" });
  }
  expect(errors).toEqual([]);
  await context.close();
});

it("runs the demos of the home page", async () => {
  const { page, errors, close } = await open("index.html", { width: 1280, colorScheme: "light" });
  await page.click("#table");
  await page.locator("#chart table").waitFor();
  await page.locator("#steps").scrollIntoViewIfNeeded();
  for (const step of ["read", "explore", "follow", "draw"]) {
    await page.click(`#steps button[value=${step}]`);
    await page.locator("#step-chart .axylo-line").first().waitFor();
    expect(await page.locator("[data-step]:visible").getAttribute("data-step")).toBe(step);
  }
  await page.locator("#live").scrollIntoViewIfNeeded();
  await page.click("#samples button[value='1000000']");
  await page.locator("#dense figure[aria-label*='1,000,000'] .axylo-line").waitFor({ timeout: 15_000 });
  const line = page.locator("#requests .axylo-line").first();
  const before = await line.evaluate((e) => e.closest("svg")!.innerHTML);
  await page.waitForFunction((html) => document.querySelector("#requests svg.axylo-svg")!.innerHTML !== html, before);
  await page.click("#theme");
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).colorScheme)).toBe("dark");
  expect(errors).toEqual([]);
  await close();
});

it("gives only tables of three or more columns a minimum width", async () => {
  const { page, close } = await open("docs/line.html", { width: 320, colorScheme: "light" });
  const widths = await page.evaluate(() => {
    const table = (columns: number) => {
      const region = document.createElement("div");
      region.className = "table-scroll";
      region.innerHTML = `<table><thead><tr>${"<th>a</th>".repeat(columns)}</tr></thead></table>`;
      document.querySelector("article")!.append(region);
      return region.scrollWidth > region.clientWidth;
    };
    return [table(2), table(3)];
  });
  expect(widths).toEqual([false, true]);
  await close();
});
