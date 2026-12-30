# Getting started

## Install

```sh
npm install axylo
```

```sh
pnpm add axylo    # or: bun add axylo / yarn add axylo
```

Axylo ships ES modules and type declarations for any bundler, and a single file for a [script tag](#without-a-bundler). TypeScript needs `moduleResolution` set to `bundler`, `node16` or `nodenext`, as current templates have it.

> Version 1.0 is not on npm yet. Until it is, clone [the repository](https://github.com/gqsnt/axylo), run `npm ci` and `npm run build`, and try any [example app](../../examples/README.md) with `npm run example react` (or `bun run example react`).

## Draw a chart

Give the chart an element with a width and a height.

```html
<div id="chart" style="height: 280px"></div>
```

Import the stylesheet once in your application, then call the chart with the element and its options.

```ts
import "axylo/style.css";
```

[example: line-defaults](../examples/line-defaults.ts)

Hover the chart, or tab into it and use the arrow keys. `label` names the chart for people who cannot see it, so every chart asks for one.

## Choose the features

The root `line` includes a tooltip, a guide, a legend for two or more series, and end labels. To decide for yourself, import the chart from its own entry and list the features it needs. A page then only downloads those.

[example: line-features](../examples/line-features.ts)

A list given to the root `line` replaces its defaults, so include `...interactive()` and `legend()` when you want to keep them.

| Import | Features |
|---|---|
| `axylo/features/interactive` | `interactive()`: tooltip and guide |
| `axylo/features/chrome` | `legend()`, `title()`, `annotations()` |
| `axylo/features/zoom` | `zoom()`: wheel, pinch, drag and keyboard |
| `axylo/features/brush` | `brush()`: select a range |
| `axylo/features/stream` | `stream()`: append to a rolling window |
| `axylo/features/animate` | `animate()`: entry and update motion |

## Update and clean up

A chart call returns a handle. Pass it the complete next options to update the chart, and destroy the chart before you remove its element.

[example: lifecycle](../examples/lifecycle.ts)

The [framework packages](frameworks.md) do this for you.

## Without a bundler

The script-tag build puts everything on a global named `Axylo`. Copy `dist/axylo.iife.min.js` and `dist/style.css` from the package to your site, or load them from a CDN that serves npm packages. `axylo.iife.js` is the same file with readable diagnostics.

[example: script-tag](../examples/script-tag.html)

## Loading, empty and failed

Show the state of a request with your own markup, and draw the chart when there is something to draw.

[example: states](../examples/states.ts)
