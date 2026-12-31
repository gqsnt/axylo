# Svelte

```sh
npm install axylo @axylo/svelte
```

Svelte 5 is supported. The [Svelte example](../../examples/svelte/src/App.svelte) is a complete project.

## A chart as an action

Charts are actions, so the element stays yours to place and style.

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

Give `.plot` a height in your stylesheet. The chart updates when `options` is a new object, so derive it with `$derived` or keep it in `$state.raw`. Deep `$state` would wrap every column in a proxy.

Use the `axylo` action with a `driver` for charts without an action of their own, or name one with `createSvelteChartAction(driver)`.

## Events and the chart itself

Pass `onReady` to receive the chart, `events` with callbacks for its [events](frameworks.md#events) `focus`, `select`, `hover`, `view` and `diagnostic`, and `onError` for [options it refused](frameworks.md#loading-and-refused-options).

To hold the chart in your own code instead, `createAxyloState(config)` returns an object with `mount(node)`, `update(config)`, `destroy()` and the current `chart`.

## Your own tooltip

Pass a snippet as `tooltip` to replace what the tooltip shows. It needs `interactive()` or `tooltip()` in `features`.

```svelte
<script lang="ts">
  import { axyloLine } from "@axylo/svelte";
  import type { LineOptions } from "axylo/charts/line";
  import { interactive } from "axylo/features/interactive";

  const { options }: { options: LineOptions } = $props();
  const features = interactive();
</script>

{#snippet tooltip(hover)}
  <strong>{hover.header}</strong>
  {#each hover.rows as row (row.name)}<div>{row.name}: {row.value}</div>{/each}
{/snippet}

<div class="plot" use:axyloLine={{ options, features, tooltip }}></div>
```

The snippet is mounted for each reading, so keep state outside it.

## Server rendering

Actions run in the browser only. When the element already holds a chart [rendered with `@axylo/ssr`](ssr-web-components.md#server-rendering), the action adopts it. Pass `hydrate: false` to draw afresh.
