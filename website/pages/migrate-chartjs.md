# From Chart.js

Chart.js draws on a canvas you provide and spreads a chart over `type`, `data` and `options`. Axylo draws into any element, and one options object holds both the data and its presentation.

| Chart.js | Axylo |
|---|---|
| `new Chart(canvas, { type: "line" })` | `line(element, options)` |
| `data.labels` | `data.x` for numbers and dates, `categories` for names |
| `data.datasets[].label`, `.data` | `series[].name`, `.values` |
| `scales.x.type: "time"` and a date adapter | `time: true` |
| `scales.y.min`, `.max` | `yDomain: [min, max]` |
| `ticks.callback` | `yFormat` and `xFormat` on a line, `yAxis.format` elsewhere |
| `chart.update()` after changing the data | `chart.update(nextOptions)` with new data |
| `chart.destroy()` | `chart.destroy()` |

## A line over time

```js
import { Chart } from "chart.js/auto";
import "chartjs-adapter-date-fns";

new Chart(canvas, {
  type: "line",
  data: { labels: x, datasets: series.map((s) => ({ label: s.name, data: s.values })) },
  options: { maintainAspectRatio: false, scales: { x: { type: "time" } } },
});
```

[example: migrate-trend](../examples/migrate-trend.ts)

## Bars with a target

In Chart.js the target line comes from the annotation plugin.

```js
new Chart(canvas, {
  type: "bar",
  data: { labels: teams, datasets: [{ label: "Satisfied", data: values }] },
  options: {
    scales: { y: { min: 0, max: 100, ticks: { callback: (value) => value + "%" } } },
    plugins: { annotation: { annotations: { target: { type: "line", yMin: 90, yMax: 90 } } } },
  },
});
```

[example: migrate-target](../examples/migrate-target.ts)

## A live series

```js
function append(x, y) {
  chart.data.labels.push(x);
  chart.data.labels.shift();
  chart.data.datasets[0].data.push(y);
  chart.data.datasets[0].data.shift();
  chart.update("none");
}
```

`stream()` keeps the window for you.

[example: migrate-stream](../examples/migrate-stream.ts)
