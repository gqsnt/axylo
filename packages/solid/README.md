# `@axylo/solid`

> Source preview: this adapter is developed in the Axylo workspace and is not published to npm. Build it from this checkout; its separate peer-package release is still pending.

The package exports `AxyloChart` and `createAxyloChart` for use with a chart
driver, plus `createSolidChart` to bind a driver to a component. The named
components come with their drivers bound: `AxyloArea`, `AxyloBar`, `AxyloDonut`,
`AxyloHistogram`, `AxyloLine`, `AxyloPie`, `AxyloScatter`, and `AxyloWaterfall`.
Pass reactive options as `<AxyloLine options={options()} />`.

The package also exports the types `SolidChartProps` and `AxyloSolidProps`.
`AxyloSolidProps` is an alias of `AxyloFrameworkProps` from
`@axylo/framework-core`.

For manual lifecycle control, mount a chart through the shared controller and
track its options in a Solid effect.

```tsx
import { createEffect, onCleanup, onMount } from 'solid-js';
import { createAxyloController } from '@axylo/framework-core';
import { lineDriver, type LineOptions } from 'axylo/charts/line';
import 'axylo/style.css';

export function RevenueChart(props: { options: LineOptions }) {
  let host!: HTMLDivElement;

  onMount(() => {
    const config = () => ({ driver: lineDriver, options: props.options });
    const controller = createAxyloController(host, config());

    createEffect(() => controller.update(config()));
    onCleanup(() => controller.destroy());
  });

  return <div ref={host} />;
}
```

Pass a signal value as `<RevenueChart options={options()} />`. Set a new options
object to update the existing chart in place. Keep the driver and any feature
array stable to avoid remounting.
