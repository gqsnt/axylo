# axylo

Everyday charts that are faithful to the data, readable everywhere and accessible by default. Modular vNext
entrypoints (`axylo/charts/*`, `axylo/features/*`, `axylo/shell`) share one lightweight runtime with zero
runtime dependencies.

Keyboard navigation, a frame-1 accessible summary, a live readout, an on-demand paged data table, light/dark
and forced-colors theming, and automatic resizing are built in. Data that cannot be drawn as given is reported
with a coded diagnostic, never silently guessed.

## Install

Axylo ships ESM and TypeScript declarations. For registry installation, once version 1.0.0 is available:

```sh
npm install axylo@1.0.0
```

For local testing before registry availability, get the matching tarball from the [Pages package list](https://gqsnt.github.io/axylo/benchmarks/) if present, or run `npm pack ./packages/axylo` in a built checkout, copy the file to your application and run:

```sh
npm install ./axylo-1.0.0.tgz
```

Use a bundler with CSS imports or copy `dist/style.css` to a public asset and link it once. Give the host a height such as `#chart { height: 280px; }`. There is no CommonJS build. The script-tag example follows the current Pages deployment.

If TypeScript checks side-effect imports and your bundler supplies no CSS types, add `declare module "axylo/style.css";` to an application `.d.ts` file or use a stylesheet link.

## First chart

With a bundler, given an element `<div id="chart"></div>` on the page:

```ts
import { line } from 'axylo/charts/line';
import 'axylo/style.css';

line(document.querySelector<HTMLElement>('#chart')!, {
  label: 'Monthly visitors',
  data: { x: [1, 2, 3, 4], series: [{ name: 'Visitors', values: [4210, 4685, 5302, 5127] }] },
});
```

With a script tag, no build step:

```html
<!doctype html>
<html lang="en">
<link rel="stylesheet" href="https://gqsnt.github.io/axylo/packages/dist/style.css">
<script src="https://gqsnt.github.io/axylo/packages/dist/axylo.iife.min.js"></script>
<div id="chart" style="height: 240px"></div>
<script>
  const host = document.getElementById('chart'); if (!host) throw new Error('Missing #chart');
  Axylo.line(host, { label: 'Monthly visitors',
    data: { x: [1, 2, 3, 4], series: [{ name: 'Visitors', values: [4210, 4685, 5302, 5127] }] } });
</script>
```

The script-tag files are `dist/axylo.iife.min.js` (production) and `dist/axylo.iife.js` (development, with
diagnostic messages). Styles ship as `axylo/style.css` (and alias `axylo/axylo.css`) by default for strict
Content Security Policies; pages that prefer zero-CSS-import adoption can opt into `styles()` from
`axylo/features/styles`.

## Export

`axylo/export` is a separate entry, so charts that never export do not pay for it. Each function takes a chart
handle or an element inside a chart.

| Function | Returns |
| --- | --- |
| `toSvgString(target, options?)` | Standalone SVG markup with resolved paint. |
| `exportSvg(target, options?)` | The same markup as a `Blob`. |
| `exportPng(target, options?)` | A `Promise<Blob>`; `scale` defaults to 2 and `background` to transparent. |
| `toCsv(target, options?)` | The chart's data table as CSV text. |

The SVG functions accept `SvgOptions { background?: string }`. By default the export draws a backdrop in the
chart's resolved surface colour unless that surface is white or transparent, so a dark-theme chart stays legible
in a viewer with a white canvas and a light chart stays transparent. Pass a colour to set the backdrop, or
`'none'` or `'transparent'` to leave it out. Fragment IDs (`clipPath`, gradients, markers) are scoped per chart
and per session, so exports from different tabs can share one document without colliding. Right-to-left text
direction and line markers are baked into the markup.

## License

MIT
