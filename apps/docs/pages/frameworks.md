# Framework integrations

Axylo owns the contents of a chart's host element. Your application framework owns the host, application state and surrounding UI. The same chart drivers, feature plugins, stylesheet and accessibility behaviour are available through every supported integration. No separate framework-specific rendering engine is involved.

## Choose your integration

| Environment | Package | Compatible peer ranges (npm semver) |
| --- | --- | --- |
| [React](react.md) | `@axylo/react` | React `^19.3.1` |
| [Vue](vue.md) | `@axylo/vue` | Vue `^3.5.48` |
| [Svelte](svelte.md) | `@axylo/svelte` | Svelte `^5.63.0` |
| [Solid](solid.md) | `@axylo/solid` | Solid `^1.9.21` or `^2.0.6` |
| [Preact](preact.md) | `@axylo/preact` | Preact `^11.3.0` |
| [Server rendering](ssr-web-components.md#server-rendering) | `@axylo/ssr` | Axylo core |
| [Custom element](ssr-web-components.md#web-components) | `@axylo/web-components` | Axylo core; browser Custom Elements |
| Any other framework | `axylo` | Standard browser APIs |

**Release scope.** All nine packages (core, SSR, Web Components, shared controller and five adapters) are unpublished `1.0.0` candidates. The [Pages preview](https://gqsnt.github.io/axylo/benchmarks/) currently exposes just the core, SSR and Web Components tarballs. The framework packages are not published to npm or included in those tarballs. Solid’s npm peer expression is `^1.9.21 || ^2.0.6`. For the other six packages use the matching local package instructions below.

The current packed-consumer gate checks the client lifecycle (line mount, in-place options and geometry update, disposal) in production and development bundles: React and React DOM 19.3.1 including StrictMode, Vue 3.5.48, Svelte 5.63.0 with its compiled action, Solid 1.9.21 and 2.0.6 with real reactive owners, and Preact 11.3.0. It also checks TypeScript strict consumer imports and malformed options against actual peer types in Bundler and NodeNext resolution. These are the exact tested versions, not a claim that every later semver-compatible version, every wrapper, framework-native server rendering/hydration path or every compiler/JSX/template combination has been tested. The declared peer bounds intentionally exclude older/unverified major versions. Use the independent SSR API or client-only mount where needed. See [release evidence](../../../docs/status.md).

The core lifecycle works without any adapter.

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

If your bundler handles CSS, use `import "axylo/style.css"` once. If TypeScript reports TS2882 on that import, add `declare module "axylo/style.css";` to an application `.d.ts` file. Alternatively, omit the import and link a same-origin copy of `node_modules/axylo/dist/style.css` in the document head.

```css
.plot {
  width: 100%;
  height: 280px;
  min-width: 0;
}
```

When a wrapper accepts a host class (React, Vue, Preact), apply `plot` directly. Svelte actions attach to your own host. For Solid, size the host directly (see [Solid](solid.md)). Pass an explicit `size: { width: 640, height: 360 }` when deterministic dimensions are useful, including an SSR match.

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

For example, build the local tarballs for a React application from the same checkout.

```sh
npm pack ./packages/axylo ./packages/ssr ./packages/framework-core ./packages/react
```

Copy all four tarballs to the application directory. In an app that already provides React and React DOM, run

```sh
npm install ./axylo-1.0.0.tgz ./axylo-ssr-1.0.0.tgz ./axylo-framework-core-1.0.0.tgz ./axylo-react-1.0.0.tgz
```

For another framework replace `react` in the package path and tarball name with `vue`, `svelte`, `solid` or `preact`. Supply the corresponding runtime (`solid-js` for Solid). Keep the shared controller and adapter at the same compatible v1 release. Both the shared controller and Svelte action use the SSR client entry.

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
