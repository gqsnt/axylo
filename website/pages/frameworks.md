# Frameworks

Axylo works in any framework, because a chart only needs an element. The packages below add what each framework expects: they mount the chart, update it when its options change, and clean it up.

| Framework | Install | Works with |
|---|---|---|
| [React](react.md) | `npm install axylo @axylo/react` | React 18 and 19 |
| [Vue](vue.md) | `npm install axylo @axylo/vue` | Vue 3.3 and later |
| [Svelte](svelte.md) | `npm install axylo @axylo/svelte` | Svelte 5 |
| [Solid](solid.md) | `npm install axylo @axylo/solid` | Solid 1.8 and later, and 2 |
| [Preact](preact.md) | `npm install axylo @axylo/preact` | Preact 10.19 and later, and 11 |
| [Custom element](ssr-web-components.md#web-components) | `npm install axylo @axylo/web-components` | Any page |
| [Server rendering](ssr-web-components.md#server-rendering) | `npm install axylo @axylo/ssr` | Node, Bun and other servers |

With pnpm, Yarn or Bun, use `pnpm add`, `yarn add` or `bun add` with the same names. The [example apps](../../examples/README.md) are complete projects for each of these. They are installed, type-checked, built and opened in a browser with npm, Bun and pnpm, on the oldest and the newest supported version of each framework.

## One set of options

Every package takes the options of the chart itself. The guides draw this chart.

```ts
import type { LineOptions } from "axylo/charts/line";

export const orders: LineOptions = {
  label: "Orders by day",
  data: {
    x: [1, 2, 3, 4],
    series: [{ name: "Orders", values: [4, 7, 5, 9] }],
  },
  yFormat: (value) => value + " orders",
};
```

To update the chart, pass a new options object. Charts compare options by identity, so a change made inside the old object is not seen, and an unchanged object costs nothing. Keep large columns in plain or typed arrays, outside deep reactive proxies.

## Features

The components start with the chart alone. List the features you want, once, outside of rendering.

```ts
import { legend } from "axylo/features/chrome";
import { interactive } from "axylo/features/interactive";

export const features = [...interactive(), legend()];
```

A new `features`, `theme` or `driver` mounts the chart again, so an array created on every render would too.

## Named charts and drivers

Each package exports ten charts by name. Any other chart is one import away: give its driver to the generic component.

| Chart | Components | Svelte actions |
|---|---|---|
| Line, area, bar | `AxyloLine`, `AxyloArea`, `AxyloBar` | `axyloLine`, `axyloArea`, `axyloBar` |
| Scatter, histogram, waterfall | `AxyloScatter`, `AxyloHistogram`, `AxyloWaterfall` | `axyloScatter`, `axyloHistogram`, `axyloWaterfall` |
| Pie, donut, gauge, radar | `AxyloPie`, `AxyloDonut`, `AxyloGauge`, `AxyloRadar` | `axyloPie`, `axyloDonut`, `axyloGauge`, `axyloRadar` |
| Any other | `AxyloChart` with a `driver` | `axylo` with a `driver` |

A driver is exported next to its chart, as `heatmapDriver` is from `axylo/charts/heatmap`.

## Without a package

The lifecycle is three calls, so an integration for another framework is short. `createAxyloController` from `@axylo/framework-core` adds event wiring and [adoption of server markup](ssr-web-components.md#server-rendering), and tells an update from a remount.

```ts
import { createAxyloController } from "@axylo/framework-core";
import { lineDriver, type LineOptions } from "axylo/charts/line";

export function attach(host: HTMLElement, options: LineOptions) {
  const controller = createAxyloController(host, { driver: lineDriver, options });
  return {
    update: (next: LineOptions) => controller.update({ driver: lineDriver, options: next }),
    destroy: () => controller.destroy(),
  };
}
```

Call `attach` once the element is in the page, `update` when the data changes, and `destroy` before the element goes away. The chart owns everything inside its element; keep your own markup outside it.
