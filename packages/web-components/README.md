# @axylo/web-components

`<axylo-chart>`: [Axylo](https://www.npmjs.com/package/axylo) charts as a custom element, for any page or framework.

```sh
npm install axylo @axylo/web-components
```

```sh
bun add axylo @axylo/web-components
```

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

```css
axylo-chart {
  display: block;
  height: 280px;
}
```

Importing the package defines nothing and is safe on a server. `registerAxyloChart(name?, registry?)` defines the element, under another name if you like. It contains no charts: your page ships the drivers you assign.

## Properties

| Property | Attribute | |
|---|---|---|
| `driver` | | The chart to draw. `null` removes it |
| `options` | | Its options. A new object updates the chart in place |
| `features` | | The features to add |
| `size` | `width`, `height` | A fixed size, instead of following CSS |
| `theme` | | The element to read theme properties from |
| `focusable` | | `false` for a chart without keyboard reading |
| `shadow` | `shadow` | Draw in an open shadow root with its own copy of the stylesheet |
| `chart`, `ready` | | The current chart, and a promise for its first paint |

Several assignments in one task draw once. The element keeps its chart when it moves within a document and cleans up when it is removed.

## Methods and events

`openTable(page?)`, `closeTable()`, `focusPoint(index?)` and `resize(width?, height?)`.

`axylo-focus`, `axylo-select`, `axylo-hover`, `axylo-view`, `axylo-diagnostic` and `axylo-ready` bubble, cross shadow roots and carry the value in `detail`. `AxyloChartElement` types them, and `import type {} from "@axylo/web-components/react"` (or `/preact`, `/solid`) types the element in JSX.

A chart rendered by [`@axylo/ssr`](https://www.npmjs.com/package/@axylo/ssr) inside the element is adopted, unless the element uses a shadow root.

[Guide](https://gqsnt.github.io/axylo/docs/ssr-web-components.html#web-components) · [Example app](https://github.com/gqsnt/axylo/tree/main/examples/web-component)

## License

MIT
