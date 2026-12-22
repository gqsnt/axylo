# Svelte

`@axylo/svelte` is a source-preview adapter (declared peer Svelte ≥ 4). It uses actions, not framework chart components. See [source build and peer packages](frameworks.md#source-build-and-local-packages).

## Mount a line chart

A Svelte component receives the [shared line options](frameworks.md#use-the-same-chart-options) and applies the named action to its own host.

```svelte
<script lang="ts">
  import { axyloLine } from "@axylo/svelte";
  import type { LineOptions } from "axylo/charts/line";
  import { interactive, legend } from "axylo/features/external-css";
  import "axylo/style.css";

  export let options: LineOptions;
  const features = [...interactive(), legend()];
</script>

<div class="plot" use:axyloLine={{ options, features }}></div>
```

This example uses the legacy `export let` component prop form supported in Svelte 4 and compatible legacy-mode Svelte 5 components. In a runes-mode component read reactive props from `$props()` instead.

Use the [shared plot stylesheet](frameworks.md#styles-and-sizing). The action receives updated parameters when the parent replaces `options`. The chart updates in place, an explicit size change resizes it, and Svelte calls the action's destroy method when the host disappears.

## Generic action and manual state

To bind a chart without a named action, supply its driver to `axylo`, for example `use:axylo={{ driver: lineDriver, options }}`. Use `createSvelteChartAction(driver)` if you want your own named action.

For manual lifecycle control, use `createAxyloState(config)`. Call `state.mount(node)` in `onMount`, return `() => state.destroy()` from the mount callback, and send full next configuration with `state.update(config)`. The state exposes the nullable `chart` handle, `resize()`, `openTable()`, `closeTable()`, and `focusPoint()`.

## Events and server rendering

Pass an `events` object with chart callbacks when using an action. Actions are invoked in the browser; preserving a matching server-rendered figure inside the host lets the action attempt adoption. Set `hydrate: false` for a fresh mount.

[SSR and hydration](ssr-web-components.md) · [Named actions and peer packages](frameworks.md) · [Svelte adapter source README](../../../packages/svelte/README.md)
