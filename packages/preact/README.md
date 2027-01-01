# @axylo/preact

Preact components and a hook for [Axylo](https://www.npmjs.com/package/axylo) charts.

```sh
npm install axylo @axylo/preact
```

```sh
bun add axylo @axylo/preact
```

Preact 10.19 or later, or 11. `preact/compat` is not needed.

```tsx
import { AxyloLine } from "@axylo/preact";
import type { LineOptions } from "axylo/charts/line";
import { legend } from "axylo/features/chrome";
import { interactive } from "axylo/features/interactive";
import "axylo/style.css";

const features = [...interactive(), legend()];

export function OrdersChart({ options }: { options: LineOptions }) {
  return <AxyloLine class="plot" options={options} features={features} />;
}
```

`AxyloLine`, `AxyloArea`, `AxyloBar`, `AxyloScatter`, `AxyloHistogram`, `AxyloWaterfall`, `AxyloPie`, `AxyloDonut`, `AxyloGauge` and `AxyloRadar` are ready to use. For any other chart, pass its driver to `AxyloChart`, as in `<AxyloChart driver={heatmapDriver} … />`, or name it once with `createPreactChart(driver)`.

The chart updates when `options` is a new object. Create `features` once, because a new array mounts the chart again. To draw into an element of your own, use the ref that `useAxyloChart(config)` returns.

While data loads, pass `null` as `options`. Options the chart refuses leave the last good chart in place and go to `onError` and `onDiagnostic`. `renderTooltip={(hover) => …}` draws the tooltip's contents, and `ssrHtml` adopts a chart rendered on the server.

[Guide](https://gqsnt.github.io/axylo/docs/preact.html) · [Example app](https://github.com/gqsnt/axylo/tree/main/examples/preact) · [Every chart](https://gqsnt.github.io/axylo/gallery/)

## License

MIT
