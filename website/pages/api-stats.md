# Statistics

`axylo/stats` has the calculations behind the [box plot](boxplot.md) and the [violin](violin.md), for data you summarise yourself, on a server or in a worker. It needs no DOM.

```ts
import { summarizeBox } from "axylo/stats";

const { median, q1, q3, outliers } = summarizeBox([12, 14, 15, 15, 17, 18, 41]);
```

Results follow documented conventions: quantiles as R's type 7, whiskers at Tukey's fences, and densities with a Gaussian kernel and Silverman's bandwidth.

## Reference

[api: axylo/stats](../../packages/axylo/src/stats.ts)
