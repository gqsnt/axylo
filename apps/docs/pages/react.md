# React

`@axylo/react` is a source-preview adapter for React (declared peer React ≥ 18). It is not a registry release. See [source build and peer packages](frameworks.md#source-build-and-local-packages) before importing the adapter.

## Mount a line chart

In a React TypeScript component, pass the line options from [the shared example](frameworks.md#use-the-same-chart-options). The named wrapper fixes the driver and creates a single host. Here, tooltip, guide and legend are explicit so the experience matches a default interactive line.

```tsx
import { AxyloLine } from "@axylo/react";
import type { LineOptions } from "axylo/charts/line";
import { interactive, legend } from "axylo/features/external-css";
import "axylo/style.css";

const features = [...interactive(), legend()];

export function OrdersChart({ options }: { options: LineOptions }) {
  return (
    <AxyloLine
      className="plot"
      options={options}
      features={features}
    />
  );
}
```

Give `plot` the CSS class defined in the [integration guide](frameworks.md#styles-and-sizing). Render the component with the current options object from your app state. When data changes, set a **new** options object (for example `nextOrders`). The component updates the existing chart; React removing the component destroys it.

The `features` array is defined outside the render so the chart is not recreated simply because React renders the component again. Use the same approach for an explicit theme object or driver.

## When you own the host

```tsx
import { useRef } from "react";
import { useAxyloChart } from "@axylo/react";
import { lineDriver, type LineOptions } from "axylo/charts/line";
import "axylo/style.css";

export function OwnHost({ options }: { options: LineOptions }) {
  const host = useRef<HTMLDivElement>(null);
  useAxyloChart(host, { driver: lineDriver, options });
  return <div ref={host} className="plot" />;
}
```

The hook manages setup, update and teardown and returns a stable handle with `getChart()`, `resize()`, `openTable()`, `closeTable()`, `focusPoint()` and `destroy()`. In StrictMode development, React may replay effect setup and cleanup. Do not retain a chart instance from an earlier setup.

For a generic component use `AxyloChart` with `driver={lineDriver}`. To bind another driver, use `createReactChart(driver)`.

## Events, refs and SSR

`onReady` receives the chart after it becomes ready. The component also accepts `onFocus`, `onSelect`, `onHover`, `onView` and `onDiagnostic`. A component ref exposes `chart`, `resize()`, `openTable()`, `closeTable()` and `focusPoint()`.

In a server-rendered React application use a client host or the hook with a host that preserves the actual server figure through React's initial commit. The controller attempts adoption when a matching `data-axylo-ssr` figure exists; do not assume that server-rendering the empty wrapper itself produces an SVG chart. See [SSR and hydration](ssr-web-components.md).

[Named wrappers and peer packages](frameworks.md) · [React adapter source README](../../../packages/react/README.md)
