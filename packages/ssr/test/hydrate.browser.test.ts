// Server markup parsed and adopted by Chrome, against the built packages.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { build } from "esbuild";
import { chromium, type Browser } from "playwright-core";

declare const Kit: typeof import("axylo/charts/line") &
  typeof import("axylo/charts/bar") &
  typeof import("axylo/charts/treemap") &
  typeof import("../src/client") &
  typeof import("../src/index");
let browser: Browser, bundle: string;

beforeAll(async () => {
  const result = await build({
    stdin: {
      contents: `export * from "axylo/charts/line"; export * from "axylo/charts/bar";
        export * from "axylo/charts/treemap"; export * from "@axylo/ssr"; export * from "@axylo/ssr/client";`,
      resolveDir: process.cwd(),
    },
    logOverride: { "ignored-bare-import": "silent" }, bundle: true, globalName: "Kit", format: "iife", write: false, tsconfigRaw: {},
  });
  bundle = result.outputFiles[0]!.text;
  browser = await chromium.launch({ channel: "chrome" });
});
afterAll(() => browser?.close());

describe.each(["line", "bar", "treemap"] as const)("a hydrated %s chart", (kind) => {
  it.each([undefined, false])("keeps the server's elements with focusable: %s", async (focusable) => {
    const page = await browser.newPage({ locale: "en-US" });
    page.setDefaultTimeout(5000);
    try {
      await page.setContent('<!doctype html><html lang="en"><body><div id="chart"></div><button>After</button></body></html>');
      await page.addStyleTag({ path: "packages/axylo/dist/axylo.css" });
      await page.addScriptTag({ content: bundle });
      const seen = await page.evaluate(async ({ kind, focusable }) => {
        const values = [4, 7, 5];
        const inputs = {
          line: [Kit.lineDriver, { label: "Orders", data: { x: [1, 2, 3], series: [{ name: "Orders", values }] } }],
          bar: [Kit.barDriver, { label: "Orders", categories: ["A", "B", "C"], series: [{ name: "Orders", values }] }],
          treemap: [Kit.treemapDriver, { label: "Orders", data: { name: "All", children: values.map((value, i) => ({ name: `T${i}`, value })) } }],
        } as const;
        const [driver, options] = inputs[kind] as unknown as [typeof Kit.lineDriver, Parameters<typeof Kit.line>[1]];
        const size = { width: 640, height: 360 };
        const host = document.querySelector<HTMLElement>("#chart")!;
        host.innerHTML = Kit.renderToString(driver, options, { ...size, idPrefix: "Q1 Europe", includeTable: true }).html;
        const figure = host.firstElementChild!, svg = figure.querySelector("svg")!, stops = host.querySelectorAll("[tabindex]").length;
        const semantics = () => ["role", "tabindex", "aria-roledescription", "aria-label"].map((name) => svg.getAttribute(name));
        const before = semantics();
        const chart = Kit.hydrate(host, driver, { options, size, focusable });
        await chart.ready;
        return {
          stops, before, after: semantics(), adopted: host.children.length === 1 && host.firstElementChild === figure && svg.isConnected,
          markers: figure.getAttributeNames().filter((name) => name.startsWith("data-axylo-")), tables: host.querySelectorAll("table").length,
        };
      }, { kind, focusable });
      const image = ["img", null, null, "Orders"];
      expect(seen).toEqual({
        stops: 0, before: image, after: focusable === false ? image : ["application", "0", "chart", "Orders"],
        adopted: true, markers: [], tables: 0,
      });
      await page.keyboard.press("Tab");
      expect(await page.evaluate(() => document.activeElement?.localName)).toBe(focusable === false ? "button" : "svg");
    } finally {
      await page.close();
    }
  });
});
