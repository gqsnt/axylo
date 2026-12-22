# Vue

`@axylo/vue` is a source-preview adapter for Vue (declared peer Vue ≥ 3.3). It is not published to the registry. See [source build and peer packages](frameworks.md#source-build-and-local-packages).

## Mount a line chart

Make a Vue 3 single-file component that receives the [shared driver options](frameworks.md#use-the-same-chart-options). The named component owns the chart lifecycle.

```vue
<script setup lang="ts">
import { AxyloLine } from "@axylo/vue";
import type { LineOptions } from "axylo/charts/line";
import { interactive, legend } from "axylo/features/external-css";
import "axylo/style.css";

const props = defineProps<{ options: LineOptions }>();
const features = [...interactive(), legend()];
</script>

<template>
  <AxyloLine
    class="plot"
    :options="props.options"
    :features="features"
  />
</template>
```

Use the [shared plot stylesheet](frameworks.md#styles-and-sizing). In the parent, keep large options in a `shallowRef` and assign a fresh options object when new data arrives. The wrapper tracks the options prop and updates the chart. When Vue removes the component it destroys the chart.

## When you own the host

```vue
<script setup lang="ts">
import { onBeforeUnmount, shallowRef, watch } from "vue";
import { useAxyloChart } from "@axylo/vue";
import { lineDriver, type LineOptions } from "axylo/charts/line";
import "axylo/style.css";

const props = defineProps<{ options: LineOptions }>();
const host = shallowRef<HTMLDivElement | null>(null);
const chart = useAxyloChart(host, () => ({
  driver: lineDriver,
  options: props.options,
}));

watch(() => props.options, () => chart.sync());
onBeforeUnmount(chart.destroy);
</script>

<template>
  <div ref="host" class="plot" />
</template>
```

The composable attempts to mount on `onMounted`. Call `sync()` when configuration changes or becomes available after mount, and `destroy()` at teardown. It exposes `getChart()`, `resize()`, `openTable()`, `closeTable()`, and `focusPoint()`.

## Events, refs and SSR

Use the generic `AxyloChart` with a `driver` prop or create your own bound component using `createVueChart(driver)`. The wrapper emits `ready`, `focus`, `select`, `hover`, `view`, and `diagnostic`. A component ref exposes the same chart methods as the composable.

For server-rendered charts, preserve the server figure inside the host on Vue's initial hydration, then use a client-side composable. The wrapper renders a host, not a server-generated SVG. See [SSR and hydration](ssr-web-components.md).

[Named wrappers and peer packages](frameworks.md) · [Vue adapter source README](../../../packages/vue/README.md)
