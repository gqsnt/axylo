# Export

`axylo/export` turns a chart on the page into a file: its data as CSV, or its drawing as SVG or PNG.

```ts
import { line, type LineOptions } from "axylo";
import { exportPng, toCsv } from "axylo/export";

export async function download(host: HTMLElement, options: LineOptions) {
  const chart = line(host, options);
  await chart.ready;
  const png = await exportPng(chart);
  const csv = new Blob([toCsv(chart)], { type: "text/csv" });
  return { png: URL.createObjectURL(png), csv: URL.createObjectURL(csv) };
}
```

## Reference

[api: axylo/export](../../packages/axylo/src/export.ts)
