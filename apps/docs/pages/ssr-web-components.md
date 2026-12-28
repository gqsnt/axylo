# Server rendering and Web Components

Use the matching unpublished `1.0.0` tarballs from the [package evidence page](https://gqsnt.github.io/axylo/benchmarks/) when available, or pack them from a single build. Install core with the package you need. For both integrations use

```sh
npm install ./axylo-1.0.0.tgz ./axylo-ssr-1.0.0.tgz ./axylo-web-components-1.0.0.tgz
```

Use ESM imports and load `axylo/style.css` in the browser. Neither integration requires a framework adapter.

## Server rendering

`@axylo/ssr` renders chart markup from a driver and its options without a browser DOM. Supply the actual dimensions expected by the client and a unique stable ID prefix for each server chart.

```ts
import { lineDriver, type LineOptions } from "axylo/charts/line";
import { renderToString } from "@axylo/ssr";

export const options: LineOptions = {
  label: "Orders by day",
  data: { x: [1, 2, 3], series: [{ name: "Orders", values: [4, 7, 5] }] },
};
const { html } = renderToString(lineDriver, options, {
  width: 640,
  height: 360,
  idPrefix: "orders",
});
```

Insert the returned markup inside the chart's HTML host. Link the Axylo stylesheet in the page head. On the client, adopt the server chart using the same options.

```ts
import { lineDriver, type LineOptions } from "axylo/charts/line";
import { hydrate } from "@axylo/ssr/client";

export async function adopt(host: HTMLElement, options: LineOptions) {
  const chart = hydrate(host, lineDriver, {
    options,
    size: { width: 640, height: 360 },
  });
  await chart.ready;
  return chart;
}
```

The returned handle is the ordinary client chart. When compatible, hydration retains the existing figure rather than discarding it. Driver, accessible name, summary, locale, DPR, size and frame compatibility matter; an incompatible frame is replaced. Supply the same initial data and layout assumptions on both sides.

## Framework host ownership

An SSR-aware application may render the server chart inside a specific host, then arrange for the client framework to leave those children alone. The shared framework controller attempts adoption by default. Use `hydrate: false` for a fresh client mount. A wrapper that renders an empty DOM element does not automatically produce chart SVG on the server. In particular, Solid's experimental wrapper creates its DOM element directly and requires a client boundary.

The chart owns its figure, event listeners and data table. Avoid reconciling its children as ordinary framework-rendered elements; keep the rest of the app UI outside this host. Always destroy the chart when its owning component is torn down.

## Web Components

`@axylo/web-components` exposes a custom element without importing a driver or registering itself at import time. Register the element explicitly in the browser, then assign JavaScript properties for the chart configuration.

```html
<axylo-chart id="orders"></axylo-chart>
```

```ts
import { registerAxyloChart, type AxyloChartElement } from "@axylo/web-components";
import { lineDriver } from "axylo/charts/line";
import { interactive, legend } from "axylo/features/external-css";
import "axylo/style.css";

registerAxyloChart();

const chart = document.getElementById("orders") as AxyloChartElement;
chart.driver = lineDriver;
chart.options = {
  label: "Orders by day",
  data: { x: [1, 2, 3], series: [{ name: "Orders", values: [4, 7, 5] }] },
};
chart.features = [...interactive(), legend()];
await chart.ready;
```

Custom elements are inline by default, so make the element a block when sizing it through CSS.

```css
axylo-chart {
  display: block;
  width: 100%;
  height: 280px;
}
```

Replace `chart.options` with the complete new options to update it; the element coalesces synchronous property changes and manages the underlying chart lifecycle when it connects or disconnects. Use `driver` and `features` as properties rather than serialized HTML attributes. Native events such as `axylo-focus` carry the chart event detail.

Light DOM is the default and inherits the page's stylesheet and theme. Opt into the element's `shadow` mode for an isolated open shadow root; this mode adopts the Axylo stylesheet. For a strict stylesheet policy in light DOM, serve the same-origin complete stylesheet as described in [theming](theming.md) and use the external-CSS feature factories.

[SSR source README](../../../packages/ssr/README.md) · [Web Components source README](../../../packages/web-components/README.md) · [Framework integration overview](frameworks.md)
