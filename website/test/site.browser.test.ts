/**
 * Every page of the website loads without errors, fits a phone, and has no accessibility violation axe-core can find.
 * The charts inside example frames are checked by examples.browser.test.ts.
 */
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { diagnostics } from "../data/diagnostics.mjs";
import { pages } from "../data/nav.mjs";
import { startSite } from "./support";

const axe = fs.readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");
let site: Awaited<ReturnType<typeof startSite>>;

beforeAll(async () => { site = await startSite(); });
afterAll(async () => { await site?.close(); });

const all = [
  "index.html", "gallery/index.html", "benchmarks/index.html", "404.html",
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
    await charts.nth(i).locator("svg.axylo-svg > *, svg.axylo-compact > *").first().waitFor({ state: "attached" });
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

it("zooms the live charts of the home page only with a modifier, and resets them", async () => {
  const { page, errors, close } = await open("index.html", { width: 1280, colorScheme: "light" });
  await page.locator("#live").scrollIntoViewIfNeeded();
  const plot = page.locator("#dense svg.axylo-svg");
  await plot.locator(".axylo-line").first().waitFor();
  await plot.hover();
  const ticks = () => plot.locator(".axylo-axis").allTextContents();
  const whole = await ticks();
  const top = await page.evaluate(() => scrollY);
  await page.mouse.wheel(0, 120);
  await page.waitForFunction((from) => scrollY > from, top);
  expect(await ticks()).toEqual(whole);
  await plot.hover();
  await page.keyboard.down("Control");
  await page.mouse.wheel(0, -400);
  await page.keyboard.up("Control");
  await expect.poll(ticks).not.toEqual(whole);
  await page.click("#reset-dense");
  await expect.poll(ticks).toEqual(whole);
  expect(errors).toEqual([]);
  await close();
});

it("finds pages, options and codes with the keyboard", async () => {
  const { page, errors, close } = await open("docs/index.html", { width: 1280, colorScheme: "light" });
  const input = page.locator("dialog.search input");
  const first = page.locator("dialog.search li").first();
  await page.keyboard.press("/");
  await first.waitFor();
  await page.addScriptTag({ content: axe });
  const violations = await page.evaluate(async () => {
    const { axe } = window as unknown as { axe: { run(context: string, options: unknown): Promise<{ violations: { id: string }[] }> } };
    return (await axe.run("dialog.search", { resultTypes: ["violations"] })).violations.map((v) => v.id);
  });
  expect(violations).toEqual([]);
  await input.fill("sankey");
  await expect.poll(() => first.textContent()).toMatch(/^ChartSankey/);
  await input.fill("ax131");
  await expect.poll(() => first.textContent()).toMatch(/^CodeAX131/);
  await input.fill("no such thing");
  await page.locator("dialog.search .search-empty:visible").waitFor();
  await page.keyboard.press("Escape");
  await page.locator("dialog.search").waitFor({ state: "hidden" });
  await page.keyboard.press("Control+k");
  await input.fill("bar orientation");
  await expect.poll(() => first.textContent()).toContain("BarOptions");
  await input.fill("domain");
  await expect.poll(() => page.locator("dialog.search li").count()).toBeGreaterThan(5);
  await page.keyboard.press("ArrowDown");
  expect(await input.getAttribute("aria-activedescendant")).toBe("search-1");
  await page.keyboard.press("ArrowUp");
  expect(await input.getAttribute("aria-activedescendant")).toBe("search-0");
  await input.fill("bar orientation");
  await expect.poll(() => first.textContent()).toContain("BarOptions");
  await page.keyboard.press("Enter");
  await page.waitForURL("**/docs/bar.html#BarOptions.orientation");
  expect(errors).toEqual([]);
  await close();
});

it("answers every search entry with an address that exists", () => {
  const index = JSON.parse(fs.readFileSync(path.join(site.outDir, "search-index.json"), "utf8")) as [string, string, string, string, string][];
  const ids = new Map<string, Set<string>>();
  const missing = index.filter(([, , url]) => {
    const [file, hash] = url.split("#") as [string, string?];
    if (!ids.has(file)) ids.set(file, new Set([...fs.readFileSync(path.join(site.outDir, file), "utf8").matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]!)));
    return hash !== undefined && !ids.get(file)!.has(hash);
  });
  expect(missing).toEqual([]);
  expect(index.filter(([kind]) => kind === "Chart")).toHaveLength(33);
  expect(index.filter(([kind]) => kind === "Code")).toHaveLength(49);
  expect(new Set(index.filter(([kind]) => kind === "Option").map(([, , url]) => url)).size).toBeGreaterThan(500);
  expect(index.some(([kind, title]) => kind === "Function" && title === "zoom()")).toBe(true);
});

it("remembers the framework, copies the code shown and follows the menu", async () => {
  const context = await site.browser.newContext({ viewport: { width: 1280, height: 900 }, permissions: ["clipboard-read", "clipboard-write"] });
  const page = await context.newPage();
  await page.goto(site.url("docs/pie.html"));
  await page.getByRole("tab", { name: "Vanilla" }).focus();
  await page.keyboard.press("ArrowRight");
  expect(await page.getByRole("tab", { name: "React" }).getAttribute("aria-selected")).toBe("true");
  await page.goto(site.url("docs/graph.html"));
  const panel = page.getByRole("tabpanel", { name: "React" });
  await panel.hover();
  await panel.getByRole("button", { name: "Copy code" }).click();
  const expectedCode = ((await panel.locator("code").textContent()) ?? "").replace(/\r\n/g, "\n");
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText()).then((t) => t.replace(/\r\n/g, "\n"))).toBe(expectedCode);
  const link = page.locator(".nav-side a[aria-current=page]");
  const box = (await link.boundingBox())!;
  expect(box.y).toBeGreaterThan(60);
  expect(box.y + box.height).toBeLessThan(900);
  await context.close();
});

it("filters the gallery and keeps the choice in the address", async () => {
  const { page, errors, close } = await open("gallery/index.html", { width: 1280, colorScheme: "light" });
  const cards = page.locator(".card:visible h3");
  expect(await cards.count()).toBe(33);
  await page.getByRole("button", { name: /^Hierarchy/ }).click();
  expect(await cards.allTextContents()).toEqual(["Treemap", "Sunburst", "Tree"]);
  expect(await page.locator(".gallery:visible").count()).toBe(1);
  await page.reload();
  expect(await cards.count()).toBe(3);
  expect(errors).toEqual([]);
  await close();
});

it("answers an unknown address with a page whose links work", async () => {
  const context = await site.browser.newContext();
  const page = await context.newPage();
  const response = await page.goto(site.url("axylo/docs/no-such-page.html"));
  expect(response!.status()).toBe(404);
  await page.getByRole("link", { name: "Documentation" }).click();
  await page.waitForURL("**/axylo/docs/index.html");
  expect(await page.locator("h1").textContent()).toContain("Introduction");
  await context.close();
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
