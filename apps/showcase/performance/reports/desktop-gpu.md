# Axylo Bench v3

- Axylo commit: `cd1532469e4e08adddb9d4db259ac517e77be40c` (C100: sync STATUS, CHANGELOG, READMEs, and docs stability page through C99)
- Profile: desktop-gpu · sampling n=7 runs / 3 traces · motion policy no-entry-animation
- All lenses disable entry animation (animation: false) and ECharts update animation (animationDurationUpdate: 0) for every peer, so timings, the default lens included, exclude peer entry and update motion rather than measuring animation frames.
- Ratio direction everywhere: **Axylo / Peer** (below 1 = Axylo faster / lower cost)
- Retina companion: attached · gallery captures: 219

## Lens summary

| Lens | Axylo leads | Geomean per peer | Biggest win | Worst gap |
| --- | --- | --- | --- | --- |
| Default | 28 / 30 | uPlot 0.769 (1.3× faster); Chart.js 0.237 (4.2× faster); ECharts 0.115 (8.7× faster) | 1148× faster (0.001) line-1x1m vs ECharts | 1.6× slower (1.585) stream-w600 vs uPlot |
| Match uPlot | 8 / 10 | uPlot 0.765 (1.3× faster) | 2.3× faster (0.435) line-1x1m vs uPlot | 1.5× slower (1.473) stream-w600 vs uPlot |
| Match Chart.js | 18 / 18 | Chart.js 0.277 (3.6× faster) | 65× faster (0.015) line-1x1m vs Chart.js | 1.2× faster (0.834) hover-3x120-multi vs Chart.js |
| Match ECharts | 27 / 27 | ECharts 0.105 (9.5× faster) | 1073× faster (0.001) line-1x1m vs ECharts | 3.0× faster (0.337) leak-100x-line-3x120 vs ECharts |
| Crafted UI/UX | 27 / 30 | uPlot 0.817 (1.2× faster); Chart.js 0.311 (3.2× faster); ECharts 0.201 (5.0× faster) | 45× faster (0.022) scatter-1x10k vs ECharts | 1.1× slower (1.102) stream-w600 vs uPlot |

## Workloads (Default lens, primary metric)

| Workload | Axylo | uPlot | Axylo / Peer | Chart.js | Axylo / Peer | ECharts | Axylo / Peer |
| --- | --- | --- | --- | --- | --- | --- | --- |
| line-3x120 | 1.07 ms (partial) | 1.21 ms (partial) | 0.865 (1.2× faster) | 2.94 ms (partial) | 0.360 (2.8× faster) | 6.13 ms (partial) | 0.174 (5.7× faster) |
| line-1x100k | 1.43 ms (partial) | 1.71 ms (partial) | 0.836 (1.2× faster) | 39.1 ms (partial) | 0.036 (28× faster) | 494 ms (partial) | 0.003 (337× faster) |
| line-1x1m | 4.46 ms (partial) | 10.1 ms (partial) | 0.442 (2.3× faster) | 332 ms (partial) | 0.014 (74× faster) | 5.12 s (partial) | 0.001 (1148× faster) |
| area-3x120 | 1.08 ms (partial) | out-of-scope | — | 3.05 ms (partial) | 0.353 (2.8× faster) | 5.51 ms (partial) | 0.189 (5.3× faster) |
| bar-3x24 | 0.984 ms (partial) | out-of-scope | — | 3.10 ms (partial) | 0.321 (3.1× faster) | 4.35 ms (partial) | 0.231 (4.3× faster) |
| donut-1x8 | 0.995 ms (partial) | out-of-scope | — | 1.65 ms (partial) | 0.602 (1.7× faster) | 3.05 ms (partial) | 0.307 (3.3× faster) |
| pie-1x8 | 0.967 ms (partial) | out-of-scope | — | 1.65 ms (partial) | 0.583 (1.7× faster) | 3.08 ms (partial) | 0.301 (3.3× faster) |
| scatter-1x10k | 2.85 ms (partial) | out-of-scope | — | 8.84 ms (partial) | 0.313 (3.2× faster) | 136 ms (partial) | 0.021 (48× faster) |
| bubble-1x1k | 1.59 ms (partial) | out-of-scope | — | 3.66 ms (partial) | 0.436 (2.3× faster) | 8.46 ms (partial) | 0.188 (5.3× faster) |
| candlestick-200 | 0.785 ms (partial) | out-of-scope | — | out-of-scope | — | 6.33 ms (partial) | 0.123 (8.1× faster) |
| heatmap-24x7 | 0.964 ms (partial) | out-of-scope | — | out-of-scope | — | 5.42 ms (partial) | 0.178 (5.6× faster) |
| radar-3x6 | 1.05 ms (partial) | out-of-scope | — | 2.22 ms (partial) | 0.467 (2.1× faster) | 3.28 ms (partial) | 0.312 (3.2× faster) |
| treemap-40 | 0.873 ms (partial) | out-of-scope | — | out-of-scope | — | 4.02 ms (partial) | 0.200 (5.0× faster) |
| sunburst-40 | 0.787 ms (partial) | out-of-scope | — | out-of-scope | — | 4.04 ms (partial) | 0.201 (5.0× faster) |
| tree-40 | 0.739 ms (partial) | out-of-scope | — | out-of-scope | — | 4.00 ms (partial) | 0.185 (5.4× faster) |
| sankey-20 | 0.788 ms (partial) | out-of-scope | — | out-of-scope | — | 3.12 ms (partial) | 0.250 (4.0× faster) |
| gauge-1 | 0.550 ms (partial) | out-of-scope | — | out-of-scope | — | 2.49 ms (partial) | 0.221 (4.5× faster) |
| funnel-6 | 1.11 ms (partial) | out-of-scope | — | out-of-scope | — | 2.28 ms (partial) | 0.489 (2.0× faster) |
| graph-40 | 1.22 ms (partial) | out-of-scope | — | out-of-scope | — | 4.32 ms (partial) | 0.283 (3.5× faster) |
| parallel-1000 | 1.01 ms (partial) | out-of-scope | — | out-of-scope | — | 10.8 ms (partial) | 0.101 (9.9× faster) |
| multi-24x-line | 4.29 ms (partial) | 7.68 ms (partial) | 0.552 (1.8× faster) | 31.7 ms (partial) | 0.135 (7.4× faster) | 75.2 ms (partial) | 0.058 (17× faster) |
| multi-12x-mixed | 4.06 ms (partial) | out-of-scope | — | 17.7 ms (partial) | 0.229 (4.4× faster) | 37.5 ms (partial) | 0.109 (9.2× faster) |
| multi-8x-niche | 3.31 ms (partial) | out-of-scope | — | out-of-scope | — | 20.9 ms (partial) | 0.159 (6.3× faster) |
| hover-1x100k | 152 ms (partial) | 147 ms (partial) | 1.033 (1.0× slower) | timeout | — | 2.76 s (partial) | 0.056 (18× faster) · 0% hover |
| hover-3x120-multi | 122 ms (partial) | 162 ms (partial) | 0.751 (1.3× faster) | 180 ms (partial) | 0.658 (1.5× faster) | 321 ms (partial) | 0.376 (2.7× faster) · 0% hover |
| zoom-1x100k | 41.1 ms (partial) | 48.9 ms (partial) | 0.842 (1.2× faster) | 1.26 s (partial) | 0.032 (31× faster) | timeout | — |
| stream-w600 | 128 ms (partial) | 81.2 ms (partial) | 1.585 (1.6× slower) | 299 ms (partial) | 0.428 (2.3× faster) | 1.07 s (partial) | 0.119 (8.4× faster) |
| resize-12x-mixed | 361 ms (partial) | out-of-scope | — | 1.18 s (partial) | 0.306 (3.3× faster) | 3.47 s (partial) | 0.104 (9.6× faster) |
| memory-24x-line | 870 KiB | 1.08 MiB | 0.789 (1.3× faster) | 4.36 MiB | 0.195 (5.1× faster) | 18.0 MiB | 0.047 (21× faster) |
| leak-100x-line-3x120 | +680 B/cyc | +1.33 KiB/cyc | 0.498 (2.0× faster) | +908 B/cyc | 0.748 (1.3× faster) | +2.22 KiB/cyc | 0.299 (3.3× faster) |

### Net main-thread CPU

Each value is the arm median minus the null control median for the same workload and profile.

| Workload | Null CPU | Axylo net CPU | uPlot net CPU | Chart.js net CPU | ECharts net CPU |
| --- | --- | --- | --- | --- | --- |
| line-3x120 | 0.182 ms | 0.888 ms | 1.03 ms | 2.76 ms | 5.95 ms |
| line-1x100k | 0.169 ms | 1.26 ms | 1.54 ms | 38.9 ms | 494 ms |
| line-1x1m | 0.164 ms | 4.30 ms | 9.92 ms | 332 ms | 5.12 s |
| area-3x120 | 0.164 ms | 0.915 ms | — | 2.89 ms | 5.35 ms |
| bar-3x24 | 0.192 ms | 0.792 ms | — | 2.91 ms | 4.16 ms |
| donut-1x8 | 0.162 ms | 0.833 ms | — | 1.49 ms | 2.89 ms |
| pie-1x8 | 0.183 ms | 0.784 ms | — | 1.47 ms | 2.90 ms |
| scatter-1x10k | 0.165 ms | 2.69 ms | — | 8.67 ms | 136 ms |
| bubble-1x1k | 0.168 ms | 1.42 ms | — | 3.49 ms | 8.30 ms |
| candlestick-200 | 0.178 ms | 0.607 ms | — | — | 6.15 ms |
| heatmap-24x7 | 0.167 ms | 0.797 ms | — | — | 5.25 ms |
| radar-3x6 | 0.181 ms | 0.870 ms | — | 2.04 ms | 3.10 ms |
| treemap-40 | 0.161 ms | 0.712 ms | — | — | 3.86 ms |
| sunburst-40 | 0.158 ms | 0.629 ms | — | — | 3.88 ms |
| tree-40 | 0.181 ms | 0.558 ms | — | — | 3.82 ms |
| sankey-20 | 0.168 ms | 0.620 ms | — | — | 2.95 ms |
| gauge-1 | 0.168 ms | 0.382 ms | — | — | 2.32 ms |
| funnel-6 | 0.174 ms | 0.932 ms | — | — | 2.11 ms |
| graph-40 | 0.161 ms | 1.06 ms | — | — | 4.15 ms |
| parallel-1000 | 0.174 ms | 0.841 ms | — | — | 10.6 ms |
| multi-24x-line | 0.191 ms | 4.10 ms | 7.48 ms | 31.5 ms | 75.0 ms |
| multi-12x-mixed | 0.194 ms | 3.86 ms | — | 17.5 ms | 37.3 ms |
| multi-8x-niche | 0.184 ms | 3.13 ms | — | — | 20.7 ms |
| hover-1x100k | 69.3 ms | 83.1 ms | 77.8 ms | — | 2.69 s |
| hover-3x120-multi | 66.7 ms | 54.8 ms | 95.1 ms | 113 ms | 254 ms |
| zoom-1x100k | 3.77 ms | 37.3 ms | 45.1 ms | 1.26 s | — |
| stream-w600 | 18.2 ms | 110 ms | 62.9 ms | 281 ms | 1.05 s |
| resize-12x-mixed | 37.9 ms | 323 ms | — | 1.14 s | 3.44 s |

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
