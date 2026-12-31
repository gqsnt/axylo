# Solid

```sh
npm install axylo @axylo/solid
```

Solid 1.8 and later and Solid 2 are supported. The [Solid example](../../examples/solid/src/App.tsx) is a complete project.

## A chart as a component

```tsx
import { AxyloLine } from "@axylo/solid";
import type { LineOptions } from "axylo/charts/line";
import { legend } from "axylo/features/chrome";
import { interactive } from "axylo/features/interactive";
import "axylo/style.css";

const features = [...interactive(), legend()];

export function OrdersChart(props: { options: LineOptions }) {
  return (
    <div class="plot">
      <AxyloLine options={props.options} features={features} />
    </div>
  );
}
```

The chart fills the element around it, so give `.plot` a height in your stylesheet. You can also pass `class`, `style`, `id`, `data-*` and `aria-*` to the component and size its own element. It updates when `options` is a new object; build that with `createMemo`.

Use `AxyloChart` with a `driver` for charts without a component of their own, or name one with `createSolidChart(driver)`. Pass `onReady` to receive the chart, `onFocus`, `onSelect`, `onHover`, `onView` and `onDiagnostic` for its [events](frameworks.md#events), and `onError` for [options it refused](frameworks.md#loading-and-refused-options).

## Your own tooltip

`renderTooltip` returns what the tooltip shows. It runs when the tooltip opens and receives an accessor that follows the pointer.

```tsx
import { AxyloLine } from "@axylo/solid";
import type { LineOptions } from "axylo/charts/line";
import { interactive } from "axylo/features/interactive";

const features = interactive();

export function OrdersChart(props: { options: LineOptions }) {
  return (
    <AxyloLine
      class="plot"
      options={props.options}
      features={features}
      renderTooltip={(hover) => <strong>{hover().header}: {hover().rows.map((row) => row.value).join(", ")}</strong>}
    />
  );
}
```

## A chart in your own element

`createAxyloChart(element, config)` takes two accessors, one for the element and one for the configuration. It follows both and cleans up with its owner.

## Server rendering

The component renders its empty element on the server, with its attributes, and draws in it in the browser. To send the drawn chart in the page, [render it with `@axylo/ssr`](ssr-web-components.md#server-rendering).
