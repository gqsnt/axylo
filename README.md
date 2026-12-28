# Axylo

**Good charts. Room to grow.**

Axylo is an SVG-first, zero-runtime-dependency TypeScript charting library. Start with thoughtful interactive defaults, then compose only the charts and features your application needs.

[**Explore the live experiences**](https://gqsnt.github.io/axylo/) · [Documentation](https://gqsnt.github.io/axylo/docs/) · [Framework integrations](https://gqsnt.github.io/axylo/docs/frameworks.html) · [Chart gallery](https://gqsnt.github.io/axylo/gallery/) · [Performance comparisons](https://gqsnt.github.io/axylo/performance/) · [Bundle evidence](https://gqsnt.github.io/axylo/benchmarks/)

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

> **Unpublished v1 candidate.** Core, SSR, Web Components, the shared controller and five framework adapters are coordinated `1.0.0` candidates with documented peer bounds. See [release status and limits](docs/status.md).

## Use Axylo

| What you're building | Start here |
|---|---|
| A chart in any browser application | [Core quickstart](#quickstart) · [Data and options](https://gqsnt.github.io/axylo/docs/data.html) |
| React, Vue, Svelte, Solid or Preact | [Framework integration guides](https://gqsnt.github.io/axylo/docs/frameworks.html) |
| Server-rendered HTML or a custom element | [SSR and Web Components](https://gqsnt.github.io/axylo/docs/ssr-web-components.html) |
| A dashboard or analytical app | [Interactive experiences](https://gqsnt.github.io/axylo/) · [Chart catalog](https://gqsnt.github.io/axylo/gallery/#/31) |
| Accessibility, themes and sharing data | [Accessibility](https://gqsnt.github.io/axylo/docs/accessibility.html) · [Theming](https://gqsnt.github.io/axylo/docs/theming.html) · [Updating](https://gqsnt.github.io/axylo/docs/updating.html) |

## Quickstart

Install the packed core in your application. Download `axylo-1.0.0.tgz` from [Pages package evidence](https://gqsnt.github.io/axylo/benchmarks/) if that revision is deployed, or build it locally with Node.js 24 by running `npm ci`, `npm run build` and `npm pack ./packages/axylo` in this checkout. Copy the tarball to the application directory and run

```sh
npm install ./axylo-1.0.0.tgz
```

Use an ESM bundler. For [CSS imports](apps/docs/pages/getting-started.md#the-first-chart), use `import "axylo/style.css"` once and omit the link below. Otherwise copy `node_modules/axylo/dist/style.css` to `/assets/axylo.css` on the same origin. Give the host a height in your application stylesheet, for example `#chart { height: 280px; }`. Add this markup before the bundled module runs.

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

The external CSS factories use the host's stylesheet and support a strict `style-src 'self'` policy. Link the sheet inside each shadow root that contains a chart. Full charts provide a named figure, a summary, keyboard readings and an on-demand data table. WCAG 2.2 AA is the accessibility target. The conformance guide explains what is and is not qualified; the historical checker currently counts no per-criterion evidence for this revision. [Accessibility](apps/docs/pages/accessibility.md) · [Conformance](apps/docs/pages/conformance.md)

## Repository map

This is one monorepo, not several versions of Axylo.

| Directory | What's there |
|---|---|
| [packages/](packages/) | The charting core, SSR, Web Components and five framework adapters with their shared adapter runtime. |
| [apps/](apps/) | The public site, documentation, performance presentation and chart gallery. |
| [examples/](examples/) | Minimal real consumer examples, tested from the packed core package. |
| [docs/](docs/README.md) | Contributor orientation, architecture decisions, product contracts and release status. |
| [bench/](bench/README.md) | Current reference benchmark (v3), lower-level measurement and regression harness. |
| [tests/](tests/) | Packed-package consumer, bundler and browser tests. |
| [acceptance/](acceptance/README.md) | Strict historical release-evidence audit, pending migration to the current source model. |
| [scripts/](scripts/) · [tools/](tools/) | Build, packaging, bundle measurement, site assembly and local verification. |

Inside `packages/axylo/src`, chart drivers define the chart families, `features` compose opt-in behavior, `shell` owns the lifecycle and shared document services, and `theme` owns visual tokens. Adapters connect framework state to the same chart runtime.

## Develop and verify

```sh
npm ci
npm run build
npm run typecheck
npm test
npm run test:dist
npm run size -- --check
```

[Developer guide and archive policy](docs/maintainers.md) · [Current release status](docs/status.md) · [Changelog](CHANGELOG.md)

Licensed under [MIT](LICENSE).
