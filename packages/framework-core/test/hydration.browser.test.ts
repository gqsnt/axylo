// Server output of the adapters, hydrated by the real framework in Chrome against the built packages.
import path from "node:path";
import { build, type Plugin } from "esbuild";
import { chromium, type Browser } from "playwright-core";
import { afterAll, beforeAll, expect, it } from "vitest";
import { barDriver } from "../../axylo/src/charts/bar.js";
import { renderToString } from "../../ssr/src/index.js";

// Set to a directory that has Solid 2's own renderer, which the workspace does not install.
const SOLID_2 = process.env.AXYLO_SOLID_2;

const options = { label: "Orders", data: { categories: ["Q1", "Q2"], series: [{ name: "Orders", values: [90, 78] }] } };
const props = `{ id: "host", "data-testid": "bar", options: ${JSON.stringify(options)} }`;
const react = `import { createElement as h } from "react"; import { AxyloBar } from "@axylo/react";
  const App = () => h("main", null, h(AxyloBar, { ...${props}, style: { width: 540, height: 320 }, ssrHtml: globalThis.chartHtml }));`;
const preact = `import { h } from "preact"; import { AxyloBar } from "@axylo/preact";
  const App = () => h("main", null, h(AxyloBar, { ...${props}, style: { width: "540px", height: "320px" }, ssrHtml: globalThis.chartHtml }));`;
const solid = `import { createComponent } from "solid-js"; import { AxyloBar } from "@axylo/solid";
  const App = () => createComponent(AxyloBar, { ...${props}, class: 'a "b"', style: { width: "540px", height: "320px" } });`;

const cases = [
  { name: "react", app: react, adopts: true,
    server: `import { renderToString } from "react-dom/server"; export const html = renderToString(h(App));`,
    client: `import { hydrateRoot } from "react-dom/client"; hydrateRoot(root, h(App));` },
  // Rendered to a string by the framework's server package elsewhere; this is the string for this tree.
  { name: "preact", app: preact, adopts: true,
    server: `export const html = '<main><div data-testid="bar" id="host" style="width:540px;height:320px;">' + globalThis.chartHtml + "</div></main>";`,
    client: `import { hydrate } from "preact"; hydrate(h(App), root);` },
  { name: "solid 1", app: solid, adopts: false,
    server: `import { renderToString } from "solid-js/web"; export const html = renderToString(App);`,
    client: `import { hydrate } from "solid-js/web"; hydrate(App, root);` },
  ...(SOLID_2 ? [{ name: "solid 2", app: solid, adopts: false,
    server: `import { renderToString } from "@solidjs/web"; export const html = renderToString(App);`,
    client: `import { hydrate } from "@solidjs/web"; hydrate(App, root);` }] : []),
];

const solidVersion = (two: boolean): Plugin => ({
  name: "solid-version",
  setup(setup) {
    setup.onResolve({ filter: /^(solid-js(\/web)?|@solidjs\/.*)$/ }, ({ path: file, kind, pluginData }) =>
      pluginData === "resolved" ? undefined : setup.resolve(two ? file : file.replace("solid-js", "solid-js-v1"), {
        kind, resolveDir: two ? path.resolve(SOLID_2!) : process.cwd(), pluginData: "resolved",
      }));
  },
});

let browser: Browser;
beforeAll(async () => { browser = await chromium.launch({ channel: "chrome" }); });
afterAll(() => browser?.close());

it.each(cases)("$name hydrates its own server output", async ({ name, app, server, client, adopts }) => {
  const bundle = async (contents: string, platform: "node" | "browser") => (await build({
    stdin: { contents, resolveDir: process.cwd() },
    platform, conditions: platform === "node" ? ["node"] : ["browser", "development"],
    define: { "process.env.NODE_ENV": '"development"' },
    plugins: name.startsWith("solid") ? [solidVersion(name === "solid 2")] : [],
    bundle: true, format: "iife", globalName: "output", write: false, tsconfigRaw: {}, logLevel: "error",
  })).outputFiles[0]!.text;
  const chartHtml = renderToString(barDriver, options, { width: 540, height: 320, idPrefix: "chart" }).html;

  // Node has no document, which is how the adapters recognize a server.
  Object.assign(globalThis, { chartHtml });
  const code = await bundle(`${app}\n${server}`, "node");
  const { html } = new Function("require", `${code}; return output;`)(
    (await import("node:module")).createRequire(import.meta.url),
  ) as { html: string };
  expect(html).toContain('data-testid="bar"');

  const page = await browser.newPage();
  const problems: string[] = [];
  page.on("pageerror", (error) => problems.push(error.message));
  page.on("console", (message) => { if (/error|warning/.test(message.type())) problems.push(message.text()); });
  await page.setContent(`<html lang="en"><body><div id="root">${html}</div></body></html>`);
  await page.addStyleTag({ path: "packages/axylo/dist/axylo.css" });
  await page.evaluate((chartHtml) => {
    const host = document.querySelector("#host")!;
    Object.assign(window, { chartHtml, serverHost: host, serverFigure: host.firstElementChild, _$HY: { events: [], completed: new WeakSet(), r: {}, fe() {} } });
  }, chartHtml);
  await page.addScriptTag({ content: `const root = document.querySelector("#root");\n${await bundle(`${app}\n${client}`, "browser")}` });
  await page.locator('#host > figure .axylo-svg[role="application"] rect').first().waitFor({ state: "attached", timeout: 5000 });
  const result = await page.evaluate(() => {
    const { serverHost, serverFigure } = window as unknown as Record<string, Element>;
    const host = document.querySelector("#host")!;
    return {
      hosts: document.querySelectorAll("#host").length,
      sameHost: host === serverHost,
      sameFigure: host.firstElementChild === serverFigure,
      height: host.firstElementChild!.getBoundingClientRect().height,
      classes: host.getAttribute("class"),
    };
  });
  expect(result).toEqual({
    hosts: 1, sameHost: true, sameFigure: adopts, height: 320, classes: name.startsWith("solid") ? 'a "b"' : null,
  });
  expect(problems).toEqual([]);
  await page.close();
});
