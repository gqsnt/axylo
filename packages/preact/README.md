# `@axylo/preact`

## Install

In a Preact `^11.3.0` app, install from the registry once all matching 1.0.0 packages are available:

```sh
npm install axylo@1.0.0 @axylo/ssr@1.0.0 @axylo/framework-core@1.0.0 @axylo/preact@1.0.0
```

For local testing before registry availability, use [matching local packages and peer versions](https://gqsnt.github.io/axylo/docs/frameworks.html#source-build-and-local-packages).

Load `axylo/style.css` once on the client. If TypeScript checks side-effect imports and your bundler supplies no CSS types, add `declare module "axylo/style.css";` to an application `.d.ts` file or use a stylesheet link.

The compatibility bounds apply to the documented client lifecycle; tested versions and unqualified combinations are listed in the integration guide.

A lightweight chart wrapper for Preact `^11.3.0`. `<AxyloChart>` renders a
single host `div` and delegates chart rendering to the Axylo driver you supply.

```tsx
import { AxyloChart } from '@axylo/preact';
import { lineDriver } from 'axylo/charts/line';
import 'axylo/style.css';

const options = {
  label: 'Monthly revenue',
  data: { x: [1, 2, 3], series: [{ name: 'Revenue', values: [10, 24, 19] }] },
};

export function RevenueChart() {
  return <AxyloChart driver={lineDriver} options={options} />;
}
```

`AxyloChart` accepts the shared controller config, including `features`, `size`,
`hydrate`, `events`, and `onReady`. Use `class`, `style`, `id`, and
`aria-label` on the host. The component also accepts `onFocus`, `onSelect`,
`onHover`, `onView`, and `onDiagnostic` as chart event callbacks.

For a custom host, call `useAxyloChart(config)` and attach the returned
`RefObject<HTMLDivElement>` to an empty `<div ref={ref} />`. Axylo owns the
host's children. The hook mounts in an effect, passes new configuration to the
controller after renders, and destroys the chart on unmount.

The package also exports the types `AxyloChartProps` and `AxyloPreactProps`.
