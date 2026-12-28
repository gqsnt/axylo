# `@axylo/solid`

> Experimental ESM package `1.0.0-alpha.1`, unpublished. Use [matching local packages](https://gqsnt.github.io/axylo/docs/frameworks.html#source-build-and-local-packages). Peer ranges extend beyond the versions exercised by the packed smoke test.

The package exports `AxyloChart` and `createAxyloChart` for use with a chart
driver, plus `createSolidChart` to bind a driver to a component. The named
components come with their drivers bound: `AxyloArea`, `AxyloBar`, `AxyloDonut`,
`AxyloHistogram`, `AxyloLine`, `AxyloPie`, `AxyloScatter`, and `AxyloWaterfall`.
Pass reactive options as `<AxyloLine options={options()} />`.

The package also exports the types `SolidChartProps` and `AxyloSolidProps`.
`AxyloSolidProps` is an alias of `AxyloFrameworkProps` from
`@axylo/framework-core`.

To own the host directly, use the adapter helper. It tracks options and disposes the controller with the Solid owner.

```tsx
import { createAxyloChart } from '@axylo/solid';
import { lineDriver, type LineOptions } from 'axylo/charts/line';
import 'axylo/style.css';

export function RevenueChart(props: { options: LineOptions }) {
  const host = document.createElement('div');
  createAxyloChart(() => host, () => ({ driver: lineDriver, options: props.options }));
  return host;
}
```

Pass a signal value as `<RevenueChart options={options()} />`. Set a new options
object to update the existing chart in place. Keep the driver and any feature
array stable to avoid remounting.
