# API reference

Every chart is a function of an element, the chart's complete options and optional settings. It returns the chart.

```ts
import { bar } from "axylo";

const chart = bar(document.getElementById("chart")!, {
  label: "Orders by day",
  categories: ["Mon", "Tue", "Wed"],
  series: [{ name: "Orders", values: [4, 7, 5] }],
});
```

The tables here are generated from the type declarations the packages publish, so they say what your editor says.

## Charts

[table: chart entries](../data/nav.mjs)

Sizes are of everything a bundler adds for that import, measured when this page was built. Charts share most of it, so a second chart adds much less.

## Which entry to import

| Entry | What you get | Use it when |
|---|---|---|
| `axylo` | Finished charts. Each comes with a tooltip and, where it helps, a guide, a legend and end labels | You want the defaults |
| `axylo/charts/line` and the other chart entries | The chart alone, with axes, keyboard reading, summary and data table. You list the features | You choose what a page downloads |
| `axylo/charts/line-base` | The smallest line, without features. Experimental | A line is all the page needs |
| `@axylo/react`, `@axylo/vue`, `@axylo/svelte`, `@axylo/solid`, `@axylo/preact` | A component or an action over a chart entry. It starts without features too | The chart lives in a component |
| `@axylo/web-components` | The `<axylo-chart>` element | The page has no framework, or several |

All of them take the same options. The root `line` also reads `title`, `subtitle`, `source`, `time` and `unit`, which the other entries leave out. [Line's editorial defaults](line.md#editorial-defaults) · [Sizes](stability.md#size)

## Settings

The third argument of a chart. `axylo/charts/line-base` accepts `size`, `focusable` and `sink`, and `compact()` takes no settings.

[api: MountOptions](../../packages/axylo/src/shell/contracts.ts)

## The chart

What a chart function returns. Features add to it: `chart.zoom`, `chart.legend` and the others are on the [Features](api-features.md) page. `compact()` returns only `ready`, `update`, `resize` and `destroy`.

[api: ShellChart](../../packages/axylo/src/shell/contracts.ts)

[Lifecycle and updates](updating.md) shows these at work.

## Events

`chart.on(event, listener)` listens, and returns a function that stops listening. [When each event happens](frameworks.md#events)

[api: ChartEvents](../../packages/axylo/src/shell/contracts.ts)

[api: KeyboardReading](../../packages/axylo/src/shell/contracts.ts)

## Localizing chart data

Supply series names in the reader's language and use Intl formatters for dates, currency or percentages.

[example: messages-translated](../examples/messages-translated.ts)
