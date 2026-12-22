# Axylo

**Good charts. Room to grow.**

Axylo is an SVG-first, zero-runtime-dependency TypeScript charting library. Start with thoughtful interactive defaults, then compose only the charts and features your application needs.

[**Explore the live experiences**](https://gqsnt.github.io/axylo/) · [Documentation](https://gqsnt.github.io/axylo/docs/) · [Chart gallery](https://gqsnt.github.io/axylo/gallery/) · [Performance comparisons](https://gqsnt.github.io/axylo/performance/) · [Bundle evidence](https://gqsnt.github.io/axylo/benchmarks/)

| Experience | What it shows |
|---|---|
| **One** | A real default chart with keyboard readings and a data table, with a small API surface. |
| **Pulse** | A dashboard that scales from 4 to 100 independent chart instances. |
| **Observatory** | Dense historical data, streaming and linked interaction. |
| **Evolution** | An application growing through independently measured feature combinations. |

The examples run Axylo itself, using synthetic data. They are interactive demonstrations, not comparative performance claims.

## Why Axylo?

- **Thoughtful defaults.** Responsive SVG charts, named figures, tooltips, keyboard interaction, and on-demand tables. [Accessibility and evidence](apps/docs/pages/accessibility.md).
- **Pay for what you use.** Convenient root imports, lean chart entries, explicit feature composition, and tree-shakable production bundles.
- **Designed to grow.** Streaming, synchronization, export, server rendering and framework adapters live alongside everyday chart types.
- **Evidence over slogans.** [Explore the complete C100 Bench v3 comparisons](https://gqsnt.github.io/axylo/performance/) across 30 workloads, five comparison lenses, desktop and Retina profiles, plus the SVG-floor reference. Historical CPU and memory measurements are labeled with their exact revision; the packed bundle receipt measures the current preview.

At the recorded [C100 benchmark checkpoint](https://gqsnt.github.io/axylo/performance/), the 24-line-chart desktop GPU workload measured **4.29 ms** of main-thread CPU for Axylo, versus 7.68 ms for uPlot, 31.7 ms for Chart.js and 75.2 ms for ECharts. Retained JS heap was 870 KiB for Axylo, versus 1.08, 4.36 and 18.0 MiB respectively. These are historical default-lens medians from Chrome 158, not current-release timing or time-to-paint claims; the explorer includes the other lenses, competing libraries' wins, and measurement limitations.

> **Source preview:** the workspace currently uses version `0.0.0`. The public site is a preview, not a published stable npm release. [Try the current packed core](https://gqsnt.github.io/axylo/packages/axylo-0.0.0.tgz) in a test application.

## Quickstart

Clone this repository and run `npm ci && npm run build` with Node.js 24. In a TypeScript application that resolves the built `axylo` package, copy `node_modules/axylo/dist/style.css` to `/assets/axylo.css` on the same origin. Add this markup before your bundled module runs. Set the host height in your application stylesheet, for example `#chart { height: 280px; }`.

```html
<link rel="stylesheet" href="/assets/axylo.css">
<div id="chart"></div>
```

### Root line with defaults

The root line includes a tooltip and snapped guide. With two series it also displays a legend.

```ts
import { line } from "axylo";

const data = {
  x: [1, 2, 3, 4],
  series: [
    { name: "Checkout", values: [180, 230, 215, 195] },
    { name: "Search", values: [120, 155, 140, 130] },
  ],
};

line(document.getElementById("chart")!, {
  label: "Response time by service",
  data,
  yFormat: (value) => value + " ms",
});
```

### Lean line with selected features

Use the same host and stylesheet with this module. The lean entry starts with the chart alone. An explicit feature list also replaces the defaults on a root line. Spread `interactive()` into the list and include `legend()` to keep both when adding an annotation. Opt in with `animate()` for entry and update motion that respects reduced motion and forced colours.

```ts
import { line } from "axylo/charts/line";
import { animate } from "axylo/features/animate";
import { annotations, interactive, legend } from "axylo/features/external-css";

// Link axylo/style.css on the page before mounting this chart.
const data = {
  x: [1, 2, 3, 4],
  series: [
    { name: "Checkout", values: [180, 230, 215, 195] },
    { name: "Search", values: [120, 155, 140, 130] },
  ],
};

line(
  document.getElementById("chart")!,
  {
    label: "Response time by service",
    data,
    yFormat: (value) => value + " ms",
  },
  {
    features: [
      ...interactive(),
      legend(),
      annotations({ items: [{ kind: "line", axis: "y", value: 200, label: "Objective" }] }),
      animate(),
    ],
  },
);
```

The external CSS factories use the host's stylesheet and support a strict `style-src 'self'` policy. Link the sheet inside each shadow root that contains a chart. Full charts provide a named figure, a summary, keyboard readings and an on-demand data table. WCAG 2.2 AA is the accessibility target. The conformance guide reports the evidence per criterion. [Accessibility](apps/docs/pages/accessibility.md) · [Conformance](apps/docs/pages/conformance.md)

## Smaller entries, dense data and server rendering

- **Smallest line.** `axylo/charts/line-base` is an experimental line with axes, summary, keyboard readings and table, and no feature system. See the [current bundle evidence](https://gqsnt.github.io/axylo/benchmarks/) for its size. [Line guide](apps/docs/pages/line.md)
- **Editorial defaults.** The root `line` adds compact ticks, calendar time, end-of-line labels, size buckets and a title, subtitle and source frame. The lean entries leave them out. [Line guide](apps/docs/pages/line.md)
- **Dense scatter.** `pixelCull: true` merges the covered interiors of a dense cloud, still in SVG. [Scatter guide](apps/docs/pages/scatter.md)
- **Motion policy.** `animate()` supplies chart-specific motion, including keyed bubble and hierarchy updates, lollipop stems, funnel stages, and bullet measures. [Updating guide](apps/docs/pages/updating.md)
- **Server adoption.** `hydrate` from `@axylo/ssr/client` adopts a matching server figure without replacing its nodes. [Getting started](apps/docs/pages/getting-started.md)
- **Export.** `axylo/export` provides `toSvgString`, `exportSvg`, `exportPng` and `toCsv`. Standalone SVG carries resolved paint and scoped fragment IDs, and a dark chart gets a backdrop unless `background` says otherwise. [Package guide](packages/axylo/README.md#export)
- **No import-time work.** Packed tests verify that unused imports disappear from production bundles, including with pure annotations ignored. [Size caps](scripts/size-caps.json)

## Catalog

| Family | Available charts and presets |
|---|---|
| Trends and comparisons | Line, area, ThemeRiver, bar, waterfall, lollipop, dumbbell, slope, candlestick, layered Cartesian |
| Distributions and grids | Histogram, box plot, violin, ridgeline, horizon, scatter, bubble, heatmap, calendar |
| Parts and indicators | Donut, pie, radar, polar bar, rose, gauge, bullet, funnel, pyramid |
| Hierarchy and relationships | Treemap, sunburst, tree, dendrogram, icicle, graph, Sankey, chord, parallel coordinates |
| Compact | Line, area and bar sparklines |

## Packages

| Package | Use |
|---|---|
| `axylo` | Browser charts, chart drivers and the shell. Use `axylo/charts/*` and `axylo/features/*` for composition. Separate entries include `axylo/stats`, `axylo/sync` and `axylo/export`. |
| `@axylo/ssr` | Server-side chart and table rendering. Client hydration lives in `@axylo/ssr/client` and adopts a matching server figure in place. |
| `@axylo/web-components` | Register the `<axylo-chart>` custom element in a browser application. |
| `@axylo/react`, `@axylo/vue`, `@axylo/preact`, `@axylo/solid`, `@axylo/svelte` | Framework-specific chart adapters; preview packages. |
| `@axylo/framework-core` | Shared adapter lifecycle support. |

[Getting started](apps/docs/pages/getting-started.md) · [Working examples](apps/docs/examples/) · [Public exports](packages/axylo/package.json) · [Bench v3 methodology](bench/ref/spec/v3/manifest.mjs) · [Release status](STATUS.md)

## Develop and verify

```sh
npm ci
npm run build
npm run typecheck
npm test
npm run test:dist
npm run size
npm run docs:build
node apps/gallery/build.mjs
node apps/showcase/build.mjs
node apps/showcase/performance/build.mjs
node scripts/assemble-pages.mjs
```

See [maintainer notes](docs/maintainers.md) for the public site, release checks, and historical research. Licensed under [MIT](LICENSE).
