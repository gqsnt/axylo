# @axylo/framework-core

The lifecycle behind the [Axylo](https://www.npmjs.com/package/axylo) framework packages, for writing an integration of your own. If you use React, Vue, Svelte, Solid or Preact, install that package instead.

```sh
npm install axylo @axylo/framework-core
```

```ts
import { createAxyloController } from "@axylo/framework-core";
import { lineDriver, type LineOptions } from "axylo/charts/line";

export function attach(host: HTMLElement, options: LineOptions) {
  const controller = createAxyloController(host, { driver: lineDriver, options });
  return {
    update: (next: LineOptions) => controller.update({ driver: lineDriver, options: next }),
    destroy: () => controller.destroy(),
  };
}
```

A controller compares each configuration with the last one by identity. New `options` update the chart in place, a new `size` resizes it, and a new `driver`, `features`, `theme` or `focusable` mounts it again. If the element holds a chart from [`@axylo/ssr`](https://www.npmjs.com/package/@axylo/ssr), the controller adopts it, unless you pass `hydrate: false`.

`options` may be `null` while data loads. Refused options never throw: the last good chart stays, and the error goes to `onError` and to `events.diagnostic`, or to the console when neither is set. When the element leaves the document and returns, the chart is drawn again. `renderTooltip(element, hover)` draws the contents of the tooltip.

The controller exposes `chart`, `update(config)`, `resize(width?, height?)` and `destroy()`. For one-time hydration without a controller, import `hydrate` from `axylo/hydrate`.

[Integration guide](https://gqsnt.github.io/axylo/docs/frameworks.html#without-a-package)

## License

MIT
