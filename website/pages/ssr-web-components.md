# SSR and Web Components

## Server rendering

```sh
npm install axylo @axylo/ssr
```

`renderToString` draws a chart to HTML without a DOM, from its driver, its options and a size. Put the markup inside the chart's element and link `axylo/style.css` in the page.

```ts
import { lineDriver, type LineOptions } from "axylo/charts/line";
import { renderToString } from "@axylo/ssr";

const options: LineOptions = {
  label: "Orders by day",
  data: { x: [1, 2, 3], series: [{ name: "Orders", values: [4, 7, 5] }] },
};
const { html } = renderToString(lineDriver, options, { width: 640, height: 360, idPrefix: "orders" });
```

Use a different `idPrefix` for each chart of a page. The result also has the `svg` alone, the text `summary` and the `diagnostics`. If the page never needs an interactive chart, you are done.

To make it interactive, `hydrate` it with the same driver, options and size.

```ts
import { lineDriver, type LineOptions } from "axylo/charts/line";
import { hydrate } from "@axylo/ssr/client";

export function adopt(host: HTMLElement, options: LineOptions) {
  return hydrate(host, lineDriver, { options, size: { width: 640, height: 360 } });
}
```

The chart keeps the server's elements when they match what it would draw: the same driver, name, summary, size, locale and device pixel ratio. Otherwise it replaces them in one step and keeps the keyboard focus. The markup has no inline styles or scripts, so a strict Content Security Policy needs no exception. The [server example](../../examples/ssr/server.ts) puts the two halves together.

### In a framework

The framework packages adopt a server-drawn chart that is already inside their element. Their components render an empty element on the server, so produce the markup with `renderToString` and place it in an element your framework leaves alone.

## Web Components

```sh
npm install axylo @axylo/web-components
```

Importing the package defines nothing. Register the element, then set its properties.

```html
<axylo-chart id="orders"></axylo-chart>
```

```ts
import { registerAxyloChart, type AxyloChartElement } from "@axylo/web-components";
import { lineDriver } from "axylo/charts/line";
import { interactive } from "axylo/features/interactive";
import "axylo/style.css";

registerAxyloChart();

const chart = document.querySelector("axylo-chart") as AxyloChartElement;
chart.driver = lineDriver;
chart.features = [...interactive()];
chart.options = {
  label: "Orders by day",
  data: { x: [1, 2, 3], series: [{ name: "Orders", values: [4, 7, 5] }] },
};
```

Custom elements are inline until you say otherwise.

```css
axylo-chart {
  display: block;
  height: 280px;
}
```

Assign a new `options` object to update the chart. Several assignments in one task draw once. The element cleans up when it leaves the page. Its events are native: `axylo-focus`, for example, carries the reading in `detail`. The [custom element example](../../examples/web-component/src/main.ts) is a complete project.

The chart lives in the light DOM and follows your page's styles. Set the `shadow` attribute for an open shadow root with its own copy of the stylesheet.
