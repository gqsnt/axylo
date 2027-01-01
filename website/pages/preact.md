# Preact

```sh
npm install axylo @axylo/preact
```

Preact 10.19 and later and Preact 11 are supported, without `preact/compat`. The [Preact example](../../examples/preact/src/App.tsx) is a complete project.

## A chart as a component

```tsx
import { AxyloLine } from "@axylo/preact";
import type { LineOptions } from "axylo/charts/line";
import { legend } from "axylo/features/chrome";
import { interactive } from "axylo/features/interactive";
import "axylo/style.css";

const features = [...interactive(), legend()];

export function OrdersChart({ options }: { options: LineOptions }) {
  return <AxyloLine class="plot" options={options} features={features} />;
}
```

Give `.plot` a height in your stylesheet. The chart updates when `options` is a new object. `features` lives outside the component, because a new array [mounts the chart again](frameworks.md#features).

Use `AxyloChart` with a `driver` for charts without a component of their own, or name one with `createPreactChart(driver)`. `onReady` receives the chart, `onFocus`, `onSelect`, `onHover`, `onView` and `onDiagnostic` receive its [events](frameworks.md#events), and `onError` receives [options it refused](frameworks.md#loading-and-refused-options). `renderTooltip` returns [the tooltip's contents](frameworks.md#your-own-tooltip). `id`, `class`, `style`, `data-*` and `aria-*` go to the chart's element.

## A chart in your own element

```tsx
import { useAxyloChart } from "@axylo/preact";
import { lineDriver, type LineOptions } from "axylo/charts/line";
import "axylo/style.css";

export function OwnElement({ options }: { options: LineOptions }) {
  const host = useAxyloChart({ driver: lineDriver, options });
  return <div ref={host} class="plot" />;
}
```

## Server rendering

The component renders its empty element on the server and draws in the browser. To send the drawn chart in the page, [render it with `@axylo/ssr`](ssr-web-components.md#server-rendering) and pass its `html` as `ssrHtml`, with the same string on the server and in the browser.
