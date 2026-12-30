# Vue

```sh
npm install axylo @axylo/vue
```

Vue 3.3 and later are supported. The [Vue example](../../examples/vue/src/App.vue) is a complete project.

## A chart as a component

```vue
<script setup lang="ts">
import { AxyloLine } from "@axylo/vue";
import type { LineOptions } from "axylo/charts/line";
import { legend } from "axylo/features/chrome";
import { interactive } from "axylo/features/interactive";
import "axylo/style.css";

const props = defineProps<{ options: LineOptions }>();
const features = [...interactive(), legend()];
</script>

<template>
  <AxyloLine class="plot" :options="props.options" :features="features" />
</template>
```

Give `.plot` a height in your stylesheet. The chart updates when `options` is a new object, so use `computed` or `shallowRef` for it. A deep `ref` would wrap every column in a proxy.

Use `AxyloChart` with a `driver` for charts without a component of their own, or name one with `createVueChart(driver)`.

## Events and the chart itself

The component emits `ready` with the chart, and `focus`, `select`, `hover`, `view` and `diagnostic`. A template ref gives you `getChart()`, `resize()`, `openTable()`, `closeTable()` and `focusPoint()`.

## A chart in your own element

```vue
<script setup lang="ts">
import { onBeforeUnmount, shallowRef, watch } from "vue";
import { useAxyloChart } from "@axylo/vue";
import { lineDriver, type LineOptions } from "axylo/charts/line";
import "axylo/style.css";

const props = defineProps<{ options: LineOptions }>();
const host = shallowRef<HTMLDivElement | null>(null);
const chart = useAxyloChart(host, () => ({ driver: lineDriver, options: props.options }));

watch(() => props.options, () => chart.sync());
onBeforeUnmount(chart.destroy);
</script>

<template>
  <div ref="host" class="plot" />
</template>
```

The composable draws the chart when the component mounts. Call `sync()` when the configuration or the element changes.

## Server rendering

The component renders its empty element on the server and draws in the browser. To send the drawn chart in the page, [render it with `@axylo/ssr`](ssr-web-components.md#server-rendering).
