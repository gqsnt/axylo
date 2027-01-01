# Diagnostics

When Axylo cannot draw your data exactly as given, it says so with a coded diagnostic instead of guessing. Findings never go to the console; you decide where they go. The [framework packages](frameworks.md#loading-and-refused-options) make one exception, for options they had to refuse when nothing listens.

## Listen to a chart

Pass a `sink` when you create the chart. Each finding has a `code` and a `severity`, and where it applies a `field`, an `index` and a `count`. `chart.diagnostics()` returns the current ones.

[example: diagnostics-listener](../examples/diagnostics-listener.html)

Bundlers and Node pick a build with a readable `message` for each finding under the `development` condition. The production build leaves the text out.

## Refuse questionable data

With `strict: true`, a chart rejects data it would otherwise draw with a warning. A rejected update leaves the previous chart in place.

## Check data without a chart

Every chart exports a driver, whose `prepare` function validates options without a DOM. Use it in a test or before you save a report.

[source: check.mjs](../examples/node/check.mjs)

[source: validate.ts](../examples/node/validate.ts)

## Codes

[table: diagnostic codes](../data/diagnostics.mjs)

## Reserved codes

The `DiagnosticCode` type also names these. No chart reports them in this version, so there is nothing to handle.

[table: reserved codes](../../packages/axylo/src/shell/contracts.ts)
