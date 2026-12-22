# Axylo Bench v3

- Axylo commit: `cd1532469e4e08adddb9d4db259ac517e77be40c` (C100: sync STATUS, CHANGELOG, READMEs, and docs stability page through C99)
- Profile: desktop-gpu · sampling n=7 runs / 3 traces · motion policy no-entry-animation
- All lenses disable entry animation (animation: false) and ECharts update animation (animationDurationUpdate: 0) for every peer, so timings, the default lens included, exclude peer entry and update motion rather than measuring animation frames.
- Ratio direction everywhere: **Axylo / Peer** (below 1 = Axylo faster / lower cost)
- Retina companion: none · gallery captures: 65

## Lens summary

| Lens | Axylo leads | Geomean per peer | Biggest win | Worst gap |
| --- | --- | --- | --- | --- |
| Default | 0 / 0 | — | — | — |
| Match uPlot | 0 / 0 | — | — | — |
| Match Chart.js | 0 / 0 | — | — | — |
| Match ECharts | 0 / 0 | — | — | — |
| Crafted UI/UX | 0 / 0 | — | — | — |

## Workloads (Default lens, primary metric)

| Workload | Axylo | SVG floor | Axylo / SVG floor |
| --- | --- | --- | --- |
| line-3x120 | 1.15 ms (partial) | 0.315 ms (partial) | 3.844 (3.8× slower) · Control |
| line-1x100k | 1.40 ms (partial) | 1.20 ms (partial) | 1.152 (1.2× slower) · Control |
| area-3x120 | 1.07 ms (partial) | 0.324 ms (partial) | 3.322 (3.3× slower) · Control |
| bar-3x24 | 1.04 ms (partial) | 0.261 ms (partial) | 4.262 (4.3× slower) · Control |
| scatter-1x10k | 2.86 ms (partial) | 2.10 ms (partial) | 1.331 (1.3× slower) · Control |
| donut-1x8 | 0.987 ms (partial) | 0.218 ms (partial) | 4.069 (4.1× slower) · Control |
| pie-1x8 | 0.997 ms (partial) | 0.255 ms (partial) | 3.956 (4.0× slower) · Control |
| heatmap-24x7 | 0.943 ms (partial) | error | — |
| candlestick-200 | 0.724 ms (partial) | 0.358 ms (partial) | 2.022 (2.0× slower) · Control |
| treemap-40 | 0.796 ms (partial) | 0.322 ms (partial) | 2.491 (2.5× slower) · Control |
| sankey-20 | 0.765 ms (partial) | 0.386 ms (partial) | 1.982 (2.0× slower) · Control |
| graph-40 | 1.18 ms (partial) | 0.332 ms (partial) | 3.572 (3.6× slower) · Control |
| parallel-1000 | 1.00 ms (partial) | 1.14 ms (partial) | 0.880 (1.1× faster) · Control |

## Exceptions

- line-3x120 · Axylo (default): **partial** — Evidence unavailable for criticalPathMs
- line-3x120 · SVG floor (default): **partial** — Evidence unavailable for criticalPathMs
- line-3x120 · Axylo (match-uplot): **partial** — Evidence unavailable for criticalPathMs
- line-3x120 · Axylo (match-chartjs): **partial** — Evidence unavailable for criticalPathMs
- line-3x120 · Axylo (match-echarts): **partial** — Evidence unavailable for criticalPathMs
- line-3x120 · Axylo (crafted): **partial** — Evidence unavailable for criticalPathMs
- line-1x100k · Axylo (default): **partial** — Evidence unavailable for criticalPathMs
- line-1x100k · SVG floor (default): **partial** — Evidence unavailable for criticalPathMs
- line-1x100k · Axylo (match-uplot): **partial** — Evidence unavailable for criticalPathMs
- line-1x100k · Axylo (match-chartjs): **partial** — Evidence unavailable for criticalPathMs
- line-1x100k · Axylo (match-echarts): **partial** — Evidence unavailable for criticalPathMs
- line-1x100k · Axylo (crafted): **partial** — Evidence unavailable for criticalPathMs
- area-3x120 · Axylo (default): **partial** — Evidence unavailable for criticalPathMs
- area-3x120 · SVG floor (default): **partial** — Evidence unavailable for criticalPathMs
- area-3x120 · Axylo (match-chartjs): **partial** — Evidence unavailable for criticalPathMs
- area-3x120 · Axylo (match-echarts): **partial** — Evidence unavailable for criticalPathMs
- area-3x120 · Axylo (crafted): **partial** — Evidence unavailable for criticalPathMs
- bar-3x24 · Axylo (default): **partial** — Evidence unavailable for criticalPathMs
- bar-3x24 · SVG floor (default): **partial** — Evidence unavailable for criticalPathMs
- bar-3x24 · Axylo (match-chartjs): **partial** — Evidence unavailable for criticalPathMs
- bar-3x24 · Axylo (match-echarts): **partial** — Evidence unavailable for criticalPathMs
- bar-3x24 · Axylo (crafted): **partial** — Evidence unavailable for criticalPathMs
- scatter-1x10k · Axylo (default): **partial** — Evidence unavailable for criticalPathMs
- scatter-1x10k · SVG floor (default): **partial** — Evidence unavailable for criticalPathMs
- scatter-1x10k · Axylo (match-chartjs): **partial** — Evidence unavailable for criticalPathMs
- scatter-1x10k · Axylo (match-echarts): **partial** — Evidence unavailable for criticalPathMs
- scatter-1x10k · Axylo (crafted): **partial** — Evidence unavailable for criticalPathMs
- donut-1x8 · Axylo (default): **partial** — Evidence unavailable for criticalPathMs
- donut-1x8 · SVG floor (default): **partial** — Evidence unavailable for criticalPathMs
- donut-1x8 · Axylo (match-chartjs): **partial** — Evidence unavailable for criticalPathMs
- donut-1x8 · Axylo (match-echarts): **partial** — Evidence unavailable for criticalPathMs
- donut-1x8 · Axylo (crafted): **partial** — Evidence unavailable for criticalPathMs
- pie-1x8 · Axylo (default): **partial** — Evidence unavailable for criticalPathMs
- pie-1x8 · SVG floor (default): **partial** — Evidence unavailable for criticalPathMs
- pie-1x8 · Axylo (match-chartjs): **partial** — Evidence unavailable for criticalPathMs
- pie-1x8 · Axylo (match-echarts): **partial** — Evidence unavailable for criticalPathMs
- pie-1x8 · Axylo (crafted): **partial** — Evidence unavailable for criticalPathMs
- heatmap-24x7 · Axylo (default): **partial** — Evidence unavailable for criticalPathMs
- heatmap-24x7 · SVG floor (default): **error** — Data perturbation screenshot oracle failed for heatmap-24x7
- heatmap-24x7 · Axylo (match-echarts): **partial** — Evidence unavailable for criticalPathMs
- heatmap-24x7 · Axylo (crafted): **partial** — Evidence unavailable for criticalPathMs
- candlestick-200 · Axylo (default): **partial** — Evidence unavailable for criticalPathMs
- candlestick-200 · SVG floor (default): **partial** — Evidence unavailable for criticalPathMs
- candlestick-200 · Axylo (match-echarts): **partial** — Evidence unavailable for criticalPathMs
- candlestick-200 · Axylo (crafted): **partial** — Evidence unavailable for criticalPathMs
- treemap-40 · Axylo (default): **partial** — Evidence unavailable for criticalPathMs
- treemap-40 · SVG floor (default): **partial** — Evidence unavailable for criticalPathMs
- treemap-40 · Axylo (match-echarts): **partial** — Evidence unavailable for criticalPathMs
- treemap-40 · Axylo (crafted): **partial** — Evidence unavailable for criticalPathMs
- sankey-20 · Axylo (default): **partial** — Evidence unavailable for criticalPathMs
- sankey-20 · SVG floor (default): **partial** — Evidence unavailable for criticalPathMs
- sankey-20 · Axylo (match-echarts): **partial** — Evidence unavailable for criticalPathMs
- sankey-20 · Axylo (crafted): **partial** — Evidence unavailable for criticalPathMs
- graph-40 · Axylo (default): **partial** — Evidence unavailable for criticalPathMs
- graph-40 · SVG floor (default): **partial** — Evidence unavailable for criticalPathMs
- graph-40 · Axylo (match-echarts): **partial** — Evidence unavailable for criticalPathMs
- graph-40 · Axylo (crafted): **partial** — Evidence unavailable for criticalPathMs
- parallel-1000 · Axylo (default): **partial** — Evidence unavailable for criticalPathMs
- parallel-1000 · SVG floor (default): **partial** — Evidence unavailable for criticalPathMs
- parallel-1000 · Axylo (match-echarts): **partial** — Evidence unavailable for criticalPathMs
- parallel-1000 · Axylo (crafted): **partial** — Evidence unavailable for criticalPathMs
