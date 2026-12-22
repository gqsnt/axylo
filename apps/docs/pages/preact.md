# Preact

`@axylo/preact` is a source-preview adapter (declared peer Preact ≥ 10). It is not published to the registry. See [source build and peer packages](frameworks.md#source-build-and-local-packages).

## Mount a line chart

Use the [shared options](frameworks.md#use-the-same-chart-options) in a Preact TypeScript component. The component uses Preact's `class` attribute for the host.

```tsx
import { AxyloLine } from "@axylo/preact";
import type { LineOptions } from "axylo/charts/line";
import { interactive, legend } from "axylo/features/external-css";
import "axylo/style.css";

const features = [...interactive(), legend()];

export function OrdersChart({ options }: { options: LineOptions }) {
  return (
    <AxyloLine
      class="plot"
      options={options}
      features={features}
    />
  );
}
```

Give `plot` the [shared sizing CSS](frameworks.md#styles-and-sizing). When app state changes, pass a fresh options object. The Preact effect sends the new configuration to the underlying controller and destroys it when the component unmounts. Keep feature and theme references stable.

## When you own the host

```tsx
import { useAxyloChart } from "@axylo/preact";
import { lineDriver, type LineOptions } from "axylo/charts/line";
import "axylo/style.css";

export function OwnHost({ options }: { options: LineOptions }) {
  const host = useAxyloChart({ driver: lineDriver, options });
  return <div ref={host} class="plot" />;
}
```

The hook returns a ref for an empty host, not a chart handle. Use the `onReady` config callback if you need the chart. The hook updates after renders and disposes its controller on unmount.

For any driver use the generic `AxyloChart` component with a `driver` prop or bind the driver with `createPreactChart(driver)`.

## Events and server rendering

The component accepts `onReady`, `onFocus`, `onSelect`, `onHover`, `onView`, and `onDiagnostic` and the shared controller's configuration. The chart owns the host's children. Keep framework-managed content outside the chart host. The controller can attempt adoption only when a matching server figure survives the initial framework commit; the empty wrapper is not itself a server renderer. See [SSR and hydration](ssr-web-components.md).

[Named components and peer packages](frameworks.md) · [Preact adapter source README](../../../packages/preact/README.md)
