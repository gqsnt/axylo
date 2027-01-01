# @axylo/react

React components and a hook for [Axylo](https://www.npmjs.com/package/axylo) charts.

```sh
npm install axylo @axylo/react
```

```sh
bun add axylo @axylo/react
```

React 18 or 19.

```tsx
import { AxyloLine } from "@axylo/react";
import type { LineOptions } from "axylo/charts/line";
import { legend } from "axylo/features/chrome";
import { interactive } from "axylo/features/interactive";
import "axylo/style.css";

const features = [...interactive(), legend()];

export function OrdersChart({ options }: { options: LineOptions }) {
  return <AxyloLine className="plot" options={options} features={features} />;
}
```

`AxyloLine`, `AxyloArea`, `AxyloBar`, `AxyloScatter`, `AxyloHistogram`, `AxyloWaterfall`, `AxyloPie`, `AxyloDonut`, `AxyloGauge` and `AxyloRadar` are ready to use. For any other chart, pass its driver to `AxyloChart`, as in `<AxyloChart driver={heatmapDriver} … />`, or name it once with `createReactChart(driver)`.

The chart updates when `options` is a new object. Create `features` once, because a new array mounts the chart again. To draw into an element of your own, use `useAxyloChart(ref, config)`.

While data loads, pass `null` as `options`. Options the chart refuses leave the last good chart in place and go to `onError` and `onDiagnostic`. `renderTooltip={(hover) => …}` draws the tooltip's contents, and `ssrHtml` adopts a chart rendered on the server.

[Guide](https://gqsnt.github.io/axylo/docs/react.html) · [Example app](https://github.com/gqsnt/axylo/tree/main/examples/react) · [Every chart](https://gqsnt.github.io/axylo/gallery/)

## License

MIT
