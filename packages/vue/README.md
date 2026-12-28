# `@axylo/vue`

## Install

In a Vue `^3.5.48` app, install from the registry once all matching 1.0.0 packages are available:

```sh
npm install axylo@1.0.0 @axylo/ssr@1.0.0 @axylo/framework-core@1.0.0 @axylo/vue@1.0.0
```

For local testing before registry availability, use [matching local packages and peer versions](https://gqsnt.github.io/axylo/docs/frameworks.html#source-build-and-local-packages).

Load `axylo/style.css` once on the client. If TypeScript checks side-effect imports and your bundler supplies no CSS types, add `declare module "axylo/style.css";` to an application `.d.ts` file or use a stylesheet link.

The compatibility bounds apply to the documented client lifecycle; tested versions and unqualified combinations are listed in the integration guide.

Vue bindings for Axylo. The peer dependencies are Vue `^3.5.48`, `axylo`, and `@axylo/framework-core`. Framework core also requires `@axylo/ssr` for client hydration.

## Component

```vue
<script setup lang="ts">
import { lineDriver } from "axylo/charts/line";
import { AxyloChart } from "@axylo/vue";
import "axylo/style.css";

const options = {
  label: "Orders",
  data: { x: [1, 2, 3], series: [{ name: "Orders", values: [4, 7, 5] }] },
};
const size = { width: 640, height: 360 };
</script>

<template>
  <AxyloChart :driver="lineDriver" :options="options" :size="size" />
</template>
```

`AxyloChart` also accepts `features`, `theme`, `focusable`, and `hydrate`. It emits `ready` with the chart handle, plus `focus`, `select`, `hover`, `view`, and `diagnostic`. The component ref exposes `getChart()`, `resize()`, `openTable()`, `closeTable()`, and `focusPoint()`.

## Composable and `shallowRef`

Use the composable when you own the host. This setup uses `lineDriver`, `options`, and `size` from the component example.

```vue
<script setup lang="ts">
import { onBeforeUnmount, shallowRef, watch } from "vue";
import { useAxyloChart } from "@axylo/vue";

// Use the lineDriver import and the options and size definitions above.
const host = shallowRef<HTMLDivElement | null>(null);
const chartOptions = shallowRef(options);
const chart = useAxyloChart(host, () => ({
  driver: lineDriver,
  options: chartOptions.value,
  size,
}));
watch(chartOptions, chart.sync, { flush: "post" });
onBeforeUnmount(chart.destroy);
</script>

<template>
  <div ref="host" />
</template>
```

`useAxyloChart(host, getConfig)` attempts to mount in `onMounted`. Call `sync()` when config changes or when the host and config become available after mount. The composable also returns `getChart()`, `resize()`, `openTable()`, `closeTable()`, `focusPoint()`, and `destroy()`. Keep a stable host for its lifetime and call `destroy()` on teardown. Use `shallowRef` for options and large datasets to avoid deep proxying, and replace the options object to trigger an update. Keep driver, features, and theme references stable to avoid remounts.

## Tree-shakable chart wrappers

Import the chart wrappers you use from `@axylo/vue`. Each wrapper binds its driver and accepts the corresponding chart options along with the other `AxyloChart` props and events. Bundlers can omit unused wrappers and their drivers.

```vue
<script setup lang="ts">
import { AxyloArea, AxyloHistogram } from "@axylo/vue";

const areaOptions = {
  data: { x: [1, 2, 3], series: [{ name: "Orders", values: [4, 7, 5] }] },
};
const histogramOptions = { values: [4, 7, 5, 5, 8], bins: 3 };
</script>

<template>
  <AxyloArea :options="areaOptions" />
  <AxyloHistogram :options="histogramOptions" />
</template>
```

| Example wrapper | Driver import |
| --- | --- |
| `AxyloLine` | `lineDriver` from `axylo/charts/line` |
| `AxyloBar` | `barDriver` from `axylo/charts/bar` |
| `AxyloScatter` | `scatterDriver` from `axylo/charts/scatter` |
| `AxyloDonut` | `donutDriver` from `axylo/charts/donut` |
| `AxyloArea` | `areaDriver` from `axylo/charts/area` |
| `AxyloHistogram` | `histogramDriver` from `axylo/charts/histogram` |

Use `createVueChart(driver)` from `@axylo/vue` to create a wrapper for another driver. The package also exports the types `AxyloChartHandle`, `AxyloChartProps`, `AxyloControllerConfig`, `AxyloVueChartProps`, `AxyloVueProps`, and `UseAxyloChartReturn`.

## SSR adoption and CSP

Render the chart with `renderToString` from `@axylo/ssr` and place its HTML directly inside the chart host. Use the composable with a host that preserves the server figure through Vue's initial mount or hydration. The controller adopts a compatible `data-axylo-ssr` figure by default. Use matching driver, options, and dimensions on the server and client. If the frame is incompatible, the controller replaces it on first paint. Set `hydrate: false` for a fresh mount.

For a strict `style-src 'self'` policy, serve `axylo/style.css` as a same-origin linked stylesheet and use features from `axylo/features/external-css`. Style the host through a CSS class.
