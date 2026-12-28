# `@axylo/solid`

## Install

In a Solid `^1.9.21` or `^2.0.6` app, install from the registry once all matching 1.0.0 packages are available:

```sh
npm install axylo@1.0.0 @axylo/ssr@1.0.0 @axylo/framework-core@1.0.0 @axylo/solid@1.0.0
```

For local testing before registry availability, use [matching local packages and peer versions](https://gqsnt.github.io/axylo/docs/frameworks.html#source-build-and-local-packages).

Load `axylo/style.css` once on the client. If TypeScript checks side-effect imports and your bundler supplies no CSS types, add `declare module "axylo/style.css";` to an application `.d.ts` file or use a stylesheet link.

The compatibility bounds apply to the documented client lifecycle; tested versions and unqualified combinations are listed in the integration guide.

The package exports `AxyloChart` and `createAxyloChart` for use with a chart
driver, plus `createSolidChart` to bind a driver to a component. The named
components come with their drivers bound: `AxyloArea`, `AxyloBar`, `AxyloDonut`,
`AxyloHistogram`, `AxyloLine`, `AxyloPie`, `AxyloScatter`, and `AxyloWaterfall`.
Inside a client Solid owner, pass reactive options with `AxyloLine({ get options() { return options() } })`; the result is an HTMLDivElement.

The package also exports the types `SolidChartProps` and `AxyloSolidProps`.
`AxyloSolidProps` is an alias of `AxyloFrameworkProps` from
`@axylo/framework-core`.

To own the host directly, use the adapter helper. It tracks options and disposes the controller with the Solid owner.

```ts
import { createAxyloChart } from '@axylo/solid';
import { lineDriver, type LineOptions } from 'axylo/charts/line';
import 'axylo/style.css';

export function RevenueChart(props: { options: LineOptions }) {
  const host = document.createElement('div');
  createAxyloChart(() => host, () => ({ driver: lineDriver, options: props.options }));
  return host;
}
```

Pass reactive props from a Solid owner. Set a new options
object to update the existing chart in place. Keep the driver and any feature
array stable to avoid remounting.
