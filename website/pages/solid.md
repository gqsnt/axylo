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

The chart fills the element around it, so give `.plot` a height in your stylesheet. It updates when `options` is a new object; build that with `createMemo`.

Use `AxyloChart` with a `driver` for charts without a component of their own, or name one with `createSolidChart(driver)`. Pass `onReady` to receive the chart, and `events` with callbacks for its events.

## A chart in your own element

`createAxyloChart(element, config)` takes two accessors, one for the element and one for the configuration. It follows both and cleans up with its owner.

## Server rendering

The component creates its element in the browser, so render it on the client only. To send the drawn chart in the page, [render it with `@axylo/ssr`](ssr-web-components.md#server-rendering).
