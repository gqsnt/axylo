# @axylo/vue

Vue components and a composable for [Axylo](https://www.npmjs.com/package/axylo) charts.

```sh
npm install axylo @axylo/vue
```

```sh
bun add axylo @axylo/vue
```

Vue 3.3 or later.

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

`AxyloLine`, `AxyloArea`, `AxyloBar`, `AxyloScatter`, `AxyloHistogram`, `AxyloWaterfall`, `AxyloPie`, `AxyloDonut`, `AxyloGauge` and `AxyloRadar` are ready to use. For any other chart, pass its driver to `AxyloChart`, as in `<AxyloChart :driver="heatmapDriver" … />`, or name it once with `createVueChart(driver)`.

The chart updates when `options` is a new object. Create `features` once, because a new array mounts the chart again. To draw into an element of your own, use `useAxyloChart(element, config)`.

While data loads, pass `null` as `options`. Options the chart refuses leave the last good chart in place and go to the `error` and `diagnostic` events. The `#tooltip="{ hover }"` slot draws the tooltip's contents.

[Guide](https://gqsnt.github.io/axylo/docs/vue.html) · [Example app](https://github.com/gqsnt/axylo/tree/main/examples/vue) · [Every chart](https://gqsnt.github.io/axylo/gallery/)

## License

MIT
