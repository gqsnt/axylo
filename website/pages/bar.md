# Bar charts

Compare categories with grouped or stacked bars.

## Options

Supply categories and one values column per series. With horizontal bars, `yDomain` and `yAxis` configure the value scale, which runs from 0% to 100% here. Annotations use the plotted axes, so an `axis: "x"` line marks the 90% target. Select **View data table** for the full team names and values.

[example: bar-target](../examples/bar-target.ts)

## Horizontal grouped bars

Choose `orientation: "horizontal"` to leave room for category names. Keep values in category order.

[example: bar-horizontal](../examples/bar-horizontal.ts)

## Stacks with both signs

Use `mode: "stacked"` for components of the same quantity. Gains and losses accumulate on opposite sides of zero.

[example: bar-stacked](../examples/bar-stacked.ts)
