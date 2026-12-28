# Getting started

**Unpublished v1 candidate.** Get the `1.0.0` core tarball from the [Pages package list](https://gqsnt.github.io/axylo/benchmarks/) when it lists the matching version and integrity. Pages URLs follow the current deployment, not an immutable versioned registry release. Download the file and keep that local copy, rather than putting the changeable URL into a package lockfile.

Alternatively use Node.js 24 in the candidate checkout, run `npm ci`, `npm run build` and `npm pack ./packages/axylo`. Copy the tarball into your application directory and install it:

```sh
npm install ./axylo-1.0.0.tgz
```

Use an ESM bundler and run the module after the host exists. The script-tag example below also works without a bundler.

## The first chart

Add `<div id="chart"></div>` to the page. Give it a width and a height in your application stylesheet, for example `#chart { width: 100%; height: 280px; }`. Import `axylo/style.css` once if your bundler handles CSS, or copy `dist/style.css` to your public assets and link it in the document head. `dist/axylo.css` is the same complete stylesheet. When you link no feature styles yourself, the smaller `dist/base.css` (`axylo/base.css`) holds only the chart's base styles; features then add their own CSS when they mount.

If TypeScript checks side-effect imports and your bundler supplies no CSS types, add `declare module "axylo/style.css";` to an application `.d.ts` file or use a stylesheet link.

[example: line-defaults](../examples/line-defaults.ts)

The root line supplies a tooltip, snapped guide and a legend for two or more series. Use the arrow keys to read a point. Call `chart.openTable()` on the returned handle to open its data table.

## Compose features

A third argument with a `features` list replaces the root defaults. To add a target while keeping the readout, guide and legend, include `...interactive()`, `legend()` and `annotations({ items })` together. The same list works on the lean line entry. The example below also opts into entry animation. Omit `animate()` and its import for an immediate draw.

[example: line-features](../examples/line-features.ts)

The external CSS factories use the linked stylesheet. For a chart in a shadow root, load the stylesheet inside that root.

## Package and script-tag examples

[example: first-chart-npm](../../../examples/first-chart/npm.ts)

[example: first-chart-script](../../../examples/first-chart/script.html)

## Render on the server, adopt in the browser

`@axylo/ssr` renders a chart to HTML in Node without a DOM. Pass the chart's driver, its options and the size the page will give the host.

```ts
import { lineDriver } from "axylo/charts/line";
import { renderToString } from "@axylo/ssr";

const options = {
  label: "Quarterly revenue",
  data: { x: [1, 2, 3, 4], series: [{ name: "Revenue", values: [120, 145, 162, 198] }] },
};
const { html } = renderToString(lineDriver, options, { width: 640, height: 360, idPrefix: "rev" });
// Send `html` inside <div id="rev-chart"></div>, sized 640 by 360 in your stylesheet.
```

In the browser, `hydrate` from `@axylo/ssr/client` takes the same driver and options. When the server figure matches, the chart adopts the existing nodes in place. The match covers the driver, locale, device pixel ratio, accessible name, summary and size. If the figure differs, the chart replaces it in one step at first paint and transfers keyboard focus.

```ts
import { lineDriver } from "axylo/charts/line";
import { hydrate } from "@axylo/ssr/client";

const options = {
  label: "Quarterly revenue",
  data: { x: [1, 2, 3, 4], series: [{ name: "Revenue", values: [120, 145, 162, 198] }] },
};
const chart = hydrate(document.getElementById("rev-chart")!, lineDriver, { options });
await chart.ready;
```

The adoption code lives in `axylo/shell/adopt`. `@axylo/ssr/client` imports it for you, and a page that never hydrates does not load it.

## Using Axylo in a framework

Mount when the host exists, update it with the complete next options, and destroy the chart when the component unmounts. The core library works with any framework; the framework adapters manage this lifecycle for you.

[Framework integration overview](frameworks.md) · [React](react.md) · [Vue](vue.md) · [Svelte](svelte.md) · [Solid](solid.md) · [Preact](preact.md) · [SSR and Web Components](ssr-web-components.md)

[example: lifecycle](../examples/lifecycle.ts)

## Daily data

Convert ISO timestamps and decimal counts before drawing. Use UTC for daily totals recorded at UTC midnight.

[example: daily-sessions](../examples/daily-sessions.ts)

## Loading, empty and error states

Use application markup for query status. Mount the chart when the response contains observations.

[example: states](../examples/states.ts)

[Data preparation](data.md) · [Diagnostics](diagnostics.md)
