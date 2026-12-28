# `@axylo/svelte`

## Install

In a Svelte `^5.63.0` app, install from the registry once all matching 1.0.0 packages are available:

```sh
npm install axylo@1.0.0 @axylo/ssr@1.0.0 @axylo/framework-core@1.0.0 @axylo/svelte@1.0.0
```

For local testing before registry availability, use [matching local packages and peer versions](https://gqsnt.github.io/axylo/docs/frameworks.html#source-build-and-local-packages).

Load `axylo/style.css` once on the client. If TypeScript checks side-effect imports and your bundler supplies no CSS types, add `declare module "axylo/style.css";` to an application `.d.ts` file or use a stylesheet link.

The compatibility bounds apply to the documented client lifecycle; tested versions and unqualified combinations are listed in the integration guide.

Mount an Axylo chart in Svelte `^5.63.0` with the `use:axylo` action.

```svelte
<script>
  import { axylo } from '@axylo/svelte';
  import { lineDriver } from 'axylo/charts/line';
  import 'axylo/style.css';

  let options = {
    label: 'Monthly revenue',
    data: { x: [1, 2, 3], series: [{ name: 'Revenue', values: [10, 24, 19] }] }
  };
</script>

<div use:axylo={{ driver: lineDriver, options }}></div>
```

The named actions come with their drivers bound: `axyloArea`, `axyloBar`,
`axyloDonut`, `axyloHistogram`, `axyloLine`, `axyloPie`, `axyloScatter`, and
`axyloWaterfall`. Import `axyloLine` and use `<div use:axyloLine={{ options }}></div>`
to mount the same line chart. Use `createSvelteChartAction(driver)` to bind a
driver to your own action.

The action updates the chart when you replace `options`, resizes it when
`size.width` or `size.height` changes, and destroys it when Svelte removes the
host. Pass an `events` object for chart callbacks. A server-rendered frame is
eligible for hydration by default. Set `hydrate: false` to mount directly.

For manual lifecycle control, call `createAxyloState(config)`, then call
`state.mount(node)` in `onMount` and return `() => state.destroy()` for cleanup.
Pass reactive configuration changes to `state.update(config)`. The state
exposes the nullable `chart` handle and the methods `resize(width?, height?)`,
`openTable(page?)`, `closeTable()`, and `focusPoint(index?)`.

The package exports the types `AxyloActionParams`, `AxyloControllerConfig`,
`AxyloState`, `AxyloSvelteProps`, and `AxyloSvelteActionResult`.
