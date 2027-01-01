# @axylo/svelte

Svelte actions for [Axylo](https://www.npmjs.com/package/axylo) charts.

```sh
npm install axylo @axylo/svelte
```

```sh
bun add axylo @axylo/svelte
```

Svelte 5.

```svelte
<script lang="ts">
  import { axyloLine } from "@axylo/svelte";
  import type { LineOptions } from "axylo/charts/line";
  import { legend } from "axylo/features/chrome";
  import { interactive } from "axylo/features/interactive";
  import "axylo/style.css";

  const { options }: { options: LineOptions } = $props();
  const features = [...interactive(), legend()];
</script>

<div class="plot" use:axyloLine={{ options, features }}></div>
```

`axyloLine`, `axyloArea`, `axyloBar`, `axyloScatter`, `axyloHistogram`, `axyloWaterfall`, `axyloPie`, `axyloDonut`, `axyloGauge` and `axyloRadar` are ready to use. For any other chart, pass its driver to the `axylo` action, as in `use:axylo={{ driver: heatmapDriver, options }}`, or name it once with `createSvelteChartAction(driver)`.

The chart updates when `options` is a new object. Create `features` once, because a new array mounts the chart again.

While data loads, pass `null` as `options`. Options the chart refuses leave the last good chart in place and go to `onError` and `events.diagnostic`. A `tooltip` snippet draws the tooltip's contents.

[Guide](https://gqsnt.github.io/axylo/docs/svelte.html) · [Example app](https://github.com/gqsnt/axylo/tree/main/examples/svelte) · [Every chart](https://gqsnt.github.io/axylo/gallery/)

## License

MIT
