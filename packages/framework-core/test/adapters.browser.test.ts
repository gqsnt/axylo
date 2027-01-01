// Every adapter inside its real framework, in Chrome, against the built packages: refused and missing options,
// hosts that leave the document and come back, framework-rendered tooltips and host attributes.
import path from "node:path";
import { build, type Plugin } from "esbuild";
import { chromium, type Browser, type Page } from "playwright-core";
import { compile, compileModule } from "svelte/compiler";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";

interface App {
  set(next: Record<string, unknown>): void | Promise<void>;
  good(label: string): object;
  log: string[];
}
declare const app: App;

const shared = `
  import { interactive } from "axylo/features/interactive";
  const features = [...interactive()];
  const good = (label) => ({ label, data: { categories: ["Q1", "Q2", "Q3"], series: [{ name: "Orders", values: [90, 78, 108] }] } });
  const log = [];
  const onError = (error) => log.push("error " + error.message);
  const initial = () => ({ options: window.firstOptions === undefined ? good("First") : window.firstOptions, features, shown: true, theme: "north" });
  const root = document.querySelector("#root");
`;

const frameworks: Record<string, string> = {
  react: `${shared}
    import { createContext, createElement as h, StrictMode, useContext, useState } from "react";
    import { createRoot } from "react-dom/client";
    import { flushSync } from "react-dom";
    import { AxyloBar } from "@axylo/react";
    const Region = createContext("none");
    const Tip = ({ hover }) => h("b", null, useContext(Region) + " " + hover.point.category + " " + hover.point.y);
    function App() {
      const [state, setState] = useState(initial);
      window.app = { good, log, set: (next) => flushSync(() => setState((old) => ({ ...old, ...next }))) };
      return h(Region.Provider, { value: state.theme }, h("p", null, "still here"), h(AxyloBar, {
        id: "host", className: "plot", "data-testid": "bar", "aria-describedby": "note", options: state.options, features, onError,
        renderTooltip: (hover) => h(Tip, { hover }),
      }));
    }
    createRoot(root).render(h(StrictMode, null, h(App)));`,
  preact: `${shared}
    import { createContext, h, render } from "preact";
    import { useContext, useState } from "preact/hooks";
    import { AxyloBar } from "@axylo/preact";
    const Region = createContext("none");
    const Tip = ({ hover }) => h("b", null, useContext(Region) + " " + hover.point.category + " " + hover.point.y);
    function App() {
      const [state, setState] = useState(initial);
      window.app = { good, log, set: (next) => setState((old) => ({ ...old, ...next })) };
      return h(Region.Provider, { value: state.theme }, h("p", null, "still here"), h(AxyloBar, {
        id: "host", class: "plot", "data-testid": "bar", "aria-describedby": "note", options: state.options, features, onError,
        renderTooltip: (hover) => h(Tip, { hover }),
      }));
    }
    render(h(App), root);`,
  solid: `${shared}
    import { createComponent, createContext, createSignal, useContext } from "solid-js";
    import { insert, render } from "solid-js/web";
    import { AxyloBar } from "@axylo/solid";
    const Region = createContext("none");
    render(() => {
      const [state, setState] = createSignal(initial());
      window.app = { good, log, set: (next) => { setState((old) => ({ ...old, ...next })); } };
      const note = document.createElement("p");
      note.textContent = "still here";
      return createComponent(Region.Provider, {
        get value() { return state().theme; },
        get children() {
          return [note, createComponent(AxyloBar, {
            id: "host", class: "plot", "data-testid": "bar", "aria-describedby": "note", features, onError,
            get options() { return state().options; },
            renderTooltip: (hover) => {
              const region = useContext(Region);
              const text = document.createElement("b");
              insert(text, () => region + " " + hover().point.category + " " + hover().point.y);
              return text;
            },
          })];
        },
      });
    }, root);`,
  vue: `${shared}
    import { createApp, defineComponent, h, inject, KeepAlive, nextTick, provide, shallowReactive } from "vue";
    import { AxyloBar } from "@axylo/vue";
    const Tip = defineComponent({ props: ["hover"], setup: (props) => {
      const region = inject("region");
      return () => h("b", region + " " + props.hover.point.category + " " + props.hover.point.y);
    } });
    const Chart = defineComponent({ props: ["options"], setup: (props) => () => h(AxyloBar, {
      id: "host", class: "plot", "data-testid": "bar", "aria-describedby": "note", options: props.options, features, onError,
    }, { tooltip: ({ hover }) => h(Tip, { hover }) }) });
    const Other = defineComponent({ setup: () => () => h("i", "elsewhere") });
    createApp({ setup() {
      provide("region", "north");
      const state = shallowReactive(initial());
      window.app = { good, log, set: async (next) => { Object.assign(state, next); await nextTick(); } };
      return () => [h("p", "still here"), h(KeepAlive, null, { default: () => state.shown ? h(Chart, { options: state.options }) : h(Other) })];
    } }).mount(root);`,
  svelte: `import { mount } from "svelte"; import App from "./app.svelte"; mount(App, { target: document.querySelector("#root") });`,
};

const svelteFiles: Record<string, string> = {
  "app.svelte": `<script>
    ${shared.replace("const root", "const unusedRoot")}
    import { setContext } from "svelte";
    import { axyloBar } from "@axylo/svelte";
    import Tip from "./tip.svelte";
    setContext("region", "north");
    let current = $state.raw(initial());
    window.app = { good, log, set: (next) => { current = { ...current, ...next }; } };
  </script>
  {#snippet tooltip(hover)}<Tip {hover} />{/snippet}
  <p>still here</p>
  <div id="host" class="plot" data-testid="bar" aria-describedby="note" use:axyloBar={{ options: current.options, features, onError, tooltip }}></div>`,
  "tip.svelte": `<script>
    import { getContext } from "svelte";
    const { hover } = $props();
    const region = getContext("region");
  </script><b>{region} {hover.point.category} {hover.point.y}</b>`,
};

const svelte: Plugin = {
  name: "svelte",
  setup(setup) {
    setup.onResolve({ filter: /\.svelte$/ }, ({ path: file }) => ({ path: path.basename(file), namespace: "svelte-file" }));
    setup.onLoad({ filter: /.*/, namespace: "svelte-file" }, ({ path: file }) => ({
      contents: compile(svelteFiles[file]!, { generate: "client", css: "external", filename: file }).js.code,
      resolveDir: process.cwd(),
    }));
    setup.onLoad({ filter: /\.svelte\.js$/ }, async ({ path: file }) => ({
      contents: compileModule(await (await import("node:fs/promises")).readFile(file, "utf8"), { generate: "client", filename: file }).js.code,
      resolveDir: path.dirname(file),
    }));
  },
};
/** The workspace has Solid 2; the version applications render with today is installed under an alias. */
const solid1: Plugin = {
  name: "solid-1",
  setup(setup) {
    setup.onResolve({ filter: /^solid-js(\/web)?$/ }, ({ path: file, kind }) =>
      setup.resolve(file.replace("solid-js", "solid-js-v1"), { kind, resolveDir: process.cwd() }));
  },
};

let browser: Browser;
beforeAll(async () => { browser = await chromium.launch({ channel: "chrome" }); });
afterAll(() => browser?.close());

describe.each(Object.keys(frameworks))("@axylo/%s", (name) => {
  let page: Page, code: string;
  const problems: string[] = [];

  beforeAll(async () => {
    const result = await build({
      stdin: { contents: frameworks[name]!, resolveDir: process.cwd() },
      plugins: name === "svelte" ? [svelte] : name === "solid" ? [solid1] : [],
      define: { "process.env.NODE_ENV": '"development"', __VUE_OPTIONS_API__: "true", __VUE_PROD_DEVTOOLS__: "false", __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: "false" },
      conditions: ["development", "browser"], mainFields: ["browser", "module", "main"],
      bundle: true, format: "iife", write: false, tsconfigRaw: {}, logLevel: "error",
    });
    code = result.outputFiles[0]!.text;
  });
  const start = async (firstOptions?: unknown) => {
    page = await browser.newPage({ viewport: { width: 700, height: 500 } });
    page.setDefaultTimeout(4000);
    problems.length = 0;
    page.on("pageerror", (error) => problems.push(error.message));
    page.on("console", (message) => {
      if (/error|warning/.test(message.type())) problems.push(message.text());
    });
    await page.setContent('<div id="root"></div>');
    await page.addStyleTag({ path: "packages/axylo/dist/axylo.css" });
    await page.addStyleTag({ content: ".plot { width: 540px; height: 320px }" });
    await page.evaluate((value) => { (window as unknown as Record<string, unknown>).firstOptions = value; }, firstOptions);
    await page.addScriptTag({ content: code });
  };
  afterEach(() => page?.close());

  const figure = (label: string) => page.locator(`#host > figure[aria-label="${label}"] .axylo-svg rect`).first();
  const drawn = (label: string) => figure(label).waitFor({ state: "attached" });
  const settle = () => page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(done, 20)))));

  it("passes attributes to its host and fills it", async () => {
    await start();
    await drawn("First");
    const host = page.locator("#host");
    expect(await host.getAttribute("class")).toBe("plot");
    expect(await host.getAttribute("data-testid")).toBe("bar");
    expect(await host.getAttribute("aria-describedby")).toBe("note");
    expect(await page.locator("#host > figure").evaluate((el) => el.getBoundingClientRect().height)).toBe(320);
    expect(problems).toEqual([]);
  });

  it("keeps the last good chart when options are refused, and says so once", async () => {
    await start();
    await drawn("First");
    await page.evaluate(() => app.set({ options: { label: "Broken", data: 7 } }));
    await settle();
    expect(await page.locator("#root p:not([id])").textContent()).toBe("still here");
    await drawn("First");
    expect(await page.evaluate(() => app.log.length)).toBe(1);
    await page.evaluate(() => app.set({ options: app.good("Second") }));
    await drawn("Second");
    expect(problems).toEqual([]);
  });

  it("survives refused first options and mounts the next good ones", async () => {
    await start({ label: "Broken", data: 7 });
    await settle();
    expect(await page.locator("#root p:not([id])").textContent()).toBe("still here");
    expect(await page.locator("#host > figure").count()).toBe(0);
    expect(await page.evaluate(() => app.log.length)).toBeGreaterThan(0);
    await page.evaluate(() => app.set({ options: app.good("Second") }));
    await drawn("Second");
    expect(problems).toEqual([]);
  });

  it("waits while options are null", async () => {
    await start(null);
    await settle();
    expect(await page.locator("#host").evaluate((el) => el.childElementCount)).toBe(0);
    await page.evaluate(() => app.set({ options: app.good("Loaded") }));
    await drawn("Loaded");
    await page.evaluate(() => app.set({ options: null }));
    await settle();
    expect(await page.locator("#host > figure").count()).toBe(0);
    expect(await page.evaluate(() => app.log)).toEqual([]);
    expect(problems).toEqual([]);
  });

  it("draws again when its host returns to the document, with the latest options", async () => {
    await start();
    await drawn("First");
    // What Suspense, KeepAlive and hand-written caches do: keep the element, out of the document.
    await page.evaluate(async () => {
      const host = document.querySelector("#host")!;
      const place = document.createComment("");
      host.replaceWith(place);
      Object.assign(window, { back: () => place.replaceWith(host) });
    });
    await settle();
    await page.evaluate(() => app.set({ options: app.good("Second") }));
    await settle();
    await page.evaluate(() => (window as unknown as { back(): void }).back());
    await drawn("Second");
    expect(await page.locator("#host > figure").count()).toBe(1);
    await page.evaluate(() => app.set({ options: app.good("Third") }));
    await drawn("Third");
    expect(problems).toEqual([]);
  });

  it("renders the tooltip with the framework, in its context", async () => {
    await start();
    await drawn("First");
    const box = (await page.locator("#host .axylo-svg").boundingBox())!;
    const tip = page.locator("#host .axylo-tooltip b");
    await page.mouse.move(box.x + box.width * 0.25, box.y + 200);
    await expect.poll(() => tip.textContent()).toBe("north Q1 90");
    await page.mouse.move(box.x + box.width * 0.85, box.y + 200, { steps: 4 });
    await expect.poll(() => tip.textContent()).toBe("north Q3 108");
    // Contents may arrive a frame after the tooltip opened; it is placed again for their size.
    await expect.poll(() => page.locator("#host .axylo-tooltip").evaluate((el) => {
      const a = el.getBoundingClientRect(), b = el.closest("figure")!.getBoundingClientRect();
      return [a.width > 20, a.left >= b.left - 1, a.right <= b.right + 1];
    })).toEqual([true, true, true]);
    await page.evaluate(() => app.set({ options: app.good("Second") }));
    await drawn("Second");
    await page.mouse.move(690, 490);
    await expect.poll(() => page.locator("#host .axylo-tooltip:not([hidden]) b").count()).toBe(0);
    await page.evaluate(() => app.set({ options: null }));
    await settle();
    expect(problems).toEqual([]);
  });

  it("returns inside a host without a box, and keeps the chart when new features come with refused options", async () => {
    await start();
    await drawn("First");
    await page.evaluate(async () => {
      const frame = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
      const host = document.querySelector<HTMLElement>("#host")!;
      const parent = host.parentNode!;
      host.style.display = "contents";
      host.remove();
      await frame();
      parent.append(host);
      await frame();
    });
    await page.locator("#host > figure").waitFor({ state: "attached" });
    // The document does not hear about changes inside a shadow root.
    await page.evaluate(async () => {
      const frame = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
      const host = document.querySelector<HTMLElement>("#host")!;
      const shell = document.body.appendChild(document.createElement("section"));
      const shadow = shell.attachShadow({ mode: "open" });
      host.style.display = "block";
      host.remove();
      await frame();
      shadow.append(host);
      await frame();
      await frame();
      host.style.display = "contents";
      host.remove();
      await frame();
      if (host.childElementCount) throw new Error("the chart outlived its removal");
      shadow.append(host);
      await frame();
    });
    await page.locator("#host > figure").waitFor({ state: "attached" });
    expect(problems).toEqual([]);
  });

  if (name === "vue")
    it("comes back from KeepAlive", async () => {
      await start();
      await drawn("First");
      for (let i = 0; i < 2; i++) {
        await page.evaluate(() => app.set({ shown: false }));
        await page.locator("#root i").waitFor();
        await settle();
        expect(await page.locator("#host").count()).toBe(0);
        await page.evaluate(() => app.set({ shown: true }));
        await drawn("First");
      }
      expect(problems).toEqual([]);
    });
});

it("applies an update made by a sink while the chart is coming back, and keeps accepting later ones", async () => {
  const result = await build({
    stdin: {
      contents: `import { createAxyloController } from "@axylo/framework-core"; import { lineDriver as driver } from "axylo/charts/line";
        const frame = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(done, 10))));
        const line = (label, middle = 5) => ({ label, data: { x: [1, 2, 3], series: [{ name: "A", values: [4, middle, 5] }] } });
        window.run = async () => {
          const host = document.body.appendChild(document.createElement("div")), errors = [];
          const base = { driver, size: { width: 300, height: 200 }, onError: (error) => errors.push(error.message) };
          const label = () => host.querySelector("figure")?.getAttribute("aria-label");
          const controller = createAxyloController(host, { ...base, options: line("A") });
          await frame();
          host.remove();
          await frame();
          let once = false;
          controller.update({ ...base, options: line("B", NaN), sink: { report() {
            if (!once) { once = true; controller.update({ ...base, options: line("C") }); }
          } } });
          document.body.append(host);
          await frame();
          const seen = [label()];
          controller.update({ ...base, options: line("D") });
          await frame();
          return [...seen, label(), host.querySelectorAll("figure").length, errors];
        };`,
      resolveDir: process.cwd(),
    },
    conditions: ["development"], bundle: true, format: "iife", write: false, tsconfigRaw: {}, logLevel: "error",
  });
  const page = await browser.newPage();
  await page.addScriptTag({ content: result.outputFiles[0]!.text });
  expect(await page.evaluate(() => (window as unknown as { run(): Promise<unknown> }).run())).toEqual(["C", "D", 1, []]);
  await page.close();
});
