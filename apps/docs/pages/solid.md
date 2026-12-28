# Solid

`@axylo/solid` is an unpublished `1.0.0` candidate for Solid `^1.9.21` or `^2.0.6`. It has a driver-bound component API and reactive integration helper; use a client boundary. See [source build and peer packages](frameworks.md#source-build-and-local-packages).

## Mount a line chart

Pass the [shared line options](frameworks.md#use-the-same-chart-options) as reactive props. Read `props.options` inside the JSX expression rather than destructuring and losing reactive access.

```tsx
import { AxyloLine } from "@axylo/solid";
import type { LineOptions } from "axylo/charts/line";
import { interactive, legend } from "axylo/features/external-css";
import "axylo/style.css";

export function OrdersChart(props: { options: LineOptions }) {
  const features = [...interactive(), legend()];

  return (
    <div class="plot">
      <AxyloLine options={props.options} features={features} />
    </div>
  );
}
```

The Solid wrapper creates its internal host directly; it does not expose a `class` prop on the controller configuration. Size the outer and inner elements in your application stylesheet:

```css
.plot { width: 100%; height: 280px; min-width: 0; }
.plot > div { height: 100%; min-width: 0; }
```

In a parent, pass the current value of your options signal, for example `<OrdersChart options={options()} />`. Set the signal to a fresh options object when data changes. The adapter's effect tracks config changes and updates the chart; disposing the owner destroys the controller. Create the feature array once per component owner.

## Own the host or bind another driver

`AxyloChart` accepts a generic driver. Use `createSolidChart(driver)` to define a named component for it. To own the host explicitly, use `createAxyloChart(getContainer, getConfig)` with accessor functions for both the DOM node and the configuration; the helper tracks changes and registers owner cleanup.

The shared controller also supports manual mount, update, and teardown. See [shared controller](frameworks.md#when-you-need-a-custom-integration).

## Events and server rendering

Pass an `events` object and `onReady` callback through the component's controller configuration when needed. The current component implementation directly calls `document.createElement`; instantiate it only in a browser/client-only boundary, not during server execution. To render a chart on the server use the independent [SSR API](ssr-web-components.md) and preserve its host for client adoption.

[Named components and peer packages](frameworks.md) · [Solid adapter source README](../../../packages/solid/README.md)
