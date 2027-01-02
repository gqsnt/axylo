# Changelog

Notable changes to the Axylo packages, which share one version. Axylo follows [semantic versioning](https://semver.org).

## [1.1.1] - 2027-01-02

### Improved

- **Accessible data table (`chart.openTable()`).** Refined the default table presentation with a rounded scroll card, tinted caption bar, sticky muted column headers, `tabular-nums` alignment, subtle zebra striping and focus-tinted row hover, a compact row-count summary in the footer, and a right-aligned `Close` button.
- Pressing `Escape` while the data table is open closes it and returns focus to the chart.
- Time-series line charts label the first table column with `xAxis.label` or `"Date"` instead of `"X"`.
- The accessibility documentation example (`a11y-card`) now uses 240 daily points so multi-page table pagination (`Previous` / `Next`) can be tried directly on the docs site, and scoped prose table styles in the website stylesheet no longer override `.axylo-table`.

## [1.1.0] - 2026-12-31

### Breaking changes

- Area charts use `mode: "stacked"` in place of the boolean `stacked` option. Omit `mode` or use `"overlay"` for unstacked areas.
- Bar charts accept positions and series together at the top level or inside `data`. TypeScript rejects options that combine both forms.
- `@axylo/framework-core` exports `createAxyloController` and the adapter types. Use `axylo/hydrate` for direct hydration and server frame detection. The low-level adoption path and internal shell, line, zoom and Sankey helpers are private.

### Added

- Bar and area charts support `mode: "normalized"` for 100% stacks. The visible series at each position determine the shares, separately for gains and losses.
- `violin()` has a `trim` option that ends each shape at its smallest and largest sample.
- `axylo/hydrate` exports `hydrate` and `hasSsrFrame`. Framework packages and Web Components no longer need `@axylo/ssr`. The existing `@axylo/ssr/client` import still works.

- **Selection by pointer.** A click or a tap on a datum emits `select` with the same reading as Enter and Space. A drag that pans, zooms or brushes does not. In a treemap or a sunburst, a click selects a branch without opening it, which Enter still does. In a linked group, a click now selects in every chart, as the keyboard did.
- **Typed events.** `ChartEvents<Point>` types the detail of every chart event, in the framework packages and for the events `<axylo-chart>` emits. A chart also emits `ready` after its first paint.
- **Your own tooltip.** `tooltip({ render })` draws into the tooltip that Axylo places. The framework packages render it with your components: `renderTooltip` in React, Preact and Solid, a `tooltip` slot in Vue and a `tooltip` snippet in Svelte.
- **Richer `hover`.** The detail adds `header`, `rows`, `anchor`, `sourceIndex` and `seriesIndex`, also with `tooltip({ render: false })`. `tooltip({ text })` receives it as a second argument.
- **`defineFeatures()`** keeps the exact type of a feature list, so the chart you receive has what its features add.
- **Loading and errors in the framework packages.** `options` may be `null` or `undefined`. Refused options go to `onError` and `diagnostic` instead of throwing into your application, and the last good chart stays.
- **`@axylo/react`**: a `"use client"` entry, and `ssrHtml` to show and adopt a chart rendered on the server. `@axylo/preact` has `ssrHtml` too.
- **`@axylo/solid`**: renders its empty element on the server, passes on `class`, `style`, `id`, `data-*` and `aria-*`, and fills the element around it.
- **`<axylo-chart>`** adopts a chart from `@axylo/ssr` in its light DOM, emits `axylo-ready`, and is known to TypeScript's DOM types and, through `@axylo/web-components/react`, `/preact` and `/solid`, to JSX.
- **`@axylo/ssr`**: a shortened data table says so in its caption, and the types compile in a project without the `DOM` library.
- Documentation comments on the public exports and on every chart option, and typed `data` for treemap, sunburst and tree: `HierarchyData`.

### Fixed

- Labels no longer collide or get cut off in several charts: slope and chord names keep their own size, the branches of a horizontal tree are named clear of their links, a gauge leaves out the scale number under its needle, and the total in a donut stays clear of its subtitle.
- A horizontal chart left out every other category name when there was room for all.
- A short line in a mixed chart marks each of its points.
- Charts stayed blank after their element left the document and returned, as in Vue's `<KeepAlive>` or with cached Solid elements.
- Refused options unmounted the surrounding React tree.
- An axis that starts at 0 with steps of 10 or more could label it "-0".
- A CSS reset outside a cascade layer removed the space and border inside the tooltip and the legend.
- `strict: true` accepted a gauge with invalid zones.
- `idPrefix` values that differ only in characters an id cannot hold, such as `Q1 Europe` and `Q1-Europe`, no longer produce the same ids.
- The adapters pass `data-*`, `aria-*` and `id` to the chart's element.

### Changed

- A chart rendered on the server is an image (`role="img"`) without a tab stop until it is hydrated. Its markup carries a protocol version, `data-axylo-v`, so markup rendered by 1.0 is replaced rather than adopted; update the server and the browser together to avoid that redraw.
- `idPrefix` writes characters an id cannot hold as `_x20_` instead of `-`. A prefix that already contains such a code, such as `team_x20_`, has its underscore written as a code too, so its ids change.
- `options` in the props and configuration types of the framework packages now includes `null` and `undefined`, for code that reads it back. `data` of the hierarchy charts no longer accepts a variable typed `unknown`.
- `ShellEvent` includes `ready`, `HoverDetail` has the new fields and `chart.on` is typed by event. Code that only listens is unaffected; code that builds a hover detail, implements the chart handle itself or lists every event by name has to add them.
- `@axylo/react` has `react-dom` as a peer dependency, which web applications already install.
- The packages declare Node 22.18 or later in `engines`.
- In development, the framework packages warn in the console when a new but equal `features` list keeps mounting the chart again. A refusal that nothing listens to is written there in every build.

## 1.0.0 - 2026-12-30

The first release.

- **`axylo`**: 33 chart types drawn as SVG, without dependencies. Every full chart has keyboard reading, a summary and a data table, and follows the page's fonts and colour scheme. Tooltip, legend, annotations, zoom, brush, streaming, animation, linked charts and export are separate imports.
- **`@axylo/react`, `@axylo/vue`, `@axylo/svelte`, `@axylo/solid`, `@axylo/preact`**: components, hooks and actions for the same charts.
- **`@axylo/web-components`**: the `<axylo-chart>` element.
- **`@axylo/ssr`**: rendering to HTML on the server and adoption of that markup in the browser.
- **`@axylo/framework-core`**: the lifecycle the framework packages share, for other integrations.
