# Design

What Axylo is made of, and why. For people who change it, or who want to know what they depend on.

## The shape of it

A chart is three things put together:

```ts
import { lineDriver } from "axylo/charts/line";
import { tooltip } from "axylo/features/tooltip";
import { mount } from "axylo/shell";

mount(element, lineDriver, { options, features: [tooltip()] });
```

- A **driver** (`src/charts`) knows one chart type. It checks options, computes positions, writes SVG, finds the nearest point and names each reading. It knows nothing of pointers or tooltips.
- A **feature** (`src/features`) adds one behaviour to any driver: tooltip, legend, zoom, stream.
- The **shell** (`src/shell`) owns what every chart needs: size, scheduling, focus, announcements, the data table, diagnostics and cleanup.

The functions of the main `axylo` entry, such as `line(element, options)`, are the same pieces with a tooltip and other sensible features chosen for you. `axylo/charts/*` and `axylo/features/*` leave the choice to the page, which then downloads only what it imports. Framework packages, linked charts and server rendering all go through this one lifecycle.

## Decisions

### SVG, not canvas

SVG lets CSS theme a chart, prints sharply, works with forced colours, and can be rendered on a server without a browser. The usual objection is speed, so marks are not mapped one to one to elements. A dense line is reduced to the few vertices that can show in each device pixel column, and large clouds and hierarchies share compound paths. The result covers the same pixels. Canvas has two supporting parts. While a pointer moves, the main entry paints the guide, the highlighted points and a line chart's readout on a small overlay, because they change every frame. PNG export rasterises the SVG through one.

The cost is real: with 100,000 points, a canvas library draws the first frame faster. See the [benchmarks](../benchmarks).

### One tab stop

The plot is a single tab stop with an application role. Arrow keys move a reading through the data and a polite live region speaks it. Making every point focusable would put thousands of stops in a page. An application role takes keys away from a screen reader's own navigation, so each chart also carries a text summary, and a data table that uses ordinary table semantics.

### Diagnostics instead of guesses

A missing value is a gap. A negative slice, an invalid domain or an option value that cannot be used is reported with a stable `AX` code, and what is drawn instead is documented. Silent repair would make a chart that looks right and is not. Codes are part of the public API.

### Colours that hold up

The default series colours reach 3:1 against their background and stay apart in OKLab under normal vision and simulated protanopia, deuteranopia and tritanopia. `packages/axylo/test/theme/palette.test.ts` measures it. Every colour is a CSS custom property, and the stylesheet sits in `@layer axylo`, so any rule of the page wins without specificity tricks.

### A tooltip that stays out of the way

It is anchored to the datum, not to the pointer, prefers the side with room, and is placed above a finger. A click pins it. Escape dismisses it without moving focus.

### Strict pages

Styles are adopted as constructable stylesheets or loaded from `axylo/style.css`, never written as `<style>` elements. Labels are written as text nodes. A page needs neither `unsafe-inline` nor an exception for Trusted Types.

## Packages

`axylo` has no dependencies. A framework package depends on `@axylo/framework-core`, which depends on `@axylo/ssr`; both are details the package manager handles. `axylo` and the framework itself are peers, because an app must have exactly one of each. So a user installs two names, `axylo` and the package for their framework.

The framework packages are thin on purpose. They create a chart, update it, destroy it, and adopt server markup. Anything more belongs in the core, where every framework gets it.

Each JavaScript entry has two builds. The `development` one explains mistakes in the console; the `default` one leaves the explanations out.

## Size

`scripts/size-caps.json` holds a limit for each entry and for typical combinations, measured minified with gzip. A bare import must bundle to nothing. A new limit is the measured size plus one percent, so growth is a decision someone makes, not something that happens.

## Tests

| Layer | Question it answers |
|---|---|
| `packages/*/test` | Is the geometry, the text and the lifecycle right? Runs in Node on a small DOM |
| `website/test` | Does every documented example compile, draw and pass the accessibility checks in Chrome? |
| `tests/packed` | Do the tarballs contain what they should, and work in bundlers, in Node and under a strict policy? |
| `tests/consumers` | Do the example apps install, build and draw with npm and with Bun, on the oldest and newest supported frameworks? |

The later layers never import from `src`. They use what a user would get.
