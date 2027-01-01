# Features

Features are passed in the `features` list of a chart's settings. Import each from its own entry, and a page only downloads the ones it uses. With `axylo/style.css` linked, `axylo/features/external-css` exports the same `tooltip`, `interactive`, `legend`, `title`, `annotations` and `sync` without their rules.

```ts
import { line, type LineOptions } from "axylo/charts/line";
import { legend } from "axylo/features/chrome";
import { interactive } from "axylo/features/interactive";
import { zoom } from "axylo/features/zoom";

export function draw(host: HTMLElement, options: LineOptions) {
  const chart = line(host, options, { features: [...interactive(), legend(), zoom({ requireModifier: true })] });
  chart.zoom.reset();
  return chart;
}
```

[Updating, streaming, zoom](updating.md) shows them on live charts.

## Tooltip and guide

`axylo/features/interactive` has both.

[api: axylo/features/interactive](../../packages/axylo/src/features/interactive.ts)

`axylo/features/tooltip` has the tooltip alone.

[api: axylo/features/tooltip](../../packages/axylo/src/features/tooltip.ts)

`axylo/features/crosshair` has the guide alone.

[api: axylo/features/crosshair](../../packages/axylo/src/features/crosshair.ts)

## Legend, titles and annotations

From `axylo/features/chrome`.

[api: axylo/features/chrome](../../packages/axylo/src/features/chrome.ts)

## Zoom

From `axylo/features/zoom`.

[api: axylo/features/zoom](../../packages/axylo/src/features/zoom.ts)

## Brush

From `axylo/features/brush`.

[api: axylo/features/brush](../../packages/axylo/src/features/brush.ts)

## Streaming

From `axylo/features/stream`.

[api: axylo/features/stream](../../packages/axylo/src/features/stream.ts)

## Animation

From `axylo/features/animate`.

[api: axylo/features/animate](../../packages/axylo/src/features/animate.ts)

## Time axis

From `axylo/features/time`.

[api: axylo/features/time](../../packages/axylo/src/features/time.ts)

## Data helpers

`axylo/features/rows` turns row objects into columns.

[api: axylo/features/rows](../../packages/axylo/src/features/rows.ts)

`axylo/features/regular-x` describes an x column that needs no memory.

[api: axylo/features/regular-x](../../packages/axylo/src/features/regular-x.ts)
