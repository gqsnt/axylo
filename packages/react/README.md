# `@axylo/react`

## Install

In a React app with React and React DOM `^19.3.1`, install from the registry once all matching 1.0.0 packages are available:

```sh
npm install axylo@1.0.0 @axylo/ssr@1.0.0 @axylo/framework-core@1.0.0 @axylo/react@1.0.0
```

For local testing before registry availability, use [matching local packages and peer versions](https://gqsnt.github.io/axylo/docs/frameworks.html#source-build-and-local-packages).

Load `axylo/style.css` once on the client. If TypeScript checks side-effect imports and your bundler supplies no CSS types, add `declare module "axylo/style.css";` to an application `.d.ts` file or use a stylesheet link.

The compatibility bounds apply to the documented client lifecycle; tested versions and unqualified combinations are listed in the integration guide.

React bindings for Axylo. The peer dependencies are React `^19.3.1` (React DOM `^19.3.1` in a browser app), `axylo`, and `@axylo/framework-core`. Framework core also requires `@axylo/ssr` for client hydration.

The root entry exports `AxyloChart`, `useAxyloChart`, `createReactChart`, prebound chart components, and their types.

## Component

```tsx
import { lineDriver } from "axylo/charts/line";
import { AxyloChart } from "@axylo/react";
import "axylo/style.css";

const options = {
  label: "Orders",
  data: { x: [1, 2, 3], series: [{ name: "Orders", values: [4, 7, 5] }] },
};
const size = { width: 640, height: 360 };

export function OrdersChart() {
  return <AxyloChart driver={lineDriver} options={options} size={size} />;
}
```

`AxyloChart` accepts `features`, `theme`, `focusable`, and `hydrate` alongside the props above. Use `onReady` to receive the chart after its first render and `onFocus`, `onSelect`, `onHover`, `onView`, or `onDiagnostic` for events. The component ref exposes `chart`, `resize`, `openTable`, `closeTable`, and `focusPoint`.

## Hook and StrictMode

Use the hook when you own the host element. With `lineDriver`, `options`, and `size` from the example above:

```tsx
import { useRef } from "react";
import { useAxyloChart } from "@axylo/react";

export function OrdersChartWithHost() {
  const host = useRef<HTMLDivElement>(null);
  useAxyloChart(host, { driver: lineDriver, options, size });
  return <div ref={host} />;
}
```

The hook returns a stable handle with `getChart()`, `resize()`, `openTable()`, `closeTable()`, `focusPoint()`, and `destroy()`. It updates after React commits and cleans up on unmount or when the config becomes `null`. In development, StrictMode can run setup, cleanup, and setup again, so a chart instance belongs to one effect setup and `onReady` can run again if the chart is recreated. Keep the driver, features, and theme references stable to avoid remounts. Replace the options object when its contents change.

## Tree-shakable chart wrappers

The root exports `createReactChart` and ten named wrappers: `AxyloArea`, `AxyloBar`, `AxyloDonut`, `AxyloGauge`, `AxyloHistogram`, `AxyloLine`, `AxyloPie`, `AxyloRadar`, `AxyloScatter`, and `AxyloWaterfall`. You can also bind your own driver to `AxyloChart` as in `OrdersChart` and use individual chart imports so bundlers can omit unused charts.

| Example wrapper | Driver import |
| --- | --- |
| `AxyloLine` | `lineDriver` from `axylo/charts/line` |
| `AxyloBar` | `barDriver` from `axylo/charts/bar` |
| `AxyloScatter` | `scatterDriver` from `axylo/charts/scatter` |
| `AxyloDonut` | `donutDriver` from `axylo/charts/donut` |

## SSR adoption and CSP

Render the chart with `renderToString` from `@axylo/ssr` and place its HTML directly inside the chart host. Use the hook with a host that preserves the server figure through React's initial commit. The controller adopts a compatible `data-axylo-ssr` figure by default. Use matching driver, options, and dimensions on the server and client. If the frame is incompatible, the controller replaces it on first paint. Set `hydrate: false` for a fresh mount.

For a strict `style-src 'self'` policy, serve `axylo/style.css` as a same-origin linked stylesheet and use features from `axylo/features/external-css`. Style the host through a CSS class and omit React's inline `style` prop.
