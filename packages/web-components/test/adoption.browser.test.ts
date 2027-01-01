// <axylo-chart> around markup from @axylo/ssr, in Chrome against the built packages.
import { build } from "esbuild";
import { chromium, type Browser, type Page } from "playwright-core";
import { afterAll, beforeAll, expect, it } from "vitest";
import { barDriver } from "../../axylo/src/charts/bar.js";
import { renderToString } from "../../ssr/src/index.js";

const options = { label: "Orders", data: { categories: ["Q1", "Q2"], series: [{ name: "Orders", values: [90, 78] }] } };
const { html } = renderToString(barDriver, options, { width: 540, height: 320, idPrefix: "chart" });
let browser: Browser, code: string;
beforeAll(async () => {
  code = (await build({
    stdin: {
      contents: `import { registerAxyloChart } from "@axylo/web-components"; import { barDriver } from "axylo/charts/bar";
        registerAxyloChart();
        const chart = document.querySelector("axylo-chart");
        window.serverFigure = chart.firstElementChild;
        window.log = [];
        for (const type of ["axylo-ready", "axylo-select"]) document.addEventListener(type, (event) => log.push([type, event.detail?.point?.category ?? event.detail]));
        Object.assign(chart, { driver: barDriver, options: ${JSON.stringify(options)}, shadow: !!window.inShadow });`,
      resolveDir: process.cwd(),
    },
    bundle: true, format: "iife", write: false, tsconfigRaw: {}, logOverride: { "ignored-bare-import": "silent" },
  })).outputFiles[0]!.text;
  browser = await chromium.launch({ channel: "chrome" });
});
afterAll(() => browser?.close());

async function open(inShadow: boolean): Promise<Page> {
  const page = await browser.newPage();
  page.setDefaultTimeout(5000);
  await page.setContent(`<html lang="en"><body><axylo-chart style="display:block;width:540px;height:320px">${html}</axylo-chart></body></html>`);
  await page.addStyleTag({ path: "packages/axylo/dist/axylo.css" });
  await page.evaluate((value) => { Object.assign(window, { inShadow: value }); }, inShadow);
  await page.addScriptTag({ content: code });
  await page.waitForFunction(() => (window as unknown as { log: unknown[] }).log.length > 0);
  return page;
}

it("adopts the server figure in light DOM, then announces readiness and selection", async () => {
  const page = await open(false);
  expect(await page.evaluate(() => {
    const chart = document.querySelector("axylo-chart")!;
    return [chart.childElementCount, chart.firstElementChild === (window as unknown as { serverFigure: Element }).serverFigure];
  })).toEqual([1, true]);
  const box = (await page.locator("axylo-chart").boundingBox())!;
  await page.mouse.click(box.x + box.width * 0.3, box.y + 200);
  expect(await page.evaluate(() => (window as unknown as { log: unknown }).log)).toEqual([["axylo-ready", null], ["axylo-select", "Q1"]]);
  await page.close();
});

it("draws its own chart in shadow mode", async () => {
  const page = await open(true);
  expect(await page.evaluate(() => !!document.querySelector("axylo-chart")!.shadowRoot!.querySelector("figure .axylo-svg rect"))).toBe(true);
  await page.close();
});
