# React

```sh
npm install axylo @axylo/react
```

React 18 and 19 are supported, Strict Mode included. The [React example](../../examples/react/src/App.tsx) is a complete project.

## A chart as a component

```tsx
import { AxyloLine } from "@axylo/react";
import type { LineOptions } from "axylo/charts/line";
import { legend } from "axylo/features/chrome";
import { interactive } from "axylo/features/interactive";
import "axylo/style.css";

const features = [...interactive(), legend()];

export function OrdersChart({ options }: { options: LineOptions }) {
  return <AxyloLine className="plot" options={options} features={features} />;
}
```

Give `.plot` a height in your stylesheet. The chart updates when `options` is a new object, so build it with `useMemo` or keep it in state. `features` lives outside the component, because a new array [mounts the chart again](frameworks.md#features).

Use `AxyloChart` with a `driver` for charts without a component of their own, or name one with `createReactChart(driver)`.

## Events and the chart itself

`onReady` receives the chart. `onFocus`, `onSelect`, `onHover`, `onView` and `onDiagnostic` receive the chart's [events](frameworks.md#events), and `onError` receives [options the chart refused](frameworks.md#loading-and-refused-options). A ref gives you `chart`, `resize()`, `openTable()`, `closeTable()` and `focusPoint()`.

`id`, `className`, `style`, `data-*` and `aria-*` go to the chart's element.

## Your own tooltip

`renderTooltip` returns what the tooltip shows. It is part of your tree, so context and state work in it.

```tsx
import { AxyloLine } from "@axylo/react";
import type { LineOptions } from "axylo/charts/line";
import { interactive } from "axylo/features/interactive";

const features = interactive();

export function OrdersChart({ options }: { options: LineOptions }) {
  return (
    <AxyloLine
      className="plot"
      options={options}
      features={features}
      renderTooltip={(hover) => (
        <>
          <strong>{hover.header}</strong>
          {hover.rows.map((row) => <div key={row.name}>{row.name}: {row.value}</div>)}
        </>
      )}
    />
  );
}
```

## A chart in your own element

```tsx
import { useRef } from "react";
import { useAxyloChart } from "@axylo/react";
import { lineDriver, type LineOptions } from "axylo/charts/line";
import "axylo/style.css";

export function OwnElement({ options }: { options: LineOptions }) {
  const host = useRef<HTMLDivElement>(null);
  useAxyloChart(host, { driver: lineDriver, options });
  return <div ref={host} className="plot" />;
}
```

## Server rendering

The component renders its empty element on the server and draws in the browser. The package is marked `"use client"`, so a server component can render it directly; functions such as `features` still have to come from a client component.

To send the drawn chart in the page, [render it with `@axylo/ssr`](ssr-web-components.md#server-rendering) and pass its `html` as `ssrHtml`, with the same string on the server and in the browser. The chart then adopts it without a redraw.
