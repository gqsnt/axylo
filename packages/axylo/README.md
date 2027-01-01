# axylo

SVG charts for TypeScript that look right with no configuration, can be read without a mouse, and only ship what you import. No runtime dependencies.

[Documentation](https://gqsnt.github.io/axylo/docs/) · [Gallery](https://gqsnt.github.io/axylo/gallery/) · [GitHub](https://github.com/gqsnt/axylo)

## Install

```sh
npm install axylo
```

```sh
bun add axylo
```

## A first chart

With a bundler, and an element `<div id="chart"></div>` that has a height:

```ts
import { line } from 'axylo/charts/line';
import 'axylo/style.css';

line(document.querySelector<HTMLElement>('#chart')!, {
  label: 'Monthly visitors',
  data: { x: [1, 2, 3, 4], series: [{ name: 'Visitors', values: [4210, 4685, 5302, 5127] }] },
});
```

With a script tag:

```html
<!doctype html>
<html lang="en">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/axylo@1/dist/style.css">
<script src="https://cdn.jsdelivr.net/npm/axylo@1/dist/axylo.iife.min.js"></script>
<div id="chart" style="height: 240px"></div>
<script>
  const host = document.getElementById('chart'); if (!host) throw new Error('Missing #chart');
  Axylo.line(host, { label: 'Monthly visitors',
    data: { x: [1, 2, 3, 4], series: [{ name: 'Visitors', values: [4210, 4685, 5302, 5127] }] } });
</script>
```

## Entry points

| Import | Contents |
|---|---|
| `axylo` | Every chart, with its usual features on: `line` includes a tooltip, a guide, a legend and end labels. |
| `axylo/charts/*` | One chart each, starting without features. |
| `axylo/features/*` | `interactive`, `chrome` (legend, title, annotations), `zoom`, `brush`, `stream`, `animate` and more. |
| `axylo/hydrate` | Adopt a server-rendered chart with `hydrate` or check for markup with `hasSsrFrame`. |
| `axylo/export` | Save a chart as SVG, PNG or CSV. |
| `axylo/sync` | Link the pointer and the range of several charts. |
| `axylo/style.css` | The stylesheet. Import or link it once. |

```ts
import { line } from "axylo/charts/line";
import { interactive } from "axylo/features/interactive";
import { zoom } from "axylo/features/zoom";

const chart = line(element, options, { features: [...interactive(), zoom()] });
chart.zoom.setDomain([10, 20]);
```

## Stacking

Bars default to `mode: "grouped"` and areas to `mode: "overlay"`. Both accept `mode: "stacked"` for totals and `mode: "normalized"` for shares. Normalized values are percentage points, with positive and negative values scaled separately. For bars, pass `categories` or `x` alongside `series`, either at the top level or inside `data`.

## Frameworks

[`@axylo/react`](https://www.npmjs.com/package/@axylo/react), [`@axylo/vue`](https://www.npmjs.com/package/@axylo/vue), [`@axylo/svelte`](https://www.npmjs.com/package/@axylo/svelte), [`@axylo/solid`](https://www.npmjs.com/package/@axylo/solid) and [`@axylo/preact`](https://www.npmjs.com/package/@axylo/preact) wrap the same charts. [`@axylo/web-components`](https://www.npmjs.com/package/@axylo/web-components) is a custom element, and [`@axylo/ssr`](https://www.npmjs.com/package/@axylo/ssr) renders on the server.

## Export

```ts
import { exportPng, toCsv, toSvgString } from "axylo/export";

const image = await exportPng(chart, { scale: 2 }); // Blob
const markup = toSvgString(chart, { background: "white" });
const table = toCsv(chart);
```

SVG and PNG keep the chart's colours. A dark chart gets its own background unless you set one, or pass `"none"`.

## License

MIT
