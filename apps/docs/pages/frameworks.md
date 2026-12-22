# Framework integrations

Axylo owns the contents of a chart's host element. Your application framework owns the host, application state and surrounding UI. The same chart drivers, feature plugins, stylesheet and accessibility behaviour are available through every supported integration. No separate framework-specific rendering engine is involved.

## Choose your integration

| Environment | Source-preview adapter | Peer range declared |
| --- | --- | --- |
| [React](react.md) | `@axylo/react` | React ≥ 18 |
| [Vue](vue.md) | `@axylo/vue` | Vue ≥ 3.3 |
| [Svelte](svelte.md) | `@axylo/svelte` | Svelte ≥ 4 |
| [Solid](solid.md) | `@axylo/solid` | Solid ≥ 1.8 |
| [Preact](preact.md) | `@axylo/preact` | Preact ≥ 10 |
| [Server rendering](ssr-web-components.md#server-rendering) | `@axylo/ssr` | Axylo core |
| [Custom element](ssr-web-components.md#web-components) | `@axylo/web-components` | Axylo core; browser Custom Elements |
| Any other framework | `axylo` | Standard browser APIs |

**Preview status.** All workspace packages currently use version `0.0.0`. The [Pages preview](https://gqsnt.github.io/axylo/benchmarks/) exposes the core, SSR and Web Components tarballs built by the packed-distribution test path. The five framework adapters and `@axylo/framework-core` are developed in this repository but are not published to npm or included in those tarballs. The peer ranges in this table are manifest declarations, not a fully tested compatibility matrix. The framework adapters have source-level type and lifecycle tests; these documentation snippets illustrate their current API, not a promise of production readiness across all framework versions.

If you only want to use Axylo in your existing app today, the core Pages preview and the manual lifecycle below need no adapter. Use the adapter-specific guides when working with a source build.

## One chart, two ways to mount

The core root API gives you a chart with interactive defaults. In a component, mount the chart when its host exists, replace the options object to update it, and destroy the chart before the host is removed.

[example: lifecycle](../examples/lifecycle.ts)

The named framework components and actions instead bind an individual chart **driver**. They manage mounting, updates and disposal. A driver-bound wrapper does not automatically add the root chart's tooltip, snapped guide and legend. Pass feature plugins explicitly when you need them.

```ts
import { interactive, legend } from "axylo/features/external-css";

const features = [...interactive(), legend()];
```

Create this array once, outside reactive renders or effects. The wrapper can keep the same chart instance when it receives a new options object; changing the driver, features, theme or focusability may require a remount. Changing explicit size resizes the chart.

## Use the same chart options

Every adapter accepts the driver's options type. The guides use this common line example:

```ts
import type { LineOptions } from "axylo/charts/line";

export const orders: LineOptions = {
  label: "Orders by day",
  data: {
    x: [1, 2, 3],
    series: [{ name: "Orders", values: [4, 7, 5] }],
  },
  yFormat: (value) => value + " orders",
};

export const nextOrders: LineOptions = {
  ...orders,
  data: {
    x: [1, 2, 3, 4],
    series: [{ name: "Orders", values: [4, 7, 5, 9] }],
  },
};
```

Pass `orders` initially and `nextOrders` as a new options prop when your application data changes. The guides show the component or action that consumes these options. Use typed arrays for dense numeric data if the driver supports them; avoid deep reactive proxies and do not mutate a borrowed column and assume the wrapper will detect it.

## Styles and sizing

Use the complete stylesheet once for your application. A bundler with CSS imports can resolve `import "axylo/style.css"`; alternatively copy the package's `dist/style.css` to a same-origin public asset and link it from the document head.

```css
.plot {
  width: 100%;
  height: 280px;
  min-width: 0;
}
```

When a wrapper accepts a host class (React, Vue, Preact), apply `plot` directly. Svelte actions attach to your own host. For Solid's driver-bound component, use a sized outer container and let the component's generated host fill it (see [Solid](solid.md)). Pass an explicit `size: { width: 640, height: 360 }` when deterministic dimensions are useful, including an SSR match.

The stylesheet follows the page's color scheme and inherits CSS tokens. Set tokens from your application stylesheet or a theme class; do not rebuild chart options just to toggle dark mode. With a strict `style-src 'self'` policy, link same-origin CSS and use features from `axylo/features/external-css` rather than inline host styling.

[Theming](theming.md) · [Accessibility](accessibility.md) · [Updating and streaming](updating.md)

## Available named wrappers

All five adapters provide bound line, area, bar, donut, histogram, pie, scatter and waterfall charts.

| Chart | Component in React, Vue, Solid, Preact | Svelte action |
| --- | --- | --- |
| Line | `AxyloLine` | `axyloLine` |
| Area | `AxyloArea` | `axyloArea` |
| Bar | `AxyloBar` | `axyloBar` |
| Donut | `AxyloDonut` | `axyloDonut` |
| Histogram | `AxyloHistogram` | `axyloHistogram` |
| Pie | `AxyloPie` | `axyloPie` |
| Scatter | `AxyloScatter` | `axyloScatter` |
| Waterfall | `AxyloWaterfall` | `axyloWaterfall` |
| Gauge, radar | `AxyloGauge`, `AxyloRadar` in React and Vue only | Use a driver with the generic action |

For a driver without a named wrapper, use the generic `AxyloChart` component (or `use:axylo` action in Svelte) with the appropriate driver from `axylo/charts/*`. Each adapter also exports a driver-binding factory, described in its guide.

## Source build and local packages

Build the matching packages from the checkout:

```sh
git clone https://github.com/gqsnt/axylo.git
cd axylo
npm ci
npm run build
```

The adapters declare peers for `axylo` and `@axylo/framework-core`; framework core in turn requires the matching `@axylo/ssr` for client hydration. Your application must supply its real framework runtime. The workspace uses peer declarations and test fixtures, not a vendored copy of all five runtimes.

For local experimentation with a separate application, use your bundler's workspace resolution or create local tarballs from the matching built packages (core, SSR, framework core, and one adapter). These are source builds: do not assume that `npm install @axylo/react` from the registry will find this preview. For example, after building, `npm pack ./packages/react` packages the React adapter locally; it does not publish it. The adapter distribution path is not yet part of the three-package Pages preview verification.

## When you need a custom integration

The shared `@axylo/framework-core` source package provides lifecycle, event, sizing and hydration utilities used by adapters. If you have an existing component host and want to manage it yourself, the controller takes a driver and full configuration:

```ts
import { createAxyloController } from "@axylo/framework-core";
import { lineDriver } from "axylo/charts/line";
import type { LineOptions } from "axylo/charts/line";

export function attach(
  host: HTMLElement,
  options: LineOptions,
) {
  const controller = createAxyloController(host, {
    driver: lineDriver,
    options,
  });

  return {
    update(next: LineOptions) {
      controller.update({ driver: lineDriver, options: next });
    },
    destroy() {
      controller.destroy();
    },
  };
}
```

Call `attach` after the host mounts, use `update` when data changes and call `destroy` before unmount. The controller's `chart` handle is nullable; it also exposes `resize`. For custom adapters there are `bindFrameworkEvents`, `observeContainerSize`, `hasSsrFrame` and `mountOrHydrate` helpers. See the [framework-core source README](../../../packages/framework-core/README.md).

[React](react.md) · [Vue](vue.md) · [Svelte](svelte.md) · [Solid](solid.md) · [Preact](preact.md) · [SSR and Web Components](ssr-web-components.md)
