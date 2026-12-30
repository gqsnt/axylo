# @axylo/ssr

Render [Axylo](https://www.npmjs.com/package/axylo) charts to HTML on the server, and take them over in the browser without a flash.

```sh
npm install axylo @axylo/ssr
```

```sh
bun add axylo @axylo/ssr
```

## On the server

```ts
import { lineDriver, type LineOptions } from "axylo/charts/line";
import { renderToString } from "@axylo/ssr";

const options: LineOptions = {
  label: "Orders by day",
  data: { x: [1, 2, 3], series: [{ name: "Orders", values: [4, 7, 5] }] },
};
const { html } = renderToString(lineDriver, options, { width: 640, height: 360, idPrefix: "orders" });
```

Put `html` inside the chart's element and link `axylo/style.css` in the page. Rendering needs no DOM, so it runs in Node, Bun, workers and edge runtimes. The markup has no inline styles or scripts.

| Option | |
|---|---|
| `width`, `height` | The size of the chart in CSS pixels, 640 by 360 by default |
| `idPrefix` | Makes the output repeatable. Use a different one for each chart of a page |
| `locale`, `dpr` | The reader's language and device pixel ratio, when you know them |
| `includeTable`, `maxTableRows` | Add the data as a table for assistive technology |
| `sink` | Receives [diagnostics](https://gqsnt.github.io/axylo/docs/diagnostics.html) |

The result also has the `svg` alone, the text `summary` and the `diagnostics`. `renderCompactToString(options)` renders a sparkline, and `renderTableHtml(driver, options)` only the data table.

## In the browser

```ts
import { lineDriver, type LineOptions } from "axylo/charts/line";
import { hydrate } from "@axylo/ssr/client";

export function adopt(host: HTMLElement, options: LineOptions) {
  return hydrate(host, lineDriver, { options, size: { width: 640, height: 360 } });
}
```

`hydrate` keeps the server's elements when the driver, name, summary, size, locale and pixel ratio match. Otherwise it replaces them in one step at the first paint.

[Guide](https://gqsnt.github.io/axylo/docs/ssr-web-components.html) · [Example app](https://github.com/gqsnt/axylo/tree/main/examples/ssr)

## License

MIT
