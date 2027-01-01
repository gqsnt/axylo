# @axylo/solid

Solid components and a primitive for [Axylo](https://www.npmjs.com/package/axylo) charts.

```sh
npm install axylo @axylo/solid
```

```sh
bun add axylo @axylo/solid
```

Solid 1.8 or later, or 2.

```tsx
import { AxyloLine } from "@axylo/solid";
import type { LineOptions } from "axylo/charts/line";
import { legend } from "axylo/features/chrome";
import { interactive } from "axylo/features/interactive";
import "axylo/style.css";

const features = [...interactive(), legend()];

export function OrdersChart(props: { options: LineOptions }) {
  return (
    <div class="plot">
      <AxyloLine options={props.options} features={features} />
    </div>
  );
}
```

`AxyloLine`, `AxyloArea`, `AxyloBar`, `AxyloScatter`, `AxyloHistogram`, `AxyloWaterfall`, `AxyloPie`, `AxyloDonut`, `AxyloGauge` and `AxyloRadar` are ready to use. For any other chart, pass its driver to `AxyloChart`, as in `<AxyloChart driver={heatmapDriver} … />`, or name it once with `createSolidChart(driver)`.

The chart updates when `options` is a new object. Create `features` once, because a new array mounts the chart again. To draw into an element of your own, use `createAxyloChart(element, config)` with two accessors.

While data loads, pass `null` as `options`. Options the chart refuses leave the last good chart in place and go to `onError` and `onDiagnostic`. `renderTooltip={(hover) => …}` draws the tooltip's contents; `hover` is an accessor.

[Guide](https://gqsnt.github.io/axylo/docs/solid.html) · [Example app](https://github.com/gqsnt/axylo/tree/main/examples/solid) · [Every chart](https://gqsnt.github.io/axylo/gallery/)

## License

MIT
