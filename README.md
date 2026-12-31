<h1><img src="website/assets/icon.svg" width="36" height="36" alt="" align="top"> Axylo</h1>

[![npm](https://img.shields.io/npm/v/axylo.svg)](https://www.npmjs.com/package/axylo)
[![CI](https://github.com/gqsnt/axylo/actions/workflows/ci.yml/badge.svg)](https://github.com/gqsnt/axylo/actions/workflows/ci.yml)
[![Node](https://img.shields.io/badge/node-%3E%3D22.18-blue.svg)](https://github.com/gqsnt/axylo/blob/main/package.json)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/gqsnt/axylo/blob/main/LICENSE)

**Good charts. Room to grow.**

Axylo is a TypeScript charting library that draws SVG. Its charts look right with no configuration, can be read without a mouse, and only ship what you import.

[Documentation](https://gqsnt.github.io/axylo/docs/) · [Gallery](https://gqsnt.github.io/axylo/gallery/) · [Benchmarks](https://gqsnt.github.io/axylo/benchmarks/) · [Examples](examples)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/preview-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="docs/preview-light.png">
  <img src="docs/preview-light.png" alt="Axylo: good charts, room to grow. A line chart of revenue by plan with direct labels and a tooltip that names the day and both values" width="800">
</picture>

```sh
npm install axylo
```

```sh
pnpm add axylo    # or: bun add axylo / yarn add axylo
```

## Quick start

Give the chart an element with a height, and import the stylesheet once.

```html
<div id="chart" style="height: 280px"></div>
```

```ts
import "axylo/style.css";
```

```ts
import { line } from "axylo";

const data = {
  x: [1, 2, 3, 4],
  series: [
    { name: "Checkout", values: [180, 230, 215, 195] },
    { name: "Search", values: [120, 155, 140, 130] },
  ],
};

const chart = line(document.getElementById("chart")!, {
  label: "Response time by service",
  data,
  yFormat: (value) => value + " ms",
});
```

That chart has a tooltip, a guide, a legend and direct labels. It reads with the arrow keys, describes itself, and follows your page's font and colour scheme. The page downloads 28.0 KiB of JavaScript, minified and gzipped, and a 2.9 KiB stylesheet.

`chart` is the handle: `chart.update(options)` draws new data, `chart.openTable()` shows the numbers as a table, and `chart.destroy()` cleans up.

### Choose what you ship

Import a chart from its own entry and list its features.

```ts
import { line } from "axylo/charts/line";
import { animate } from "axylo/features/animate";
import { annotations, legend } from "axylo/features/chrome";
import { interactive } from "axylo/features/interactive";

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

With these features, the page downloads 31.0 KiB of JavaScript. Without any, it is 15.0 KiB, and with a tooltip, zoom and streaming 26.4 KiB. [All sizes](https://gqsnt.github.io/axylo/docs/stability.html#size)

## With your framework

| | Install | Example app |
|---|---|---|
| React 18, 19 | `npm install axylo @axylo/react` | [react](examples/react) |
| Vue 3.3+ | `npm install axylo @axylo/vue` | [vue](examples/vue) |
| Svelte 5 | `npm install axylo @axylo/svelte` | [svelte](examples/svelte) |
| Solid 1.8+, 2 | `npm install axylo @axylo/solid` | [solid](examples/solid) |
| Preact 10.19+, 11 | `npm install axylo @axylo/preact` | [preact](examples/preact) |
| Custom element | `npm install axylo @axylo/web-components` | [web-component](examples/web-component) |
| Server rendering | `npm install axylo @axylo/ssr` | [ssr](examples/ssr) |

```tsx
import { AxyloLine } from "@axylo/react";
import { interactive } from "axylo/features/interactive";
import "axylo/style.css";

const features = [...interactive()];

<AxyloLine className="chart" options={options} features={features} />
```

Every package takes the same options, so a chart moves between frameworks unchanged. For anything else, [the lifecycle is three calls](https://gqsnt.github.io/axylo/docs/frameworks.html#without-a-package).

## Why Axylo

- **33 chart types**, from lines and bars to sankeys and treemaps, that share one set of conventions.
- **True to the data.** A missing value is a gap, never a zero. What cannot be drawn as given is reported with a [documented code](https://gqsnt.github.io/axylo/docs/diagnostics.html).
- **Accessible by design.** Keyboard reading, a written summary and a data table on every full chart, designed against WCAG 2.2 AA. [What is tested, and what is not yet](https://gqsnt.github.io/axylo/docs/accessibility.html).
- **Built for real pages.** Works under a strict Content Security Policy, renders on the server, adopts that markup in the browser, and has no runtime dependencies.
- **Fast where it adds up.** Main-thread time for the same line charts, against the libraries' own recommended settings:

| | Axylo | uPlot | Chart.js | ECharts |
|---|--:|--:|--:|--:|
| Draw 24 charts | **15.1 ms** | 33.1 ms | 65.9 ms | 88.6 ms |
| Update 24 charts | **6.28 ms** | 13.4 ms | 34.8 ms | 48.8 ms |
| Append to a stream | **0.93 ms** | 2.43 ms | 3.83 ms | 4.04 ms |
| Draw 100,000 points | 14.0 ms | **9.15 ms** | 26.0 ms | 57.0 ms |

Medians of 15 runs in Chrome 159. uPlot is also smaller to download. [All results](https://gqsnt.github.io/axylo/benchmarks/), [method and harness](benchmarks).

## Try it from source

You need Node 22.18 or later.

```sh
git clone https://github.com/gqsnt/axylo.git
cd axylo
npm ci
npm run build
npm run example react
```

The last command installs an [example app](examples) from the packages you just built, as npm would, and starts it; run `bun run example react` to use Bun, or `node examples/run.mjs react --pnpm` for pnpm.

## Packages

| Package | |
|---|---|
| [`axylo`](packages/axylo) | The charts, their features and the shared runtime |
| [`@axylo/react`](packages/react), [`vue`](packages/vue), [`svelte`](packages/svelte), [`solid`](packages/solid), [`preact`](packages/preact) | Components, hooks and actions |
| [`@axylo/web-components`](packages/web-components) | The `<axylo-chart>` element |
| [`@axylo/ssr`](packages/ssr) | Rendering on the server and adoption in the browser |
| [`@axylo/framework-core`](packages/framework-core) | The lifecycle the framework packages share |

## Contributing

[CONTRIBUTING.md](CONTRIBUTING.md) gets you from a clone to a passing test run, and [docs/design.md](docs/design.md) explains why Axylo is built the way it is.

[MIT](LICENSE)
