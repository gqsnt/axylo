# Axylo Bench v3

- Axylo commit: `cd1532469e4e08adddb9d4db259ac517e77be40c` (C100: sync STATUS, CHANGELOG, READMEs, and docs stability page through C99)
- Profile: retina-gpu · sampling n=7 runs / 3 traces · motion policy no-entry-animation
- All lenses disable entry animation (animation: false) and ECharts update animation (animationDurationUpdate: 0) for every peer, so timings, the default lens included, exclude peer entry and update motion rather than measuring animation frames.
- Ratio direction everywhere: **Axylo / Peer** (below 1 = Axylo faster / lower cost)
- Retina companion: attached · gallery captures: 219

## Lens summary

| Lens | Axylo leads | Geomean per peer | Biggest win | Worst gap |
| --- | --- | --- | --- | --- |
| Default | 27 / 30 | uPlot 0.799 (1.3× faster); Chart.js 0.244 (4.1× faster); ECharts 0.116 (8.6× faster) | 980× faster (0.001) line-1x1m vs ECharts | 1.5× slower (1.508) stream-w600 vs uPlot |
| Match uPlot | 8 / 10 | uPlot 0.787 (1.3× faster) | 2.4× faster (0.416) multi-24x-line vs uPlot | 1.4× slower (1.365) stream-w600 vs uPlot |
| Match Chart.js | 18 / 18 | Chart.js 0.329 (3.0× faster) | 29× faster (0.035) line-1x1m vs Chart.js | 1.3× faster (0.772) hover-3x120-multi vs Chart.js |
| Match ECharts | 27 / 27 | ECharts 0.111 (9.0× faster) | 401× faster (0.002) line-1x1m vs ECharts | 3.0× faster (0.332) leak-100x-line-3x120 vs ECharts |
| Crafted UI/UX | 26 / 30 | uPlot 0.810 (1.2× faster); Chart.js 0.317 (3.2× faster); ECharts 0.203 (4.9× faster) | 51× faster (0.020) scatter-1x10k vs ECharts | 1.1× slower (1.106) stream-w600 vs uPlot |

## Workloads (Default lens, primary metric)

| Workload | Axylo | uPlot | Axylo / Peer | Chart.js | Axylo / Peer | ECharts | Axylo / Peer |
| --- | --- | --- | --- | --- | --- | --- | --- |
| line-3x120 | 1.19 ms (partial) | 1.10 ms (partial) | 1.084 (1.1× slower) | 2.97 ms (partial) | 0.400 (2.5× faster) | 6.32 ms (partial) | 0.186 (5.4× faster) |
| line-1x100k | 1.83 ms (partial) | 1.99 ms (partial) | 0.887 (1.1× faster) | 42.5 ms (partial) | 0.043 (23× faster) | 502 ms (partial) | 0.004 (274× faster) |
| line-1x1m | 5.07 ms (partial) | 10.2 ms (partial) | 0.500 (2.0× faster) | 350 ms (partial) | 0.014 (70× faster) | 4.92 s (partial) | 0.001 (980× faster) |
| area-3x120 | 1.07 ms (partial) | out-of-scope | — | 3.09 ms (partial) | 0.349 (2.9× faster) | 5.81 ms (partial) | 0.182 (5.5× faster) |
| bar-3x24 | 1.04 ms (partial) | out-of-scope | — | 3.14 ms (partial) | 0.334 (3.0× faster) | 4.47 ms (partial) | 0.236 (4.2× faster) |
| donut-1x8 | 0.998 ms (partial) | out-of-scope | — | 1.64 ms (partial) | 0.607 (1.6× faster) | 2.97 ms (partial) | 0.338 (3.0× faster) |
| pie-1x8 | 1.01 ms (partial) | out-of-scope | — | 1.61 ms (partial) | 0.641 (1.6× faster) | 2.99 ms (partial) | 0.336 (3.0× faster) |
| scatter-1x10k | 2.89 ms (partial) | out-of-scope | — | 8.80 ms (partial) | 0.329 (3.0× faster) | 129 ms (partial) | 0.023 (44× faster) |
| bubble-1x1k | 1.60 ms (partial) | out-of-scope | — | 4.04 ms (partial) | 0.397 (2.5× faster) | 8.64 ms (partial) | 0.186 (5.4× faster) |
| candlestick-200 | 0.750 ms (partial) | out-of-scope | — | out-of-scope | — | 6.30 ms (partial) | 0.120 (8.3× faster) |
| heatmap-24x7 | 0.912 ms (partial) | out-of-scope | — | out-of-scope | — | 7.02 ms (partial) | 0.130 (7.7× faster) |
| radar-3x6 | 0.984 ms (partial) | out-of-scope | — | 2.23 ms (partial) | 0.454 (2.2× faster) | 3.32 ms (partial) | 0.296 (3.4× faster) |
| treemap-40 | 0.823 ms (partial) | out-of-scope | — | out-of-scope | — | 4.45 ms (partial) | 0.179 (5.6× faster) |
| sunburst-40 | 0.821 ms (partial) | out-of-scope | — | out-of-scope | — | 3.86 ms (partial) | 0.213 (4.7× faster) |
| tree-40 | 0.794 ms (partial) | out-of-scope | — | out-of-scope | — | 4.07 ms (partial) | 0.195 (5.1× faster) |
| sankey-20 | 0.761 ms (partial) | out-of-scope | — | out-of-scope | — | 3.05 ms (partial) | 0.238 (4.2× faster) |
| gauge-1 | 0.578 ms (partial) | out-of-scope | — | out-of-scope | — | 2.42 ms (partial) | 0.243 (4.1× faster) |
| funnel-6 | 1.06 ms (partial) | out-of-scope | — | out-of-scope | — | 2.24 ms (partial) | 0.492 (2.0× faster) |
| graph-40 | 1.22 ms (partial) | out-of-scope | — | out-of-scope | — | 4.30 ms (partial) | 0.278 (3.6× faster) |
| parallel-1000 | 0.994 ms (partial) | out-of-scope | — | out-of-scope | — | 10.3 ms (partial) | 0.097 (10× faster) |
| multi-24x-line | 4.25 ms (partial) | 11.0 ms (partial) | 0.383 (2.6× faster) | 30.8 ms (partial) | 0.139 (7.2× faster) | 91.8 ms (partial) | 0.048 (21× faster) |
| multi-12x-mixed | 3.93 ms (partial) | out-of-scope | — | 18.5 ms (partial) | 0.217 (4.6× faster) | 38.8 ms (partial) | 0.098 (10× faster) |
| multi-8x-niche | 3.51 ms (partial) | out-of-scope | — | out-of-scope | — | 21.1 ms (partial) | 0.170 (5.9× faster) |
| hover-1x100k | 155 ms (partial) | 141 ms (partial) | 1.124 (1.1× slower) | timeout | — | 2.97 s (partial) | 0.058 (17× faster) · 0% hover |
| hover-3x120-multi | 119 ms (partial) | 156 ms (partial) | 0.767 (1.3× faster) | 197 ms (partial) | 0.613 (1.6× faster) | 316 ms (partial) | 0.378 (2.6× faster) · 0% hover |
| zoom-1x100k | 54.8 ms (partial) | 56.0 ms (partial) | 0.984 (parity) | 1.33 s (partial) | 0.041 (24× faster) | timeout | — |
| stream-w600 | 124 ms (partial) | 84.1 ms (partial) | 1.508 (1.5× slower) | 328 ms (partial) | 0.409 (2.4× faster) | 1.08 s (partial) | 0.116 (8.6× faster) |
| resize-12x-mixed | 368 ms (partial) | out-of-scope | — | 1.20 s (partial) | 0.306 (3.3× faster) | 3.47 s (partial) | 0.107 (9.4× faster) |
| memory-24x-line | 870 KiB | 1.08 MiB | 0.784 (1.3× faster) | 4.36 MiB | 0.195 (5.1× faster) | 18.0 MiB | 0.047 (21× faster) |
| leak-100x-line-3x120 | +680 B/cyc | +1.16 KiB/cyc | 0.571 (1.8× faster) | +913 B/cyc | 0.744 (1.3× faster) | +2.24 KiB/cyc | 0.296 (3.4× faster) |

### Net main-thread CPU

Each value is the arm median minus the null control median for the same workload and profile.

| Workload | Null CPU | Axylo net CPU | uPlot net CPU | Chart.js net CPU | ECharts net CPU |
| --- | --- | --- | --- | --- | --- |
| line-3x120 | 0.177 ms | 1.01 ms | 0.923 ms | 2.79 ms | 6.14 ms |
| line-1x100k | 0.195 ms | 1.64 ms | 1.79 ms | 42.3 ms | 502 ms |
| line-1x1m | 0.177 ms | 4.89 ms | 10.0 ms | 349 ms | 4.92 s |
| area-3x120 | 0.199 ms | 0.867 ms | — | 2.89 ms | 5.61 ms |
| bar-3x24 | 0.184 ms | 0.858 ms | — | 2.96 ms | 4.28 ms |
| donut-1x8 | 0.175 ms | 0.823 ms | — | 1.47 ms | 2.79 ms |
| pie-1x8 | 0.174 ms | 0.833 ms | — | 1.43 ms | 2.82 ms |
| scatter-1x10k | 0.176 ms | 2.71 ms | — | 8.62 ms | 129 ms |
| bubble-1x1k | 0.185 ms | 1.42 ms | — | 3.85 ms | 8.45 ms |
| candlestick-200 | 0.173 ms | 0.577 ms | — | — | 6.13 ms |
| heatmap-24x7 | 0.166 ms | 0.746 ms | — | — | 6.85 ms |
| radar-3x6 | 0.181 ms | 0.803 ms | — | 2.05 ms | 3.14 ms |
| treemap-40 | 0.165 ms | 0.658 ms | — | — | 4.29 ms |
| sunburst-40 | 0.188 ms | 0.633 ms | — | — | 3.67 ms |
| tree-40 | 0.167 ms | 0.627 ms | — | — | 3.90 ms |
| sankey-20 | 0.188 ms | 0.573 ms | — | — | 2.86 ms |
| gauge-1 | 0.210 ms | 0.368 ms | — | — | 2.21 ms |
| funnel-6 | 0.157 ms | 0.905 ms | — | — | 2.08 ms |
| graph-40 | 0.193 ms | 1.03 ms | — | — | 4.11 ms |
| parallel-1000 | 0.169 ms | 0.825 ms | — | — | 10.1 ms |
| multi-24x-line | 0.175 ms | 4.08 ms | 10.8 ms | 30.6 ms | 91.6 ms |
| multi-12x-mixed | 0.185 ms | 3.74 ms | — | 18.3 ms | 38.6 ms |
| multi-8x-niche | 0.214 ms | 3.29 ms | — | — | 20.8 ms |
| hover-1x100k | 66.7 ms | 88.7 ms | 74.4 ms | — | 2.91 s |
| hover-3x120-multi | 66.6 ms | 52.5 ms | 89.9 ms | 130 ms | 250 ms |
| zoom-1x100k | 3.65 ms | 51.2 ms | 52.4 ms | 1.32 s | — |
| stream-w600 | 21.2 ms | 103 ms | 62.9 ms | 306 ms | 1.06 s |
| resize-12x-mixed | 39.0 ms | 329 ms | — | 1.17 s | 3.44 s |

## Exceptions

- line-3x120 · Axylo (default): **partial** — Evidence unavailable for criticalPathMs
- line-3x120 · uPlot (default): **partial** — Evidence unavailable for criticalPathMs
- line-3x120 · Chart.js (default): **partial** — Evidence unavailable for criticalPathMs
- line-3x120 · ECharts (default): **partial** — Evidence unavailable for criticalPathMs
- line-3x120 · Null control (default): **partial** — Evidence unavailable for criticalPathMs
- line-3x120 · Axylo (match-uplot): **partial** — Evidence unavailable for criticalPathMs
- line-3x120 · Axylo (match-chartjs): **partial** — Evidence unavailable for criticalPathMs
- line-3x120 · Axylo (match-echarts): **partial** — Evidence unavailable for criticalPathMs
- line-3x120 · Axylo (crafted): **partial** — Evidence unavailable for criticalPathMs
- line-3x120 · uPlot (crafted): **partial** — Evidence unavailable for criticalPathMs
- line-3x120 · Chart.js (crafted): **partial** — Evidence unavailable for criticalPathMs
- line-3x120 · ECharts (crafted): **partial** — Evidence unavailable for criticalPathMs
- line-1x100k · Axylo (default): **partial** — Evidence unavailable for criticalPathMs
- line-1x100k · uPlot (default): **partial** — Evidence unavailable for criticalPathMs
- line-1x100k · Chart.js (default): **partial** — Evidence unavailable for criticalPathMs
- line-1x100k · ECharts (default): **partial** — Evidence unavailable for criticalPathMs
- line-1x100k · Null control (default): **partial** — Evidence unavailable for criticalPathMs
- line-1x100k · Axylo (match-uplot): **partial** — Evidence unavailable for criticalPathMs
- line-1x100k · Axylo (match-chartjs): **partial** — Evidence unavailable for criticalPathMs
- line-1x100k · Axylo (match-echarts): **partial** — Evidence unavailable for criticalPathMs
- line-1x100k · Axylo (crafted): **partial** — Evidence unavailable for criticalPathMs
- line-1x100k · uPlot (crafted): **partial** — Evidence unavailable for criticalPathMs
- line-1x100k · Chart.js (crafted): **partial** — Evidence unavailable for criticalPathMs
- line-1x100k · ECharts (crafted): **partial** — Evidence unavailable for criticalPathMs
- line-1x1m · Axylo (default): **partial** — Evidence unavailable for criticalPathMs
- line-1x1m · uPlot (default): **partial** — Evidence unavailable for criticalPathMs
- line-1x1m · Chart.js (default): **partial** — Evidence unavailable for criticalPathMs
- line-1x1m · ECharts (default): **partial** — Evidence unavailable for criticalPathMs
- line-1x1m · Null control (default): **partial** — Evidence unavailable for criticalPathMs
- line-1x1m · Axylo (match-uplot): **partial** — Evidence unavailable for criticalPathMs
- line-1x1m · Axylo (match-chartjs): **partial** — Evidence unavailable for criticalPathMs
- line-1x1m · Axylo (match-echarts): **partial** — Evidence unavailable for criticalPathMs
- line-1x1m · Axylo (crafted): **partial** — Evidence unavailable for criticalPathMs
- line-1x1m · uPlot (crafted): **partial** — Evidence unavailable for criticalPathMs
- line-1x1m · Chart.js (crafted): **partial** — Evidence unavailable for criticalPathMs
- line-1x1m · ECharts (crafted): **partial** — Evidence unavailable for criticalPathMs
- area-3x120 · Axylo (default): **partial** — Evidence unavailable for criticalPathMs
- area-3x120 · Chart.js (default): **partial** — Evidence unavailable for criticalPathMs
- area-3x120 · ECharts (default): **partial** — Evidence unavailable for criticalPathMs
- area-3x120 · Null control (default): **partial** — Evidence unavailable for criticalPathMs
- area-3x120 · Axylo (match-chartjs): **partial** — Evidence unavailable for criticalPathMs
- area-3x120 · Axylo (match-echarts): **partial** — Evidence unavailable for criticalPathMs
- area-3x120 · Axylo (crafted): **partial** — Evidence unavailable for criticalPathMs
- area-3x120 · Chart.js (crafted): **partial** — Evidence unavailable for criticalPathMs
- area-3x120 · ECharts (crafted): **partial** — Evidence unavailable for criticalPathMs
- bar-3x24 · Axylo (default): **partial** — Evidence unavailable for criticalPathMs
- bar-3x24 · Chart.js (default): **partial** — Evidence unavailable for criticalPathMs
- bar-3x24 · ECharts (default): **partial** — Evidence unavailable for criticalPathMs
- bar-3x24 · Null control (default): **partial** — Evidence unavailable for criticalPathMs
- bar-3x24 · Axylo (match-chartjs): **partial** — Evidence unavailable for criticalPathMs
- bar-3x24 · Axylo (match-echarts): **partial** — Evidence unavailable for criticalPathMs
- bar-3x24 · Axylo (crafted): **partial** — Evidence unavailable for criticalPathMs
- bar-3x24 · Chart.js (crafted): **partial** — Evidence unavailable for criticalPathMs
- bar-3x24 · ECharts (crafted): **partial** — Evidence unavailable for criticalPathMs
- donut-1x8 · Axylo (default): **partial** — Evidence unavailable for criticalPathMs
- donut-1x8 · Chart.js (default): **partial** — Evidence unavailable for criticalPathMs
- donut-1x8 · ECharts (default): **partial** — Evidence unavailable for criticalPathMs
- donut-1x8 · Null control (default): **partial** — Evidence unavailable for criticalPathMs
- donut-1x8 · Axylo (match-chartjs): **partial** — Evidence unavailable for criticalPathMs
- donut-1x8 · Axylo (match-echarts): **partial** — Evidence unavailable for criticalPathMs
- donut-1x8 · Axylo (crafted): **partial** — Evidence unavailable for criticalPathMs
- donut-1x8 · Chart.js (crafted): **partial** — Evidence unavailable for criticalPathMs
- donut-1x8 · ECharts (crafted): **partial** — Evidence unavailable for criticalPathMs
- pie-1x8 · Axylo (default): **partial** — Evidence unavailable for criticalPathMs
- pie-1x8 · Chart.js (default): **partial** — Evidence unavailable for criticalPathMs
- pie-1x8 · ECharts (default): **partial** — Evidence unavailable for criticalPathMs
- pie-1x8 · Null control (default): **partial** — Evidence unavailable for criticalPathMs
- pie-1x8 · Axylo (match-chartjs): **partial** — Evidence unavailable for criticalPathMs
- pie-1x8 · Axylo (match-echarts): **partial** — Evidence unavailable for criticalPathMs
- pie-1x8 · Axylo (crafted): **partial** — Evidence unavailable for criticalPathMs
- pie-1x8 · Chart.js (crafted): **partial** — Evidence unavailable for criticalPathMs
- pie-1x8 · ECharts (crafted): **partial** — Evidence unavailable for criticalPathMs
- scatter-1x10k · Axylo (default): **partial** — Evidence unavailable for criticalPathMs
- scatter-1x10k · Chart.js (default): **partial** — Evidence unavailable for criticalPathMs
- scatter-1x10k · ECharts (default): **partial** — Evidence unavailable for criticalPathMs
- scatter-1x10k · Null control (default): **partial** — Evidence unavailable for criticalPathMs
- scatter-1x10k · Axylo (match-chartjs): **partial** — Evidence unavailable for criticalPathMs
- scatter-1x10k · Axylo (match-echarts): **partial** — Evidence unavailable for criticalPathMs
- scatter-1x10k · Axylo (crafted): **partial** — Evidence unavailable for criticalPathMs
- scatter-1x10k · Chart.js (crafted): **partial** — Evidence unavailable for criticalPathMs
- scatter-1x10k · ECharts (crafted): **partial** — Evidence unavailable for criticalPathMs
- bubble-1x1k · Axylo (default): **partial** — Evidence unavailable for criticalPathMs
- bubble-1x1k · Chart.js (default): **partial** — Evidence unavailable for criticalPathMs
- bubble-1x1k · ECharts (default): **partial** — Evidence unavailable for criticalPathMs
- bubble-1x1k · Null control (default): **partial** — Evidence unavailable for criticalPathMs
- bubble-1x1k · Axylo (match-chartjs): **partial** — Evidence unavailable for criticalPathMs
- bubble-1x1k · Axylo (match-echarts): **partial** — Evidence unavailable for criticalPathMs
- bubble-1x1k · Axylo (crafted): **partial** — Evidence unavailable for criticalPathMs
- bubble-1x1k · Chart.js (crafted): **partial** — Evidence unavailable for criticalPathMs
- bubble-1x1k · ECharts (crafted): **partial** — Evidence unavailable for criticalPathMs
- candlestick-200 · Axylo (default): **partial** — Evidence unavailable for criticalPathMs
- candlestick-200 · ECharts (default): **partial** — Evidence unavailable for criticalPathMs
- candlestick-200 · Null control (default): **partial** — Evidence unavailable for criticalPathMs
- candlestick-200 · Axylo (match-echarts): **partial** — Evidence unavailable for criticalPathMs
- candlestick-200 · Axylo (crafted): **partial** — Evidence unavailable for criticalPathMs
- candlestick-200 · ECharts (crafted): **partial** — Evidence unavailable for criticalPathMs
- heatmap-24x7 · Axylo (default): **partial** — Evidence unavailable for criticalPathMs
- heatmap-24x7 · ECharts (default): **partial** — Evidence unavailable for criticalPathMs
- heatmap-24x7 · Null control (default): **partial** — Evidence unavailable for criticalPathMs
- heatmap-24x7 · Axylo (match-echarts): **partial** — Evidence unavailable for criticalPathMs
- heatmap-24x7 · Axylo (crafted): **partial** — Evidence unavailable for criticalPathMs
- heatmap-24x7 · ECharts (crafted): **partial** — Evidence unavailable for criticalPathMs
- radar-3x6 · Axylo (default): **partial** — Evidence unavailable for criticalPathMs
- radar-3x6 · Chart.js (default): **partial** — Evidence unavailable for criticalPathMs
- radar-3x6 · ECharts (default): **partial** — Evidence unavailable for criticalPathMs
- radar-3x6 · Null control (default): **partial** — Evidence unavailable for criticalPathMs
- radar-3x6 · Axylo (match-chartjs): **partial** — Evidence unavailable for criticalPathMs
- radar-3x6 · Axylo (match-echarts): **partial** — Evidence unavailable for criticalPathMs
- radar-3x6 · Axylo (crafted): **partial** — Evidence unavailable for criticalPathMs
- radar-3x6 · Chart.js (crafted): **partial** — Evidence unavailable for criticalPathMs
- radar-3x6 · ECharts (crafted): **partial** — Evidence unavailable for criticalPathMs
- treemap-40 · Axylo (default): **partial** — Evidence unavailable for criticalPathMs
- treemap-40 · ECharts (default): **partial** — Evidence unavailable for criticalPathMs
- treemap-40 · Null control (default): **partial** — Evidence unavailable for criticalPathMs
- treemap-40 · Axylo (match-echarts): **partial** — Evidence unavailable for criticalPathMs
- treemap-40 · Axylo (crafted): **partial** — Evidence unavailable for criticalPathMs
- treemap-40 · ECharts (crafted): **partial** — Evidence unavailable for criticalPathMs
- sunburst-40 · Axylo (default): **partial** — Evidence unavailable for criticalPathMs
- sunburst-40 · ECharts (default): **partial** — Evidence unavailable for criticalPathMs
- sunburst-40 · Null control (default): **partial** — Evidence unavailable for criticalPathMs
- sunburst-40 · Axylo (match-echarts): **partial** — Evidence unavailable for criticalPathMs
- sunburst-40 · Axylo (crafted): **partial** — Evidence unavailable for criticalPathMs
- sunburst-40 · ECharts (crafted): **partial** — Evidence unavailable for criticalPathMs
- tree-40 · Axylo (default): **partial** — Evidence unavailable for criticalPathMs
- tree-40 · ECharts (default): **partial** — Evidence unavailable for criticalPathMs
- tree-40 · Null control (default): **partial** — Evidence unavailable for criticalPathMs
- tree-40 · Axylo (match-echarts): **partial** — Evidence unavailable for criticalPathMs
- tree-40 · Axylo (crafted): **partial** — Evidence unavailable for criticalPathMs
- tree-40 · ECharts (crafted): **partial** — Evidence unavailable for criticalPathMs
- sankey-20 · Axylo (default): **partial** — Evidence unavailable for criticalPathMs
- sankey-20 · ECharts (default): **partial** — Evidence unavailable for criticalPathMs
- sankey-20 · Null control (default): **partial** — Evidence unavailable for criticalPathMs
- sankey-20 · Axylo (match-echarts): **partial** — Evidence unavailable for criticalPathMs
- sankey-20 · Axylo (crafted): **partial** — Evidence unavailable for criticalPathMs
- sankey-20 · ECharts (crafted): **partial** — Evidence unavailable for criticalPathMs
- gauge-1 · Axylo (default): **partial** — Evidence unavailable for criticalPathMs
- gauge-1 · ECharts (default): **partial** — Evidence unavailable for criticalPathMs
- gauge-1 · Null control (default): **partial** — Evidence unavailable for criticalPathMs
- gauge-1 · Axylo (match-echarts): **partial** — Evidence unavailable for criticalPathMs
- gauge-1 · Axylo (crafted): **partial** — Evidence unavailable for criticalPathMs
- gauge-1 · ECharts (crafted): **partial** — Evidence unavailable for criticalPathMs
- funnel-6 · Axylo (default): **partial** — Evidence unavailable for criticalPathMs
- funnel-6 · ECharts (default): **partial** — Evidence unavailable for criticalPathMs
- funnel-6 · Null control (default): **partial** — Evidence unavailable for criticalPathMs
- funnel-6 · Axylo (match-echarts): **partial** — Evidence unavailable for criticalPathMs
- funnel-6 · Axylo (crafted): **partial** — Evidence unavailable for criticalPathMs
- funnel-6 · ECharts (crafted): **partial** — Evidence unavailable for criticalPathMs
- graph-40 · Axylo (default): **partial** — Evidence unavailable for criticalPathMs
- graph-40 · ECharts (default): **partial** — Evidence unavailable for criticalPathMs
- graph-40 · Null control (default): **partial** — Evidence unavailable for criticalPathMs
- graph-40 · Axylo (match-echarts): **partial** — Evidence unavailable for criticalPathMs
- graph-40 · Axylo (crafted): **partial** — Evidence unavailable for criticalPathMs
- graph-40 · ECharts (crafted): **partial** — Evidence unavailable for criticalPathMs
- parallel-1000 · Axylo (default): **partial** — Evidence unavailable for criticalPathMs
- parallel-1000 · ECharts (default): **partial** — Evidence unavailable for criticalPathMs
- parallel-1000 · Null control (default): **partial** — Evidence unavailable for criticalPathMs
- parallel-1000 · Axylo (match-echarts): **partial** — Evidence unavailable for criticalPathMs
- parallel-1000 · Axylo (crafted): **partial** — Evidence unavailable for criticalPathMs
- parallel-1000 · ECharts (crafted): **partial** — Evidence unavailable for criticalPathMs
- multi-24x-line · Axylo (default): **partial** — Evidence unavailable for criticalPathMs
- multi-24x-line · uPlot (default): **partial** — Evidence unavailable for criticalPathMs
- multi-24x-line · Chart.js (default): **partial** — Evidence unavailable for criticalPathMs
- multi-24x-line · ECharts (default): **partial** — Evidence unavailable for criticalPathMs
- multi-24x-line · Null control (default): **partial** — Evidence unavailable for criticalPathMs
- multi-24x-line · Axylo (match-uplot): **partial** — Evidence unavailable for criticalPathMs
- multi-24x-line · Axylo (match-chartjs): **partial** — Evidence unavailable for criticalPathMs
- multi-24x-line · Axylo (match-echarts): **partial** — Evidence unavailable for criticalPathMs
- multi-24x-line · Axylo (crafted): **partial** — Evidence unavailable for criticalPathMs
- multi-24x-line · uPlot (crafted): **partial** — Evidence unavailable for criticalPathMs
- multi-24x-line · Chart.js (crafted): **partial** — Evidence unavailable for criticalPathMs
- multi-24x-line · ECharts (crafted): **partial** — Evidence unavailable for criticalPathMs
- multi-12x-mixed · Axylo (default): **partial** — Evidence unavailable for criticalPathMs
- multi-12x-mixed · Chart.js (default): **partial** — Evidence unavailable for criticalPathMs
- multi-12x-mixed · ECharts (default): **partial** — Evidence unavailable for criticalPathMs
- multi-12x-mixed · Null control (default): **partial** — Evidence unavailable for criticalPathMs
- multi-12x-mixed · Axylo (match-chartjs): **partial** — Evidence unavailable for criticalPathMs
- multi-12x-mixed · Axylo (match-echarts): **partial** — Evidence unavailable for criticalPathMs
- multi-12x-mixed · Axylo (crafted): **partial** — Evidence unavailable for criticalPathMs
- multi-12x-mixed · Chart.js (crafted): **partial** — Evidence unavailable for criticalPathMs
- multi-12x-mixed · ECharts (crafted): **partial** — Evidence unavailable for criticalPathMs
- multi-8x-niche · Axylo (default): **partial** — Evidence unavailable for criticalPathMs
- multi-8x-niche · ECharts (default): **partial** — Evidence unavailable for criticalPathMs
- multi-8x-niche · Null control (default): **partial** — Evidence unavailable for criticalPathMs
- multi-8x-niche · Axylo (match-echarts): **partial** — Evidence unavailable for criticalPathMs
- multi-8x-niche · Axylo (crafted): **partial** — Evidence unavailable for criticalPathMs
- multi-8x-niche · ECharts (crafted): **partial** — Evidence unavailable for criticalPathMs
- hover-1x100k · Axylo (default): **partial** — Evidence unavailable for droppedFramePct, criticalPathMs
- hover-1x100k · uPlot (default): **partial** — Evidence unavailable for droppedFramePct, criticalPathMs
- hover-1x100k · Chart.js (default): **timeout** — Sample exceeded 30000 ms
- hover-1x100k · ECharts (default): **partial** — Evidence unavailable for droppedFramePct, criticalPathMs
- hover-1x100k · Null control (default): **partial** — Evidence unavailable for droppedFramePct, criticalPathMs
- hover-1x100k · Axylo (match-uplot): **partial** — Evidence unavailable for droppedFramePct, criticalPathMs
- hover-1x100k · Axylo (match-chartjs): **partial** — Evidence unavailable for droppedFramePct, criticalPathMs
- hover-1x100k · Axylo (match-echarts): **partial** — Evidence unavailable for droppedFramePct, criticalPathMs
- hover-1x100k · Axylo (crafted): **partial** — Evidence unavailable for droppedFramePct, criticalPathMs
- hover-1x100k · uPlot (crafted): **partial** — Evidence unavailable for droppedFramePct, criticalPathMs
- hover-1x100k · Chart.js (crafted): **partial** — Evidence unavailable for droppedFramePct, criticalPathMs
- hover-1x100k · ECharts (crafted): **partial** — Evidence unavailable for droppedFramePct, criticalPathMs
- hover-3x120-multi · Axylo (default): **partial** — Evidence unavailable for droppedFramePct, criticalPathMs
- hover-3x120-multi · uPlot (default): **partial** — Evidence unavailable for droppedFramePct, criticalPathMs
- hover-3x120-multi · Chart.js (default): **partial** — Evidence unavailable for droppedFramePct, criticalPathMs
- hover-3x120-multi · ECharts (default): **partial** — Evidence unavailable for droppedFramePct, criticalPathMs
- hover-3x120-multi · Null control (default): **partial** — Evidence unavailable for droppedFramePct, criticalPathMs
- hover-3x120-multi · Axylo (match-uplot): **partial** — Evidence unavailable for droppedFramePct, criticalPathMs
- hover-3x120-multi · Axylo (match-chartjs): **partial** — Evidence unavailable for droppedFramePct, criticalPathMs
- hover-3x120-multi · Axylo (match-echarts): **partial** — Evidence unavailable for droppedFramePct, criticalPathMs
- hover-3x120-multi · Axylo (crafted): **partial** — Evidence unavailable for droppedFramePct, criticalPathMs
- hover-3x120-multi · uPlot (crafted): **partial** — Evidence unavailable for droppedFramePct, criticalPathMs
- hover-3x120-multi · Chart.js (crafted): **partial** — Evidence unavailable for droppedFramePct, criticalPathMs
- hover-3x120-multi · ECharts (crafted): **partial** — Evidence unavailable for droppedFramePct, criticalPathMs
- zoom-1x100k · Axylo (default): **partial** — Evidence unavailable for droppedFramePct, criticalPathMs
- zoom-1x100k · uPlot (default): **partial** — Evidence unavailable for droppedFramePct, criticalPathMs
- zoom-1x100k · Chart.js (default): **partial** — Evidence unavailable for droppedFramePct, criticalPathMs
- zoom-1x100k · ECharts (default): **timeout** — Sample exceeded 30000 ms
- zoom-1x100k · Null control (default): **partial** — Evidence unavailable for droppedFramePct, criticalPathMs
- zoom-1x100k · Axylo (match-uplot): **partial** — Evidence unavailable for droppedFramePct, criticalPathMs
- zoom-1x100k · Axylo (match-chartjs): **partial** — Evidence unavailable for droppedFramePct, criticalPathMs
- zoom-1x100k · Axylo (match-echarts): **partial** — Evidence unavailable for droppedFramePct, criticalPathMs
- zoom-1x100k · Axylo (crafted): **partial** — Evidence unavailable for droppedFramePct, criticalPathMs
- zoom-1x100k · uPlot (crafted): **partial** — Evidence unavailable for droppedFramePct, criticalPathMs
- zoom-1x100k · Chart.js (crafted): **partial** — Evidence unavailable for droppedFramePct, criticalPathMs
- zoom-1x100k · ECharts (crafted): **partial** — Evidence unavailable for droppedFramePct, criticalPathMs
- stream-w600 · Axylo (default): **partial** — Evidence unavailable for droppedFramePct, criticalPathMs
- stream-w600 · uPlot (default): **partial** — Evidence unavailable for droppedFramePct, criticalPathMs
- stream-w600 · Chart.js (default): **partial** — Evidence unavailable for droppedFramePct, criticalPathMs
- stream-w600 · ECharts (default): **partial** — Evidence unavailable for droppedFramePct, criticalPathMs
- stream-w600 · Null control (default): **partial** — Evidence unavailable for droppedFramePct, criticalPathMs
- stream-w600 · Axylo (match-uplot): **partial** — Evidence unavailable for droppedFramePct, criticalPathMs
- stream-w600 · Axylo (match-chartjs): **partial** — Evidence unavailable for droppedFramePct, criticalPathMs
- stream-w600 · Axylo (match-echarts): **partial** — Evidence unavailable for droppedFramePct, criticalPathMs
- stream-w600 · Axylo (crafted): **partial** — Evidence unavailable for droppedFramePct, criticalPathMs
- stream-w600 · uPlot (crafted): **partial** — Evidence unavailable for droppedFramePct, criticalPathMs
- stream-w600 · Chart.js (crafted): **partial** — Evidence unavailable for droppedFramePct, criticalPathMs
- stream-w600 · ECharts (crafted): **partial** — Evidence unavailable for droppedFramePct, criticalPathMs
- resize-12x-mixed · Axylo (default): **partial** — Evidence unavailable for droppedFramePct, criticalPathMs
- resize-12x-mixed · Chart.js (default): **partial** — Evidence unavailable for droppedFramePct, criticalPathMs
- resize-12x-mixed · ECharts (default): **partial** — Evidence unavailable for droppedFramePct, criticalPathMs
- resize-12x-mixed · Null control (default): **partial** — Evidence unavailable for droppedFramePct, criticalPathMs
- resize-12x-mixed · Axylo (match-chartjs): **partial** — Evidence unavailable for droppedFramePct, criticalPathMs
- resize-12x-mixed · Axylo (match-echarts): **partial** — Evidence unavailable for droppedFramePct, criticalPathMs
- resize-12x-mixed · Axylo (crafted): **partial** — Evidence unavailable for droppedFramePct, criticalPathMs
- resize-12x-mixed · Chart.js (crafted): **partial** — Evidence unavailable for droppedFramePct, criticalPathMs
- resize-12x-mixed · ECharts (crafted): **partial** — Evidence unavailable for droppedFramePct, criticalPathMs
