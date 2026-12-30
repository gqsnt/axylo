# Benchmarks

Line charts drawn by Axylo, [uPlot](https://github.com/leeoniya/uPlot), [Chart.js](https://www.chartjs.org) and [ECharts](https://echarts.apache.org), measured in the Chrome installed on your machine. The [website](https://gqsnt.github.io/axylo/benchmarks/) and the README show [results.json](results.json).

```sh
npm ci && npm run build        # repository root
cd benchmarks
npm ci
npm start                      # about seven minutes; writes results.json
npm start -- --samples 3 --dry-run
```

## What is measured

**Time** is Chrome's `TaskDuration`: everything the main thread does for script, style, layout and paint, up to two frames after the work. Asking a library how long its own code took would miss what it leaves for the browser, and SVG leaves more. Rasterising and compositing happen on other threads and are not counted. Every number includes an empty frame, whose cost the results record.

**Memory** is the JavaScript heap, DOM objects and array buffers after a forced collection, minus the same before the charts were drawn. Two things live elsewhere and are not in it: the bitmap behind a canvas, about 0.5 MB for a chart of this size, and the browser's layout data for SVG elements.

**Download** is one production bundle per library, minified and compressed with gzip, with the stylesheet it needs.

Each sample opens a fresh page, so it pays for the first run of the code as a visitor's page does. Libraries take turns in a rotating order, one unrecorded round comes first, and the median and quartiles of 15 rounds are kept.

## What is compared

The [adapters](libraries) draw the same thing: two axes, grid lines, a legend and a tooltip, at 480 × 260 pixels and a device pixel ratio of 1. Animation is off everywhere. Each library uses the settings its own documentation recommends for speed, such as decimation in Chart.js and sampling in ECharts, and only the parts it needs are imported.

Axylo's charts also include what it always does: keyboard reading, a summary and the lookup for them.

## Limits

These are small, synthetic workloads on one desktop machine without a visible window. They do not measure frame rate, phones, high-density screens or other chart types. If you find an adapter that does not do its library justice, please open an issue.
