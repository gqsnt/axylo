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

Use a different `idPrefix` for each chart of a page. The result also has the `svg` alone, the text `summary` and the `diagnostics`. The chart is an image for assistive technology and takes no keyboard focus. If the page never needs an interactive chart, you are done.

Add `includeTable: true` to put the data in the page as a table for assistive technology. It holds 500 rows unless you set `maxTableRows`, and its caption says when rows were left out.

In the browser, import `hydrate` from `axylo/hydrate` and pass the same driver, options and size. It mounts a new chart if the container is empty. Use `hasSsrFrame(host)` to check for server markup before mounting. Only server rendering needs `@axylo/ssr`.

```ts
import { lineDriver, type LineOptions } from "axylo/charts/line";
import { hydrate } from "axylo/hydrate";

export function adopt(host: HTMLElement, options: LineOptions) {
  return hydrate(host, lineDriver, { options, size: { width: 640, height: 360 } });
}
```

The chart becomes focusable and keeps the server's elements when they match what it would draw: the same driver, name, summary, size, locale and device pixel ratio, from a compatible version. Otherwise it replaces them in one step and keeps the keyboard focus. The markup has no inline styles or scripts, so a strict Content Security Policy needs no exception. The [server example](../../examples/ssr/server.ts) puts the two halves together.

### A chart that follows its element

The `size` above fixes the chart in the browser too: it keeps 640 by 360 pixels when its element changes. For a responsive chart, leave `size` out in the browser. The server still needs one, because it cannot measure a page, so draw at the size most readers will see and give the element that shape.

```css
#orders {
  width: 100%;
  max-width: 640px;
  aspect-ratio: 16 / 9;
}
```

```ts
import { lineDriver, type LineOptions } from "axylo/charts/line";
import { interactive } from "axylo/features/interactive";
import { hydrate } from "axylo/hydrate";

export function adoptResponsive(host: HTMLElement, options: LineOptions) {
  return hydrate(host, lineDriver, { options, features: interactive() });
}
```

Where the element measures what the server assumed, the chart adopts the markup. Anywhere else, on a phone for example, it draws once at the real size, in the same place. From then on it follows its element either way.

### In a framework

The framework packages adopt a server-drawn chart that is already inside their element. In React and Preact, pass the `html` of `renderToString` to the component as `ssrHtml`. The other components render an empty element on the server, so place the markup in an element your framework leaves alone and use the action, hook or composable there. `<axylo-chart>` adopts a chart that the page already holds inside it, unless it uses a shadow root.

## Web Components

```sh
npm install axylo @axylo/web-components
```

Importing the package defines nothing. Register the element, then set its properties.

```html
<axylo-chart id="orders"></axylo-chart>
```

```ts
import { registerAxyloChart } from "@axylo/web-components";
import { lineDriver } from "axylo/charts/line";
import { interactive } from "axylo/features/interactive";
import "axylo/style.css";

registerAxyloChart();

const chart = document.querySelector("axylo-chart")!;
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

Assign a new `options` object to update the chart. Several assignments in one task draw once. The element cleans up when it leaves the page. Its events are native and named after the [chart's events](frameworks.md#events): `axylo-select`, for example, carries the reading in `detail`, and `axylo-ready` follows the first paint. The [custom element example](../../examples/web-component/src/main.ts) is a complete project.

TypeScript knows the element: `document.querySelector("axylo-chart")` needs no cast. For JSX, add `import type {} from "@axylo/web-components/react"` once, or `/preact` or `/solid` (Solid 1).

The chart lives in the light DOM and follows your page's styles. Set the `shadow` attribute for an open shadow root with its own copy of the stylesheet.
