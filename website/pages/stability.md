# Stability and size

## What is stable

From 1.0, Axylo follows semantic versioning for everything listed in the `exports` of its packages: functions, options, types, the documented [CSS properties](theming.md#custom-properties) and the diagnostic codes. The nine packages are released together and accept each other within a major version.

These may change in any release:

- `axylo/charts/line-base`, which is experimental;
- the exact markup and class names inside a chart, and generated file names;
- the wording of summaries, readings and diagnostic messages;
- how a chart looks, when a change makes it easier to read.

## Supported environments

Axylo targets browsers with ES2022 and CSS nesting, `@layer` and `light-dark()`: Chrome and Edge 123, Firefox 120, Safari 17.5 and later. The tests run in current Chrome. Server rendering needs Node 22 or Bun. There is no CommonJS build.

## Size

[table: sizes](../../scripts/size.mjs)

Everything a bundler adds for each import, minified and compressed with gzip, measured when this page was built. Continuous integration rejects a change that crosses a limit.

## Licence

[MIT](../../LICENSE).
