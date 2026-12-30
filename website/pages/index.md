# Introduction

Axylo draws SVG charts in the browser from plain arrays. It is written in TypeScript, has no runtime dependencies, and lets you choose how much of it you ship.

[example: line-defaults](../examples/line-defaults.ts)

There are two ways in, and they share the same options.

- **`axylo`** gives you finished charts. The root `line` comes with a tooltip, a guide, a legend and end labels.
- **`axylo/charts/*` and `axylo/features/*`** give you one chart and the features you list. This is what the [framework packages](frameworks.md) build on, and how a page stays small.

Every full chart can be read with a keyboard, describes itself to assistive technology, offers its data as a table, and follows your page's fonts and colour scheme.

## Where to go next

- [Getting started](getting-started.md): install Axylo and draw a first chart.
- [Your data](data.md): rows, columns, dates and missing values.
- [Frameworks](frameworks.md): React, Vue, Svelte, Solid, Preact, custom elements and server rendering.
- [Options and handle](options.md): what a chart accepts and what it returns.
