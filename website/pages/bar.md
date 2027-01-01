# Bar charts

Compare categories with grouped or stacked bars.

## Options

Supply `categories` or numeric `x` positions and one values column per series. Put the positions and `series` together at the top level or together inside `data`. TypeScript rejects mixing the two forms. The default `mode: "grouped"` places bars side by side.

With horizontal bars, `yDomain` and `yAxis` configure the value scale, which runs from 0% to 100% here. Annotations use the plotted axes, so an `axis: "x"` line marks the 90% target. Select **View data table** for the full team names and values.

[example: bar-target](../examples/bar-target.ts)

## Horizontal grouped bars

Choose `orientation: "horizontal"` to leave room for category names. Keep values in category order.

[frameworks: bar-horizontal](../examples/bar-horizontal.ts)

## Compare shares across categories

Use `mode: "normalized"` to show how the total splits between visible series. Chat accounts for half of billing requests and 60% of delivery requests, even though the departments handle different volumes.

[example: bar-normalized](../examples/bar-normalized.ts)

The value axis, readings and table use percentage points. A custom `yAxis.format` receives 50 for a half. Each sign scales independently to 100% or −100%. An all-zero category stays at zero.

## Stacks with both signs

Use `mode: "stacked"` for components of the same quantity. Gains and losses accumulate on opposite sides of zero.

[example: bar-stacked](../examples/bar-stacked.ts)

## API

[api: axylo/charts/bar](../../packages/axylo/src/charts/bar.ts)
