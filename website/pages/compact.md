# Compact charts

Import `compact` from `axylo/charts/compact` for a sparkline in a card or table. Pass one values column, a label, and a kind of `line`, `area` or `bar`. Fixed width and height avoid observing the container. A host with no measured dimensions falls back to 120 × 32 CSS pixels. A fixed 24 × 16 chart is supported. A compact chart has an image role and no tab stop. Put the key value in adjacent text.

[example: compact-tiles](../examples/compact-tiles.html)

## Missing data

Mark a missing reading with NaN. Explain its meaning in the card's text or accessible label.

[example: compact-dirty](../examples/compact-dirty.html)

## API

[api: axylo/charts/compact](../../packages/axylo/src/charts/compact.ts)
