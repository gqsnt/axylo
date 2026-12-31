# Linked charts

`axylo/sync` links charts that share an x axis. Pointing at one shows the same position in the others, and with `zoom: true` they move together.

```ts
import { line, type LineOptions } from "axylo";
import { syncCharts } from "axylo/sync";

export function pair(top: HTMLElement, bottom: HTMLElement, options: { requests: LineOptions; latency: LineOptions }) {
  return syncCharts([line(top, options.requests), line(bottom, options.latency)]);
}
```

[Updating, streaming, zoom](updating.md) has a live pair of linked charts.

## Reference

[api: axylo/sync](../../packages/axylo/src/sync.ts)
