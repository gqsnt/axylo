# Area charts

Use a stacked area to show how the components of a total change over time.

## Options

Pass numeric x positions and one values column per band. The default `mode: "overlay"` draws each band from zero. Use `mode: "stacked"` to show the total and each series’ contribution.

[frameworks: area-stacked](../examples/area-stacked.ts)

## Share of the total

Use `mode: "normalized"` to compare proportions over time. In week one, mobile accounts for 30 of 100 orders. In week two, it accounts for 45 of 125, so the band grows from 30% to 36%.

[example: area-normalized](../examples/area-normalized.ts)

The chart calculates each share from the visible series at that x position. It keeps gaps and marks incomplete totals. Positive and negative values each have their own total. Normalized bands always start from a zero baseline, even with `baseline: "wiggle"`.

## Positive and negative values

Inflows stack above zero and outflows below. The series share one unit.

[example: area-mixed](../examples/area-mixed.ts)

## An incomplete stack

Week three has no Mobile observation. The incomplete stack carries a missing value at that position.

[example: area-incomplete](../examples/area-incomplete.ts)

## Different reporting intervals

Align the weekly and daily observations to the same calendar before stacking them.

[example: area-uneven](../examples/area-uneven.ts)

## API

[api: axylo/charts/area](../../packages/axylo/src/charts/area.ts)
