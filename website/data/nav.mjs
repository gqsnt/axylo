// The documentation's pages in reading order. `page` is a file of website/pages. A chart page also names the
// example that stands for it in the gallery, what the chart is for, and the filters of the gallery that show it.
export const nav = [
  { section: 'Start', pages: [
    { page: 'index', label: 'Introduction' },
    { page: 'getting-started', label: 'Getting started' },
    { page: 'data', label: 'Your data' },
    { page: 'updating', label: 'Updating, streaming, zoom' },
    { page: 'theming', label: 'Theming' },
    { page: 'accessibility', label: 'Accessibility' },
  ] },
  { section: 'Frameworks', pages: [
    { page: 'frameworks', label: 'Overview' },
    { page: 'react', label: 'React' },
    { page: 'vue', label: 'Vue' },
    { page: 'svelte', label: 'Svelte' },
    { page: 'solid', label: 'Solid' },
    { page: 'preact', label: 'Preact' },
    { page: 'ssr-web-components', label: 'SSR and Web Components' },
  ] },
  { section: 'Trends', charts: true, pages: [
    { page: 'line', label: 'Line', example: 'line-editorial', use: 'Change across an ordered axis', kinds: 'cartesian' },
    { page: 'area', label: 'Area', example: 'area-stacked', use: 'How the parts of a total change', kinds: 'cartesian' },
    { page: 'candlestick', label: 'Candlestick', example: 'candlestick-basic', use: 'Open, high, low and close', kinds: 'financial' },
    { page: 'horizon', label: 'Horizon', example: 'horizon-basic', use: 'Many series in little height', kinds: 'cartesian' },
    { page: 'slope', label: 'Slope', example: 'slope-basic', use: 'Before and after, by category', kinds: 'cartesian' },
    { page: 'compact', label: 'Compact', example: 'compact-basic', use: 'Sparklines for tables and cards', kinds: 'kpi' },
  ] },
  { section: 'Comparison', charts: true, pages: [
    { page: 'bar', label: 'Bar', example: 'bar-stacked', use: 'Amounts by category', kinds: 'cartesian' },
    { page: 'lollipop', label: 'Lollipop', example: 'lollipop-basic', use: 'Amounts, with less ink', kinds: 'cartesian' },
    { page: 'dumbbell', label: 'Dumbbell', example: 'dumbbell-basic', use: 'The gap between two values', kinds: 'cartesian' },
    { page: 'waterfall', label: 'Waterfall', example: 'waterfall-basic', use: 'What moved a total', kinds: 'financial cartesian' },
    { page: 'bullet', label: 'Bullet', example: 'bullet-basic', use: 'A measure against its target', kinds: 'kpi' },
    { page: 'gauge', label: 'Gauge', example: 'gauge-basic', use: 'One value in its range', kinds: 'kpi' },
    { page: 'radar', label: 'Radar', example: 'radar-basic', use: 'Profiles over several measures', kinds: 'radial' },
    { page: 'polar-bar', label: 'Polar bar', example: 'polar-bar-basic', use: 'Amounts around a cycle', kinds: 'radial' },
  ] },
  { section: 'Distribution and relation', charts: true, pages: [
    { page: 'histogram', label: 'Histogram', example: 'histogram-basic', use: 'How observations spread', kinds: 'distribution' },
    { page: 'boxplot', label: 'Box plot', example: 'boxplot-basic', use: 'Quartiles and outliers', kinds: 'distribution' },
    { page: 'violin', label: 'Violin', example: 'violin-basic', use: 'The shape of a distribution', kinds: 'distribution' },
    { page: 'ridgeline', label: 'Ridgeline', example: 'ridgeline-basic', use: 'Many distributions at once', kinds: 'distribution' },
    { page: 'scatter', label: 'Scatter', example: 'scatter-basic', use: 'Two measures against each other', kinds: 'cartesian distribution' },
    { page: 'bubble', label: 'Bubble', example: 'bubble-basic', use: 'Three measures at once', kinds: 'cartesian' },
    { page: 'heatmap', label: 'Heatmap', example: 'heatmap-basic', use: 'A value for each pair', kinds: 'distribution' },
    { page: 'calendar', label: 'Calendar', example: 'calendar-basic', use: 'A value for each day', kinds: 'distribution' },
    { page: 'parallel', label: 'Parallel coordinates', example: 'parallel-basic', use: 'Rows with many measures', kinds: 'distribution' },
    { page: 'cartesian', label: 'Mixed layers', example: 'cartesian-mixed', use: 'Bars, lines and bands together', kinds: 'cartesian' },
  ] },
  { section: 'Parts and flows', charts: true, pages: [
    { page: 'pie', label: 'Pie', example: 'pie-basic', use: 'A few parts of a whole', kinds: 'radial' },
    { page: 'donut', label: 'Donut', example: 'donut-basic', use: 'Parts, with the total inside', kinds: 'radial kpi' },
    { page: 'funnel', label: 'Funnel', example: 'funnel-basic', use: 'What remains at each stage', kinds: 'flow kpi' },
    { page: 'treemap', label: 'Treemap', example: 'treemap-basic', use: 'A hierarchy by size', kinds: 'hierarchy' },
    { page: 'sunburst', label: 'Sunburst', example: 'sunburst-basic', use: 'A hierarchy by level', kinds: 'hierarchy radial' },
    { page: 'tree', label: 'Tree', example: 'tree-basic', use: 'A hierarchy by structure', kinds: 'hierarchy' },
    { page: 'sankey', label: 'Sankey', example: 'sankey-basic', use: 'Quantities between stages', kinds: 'flow' },
    { page: 'chord', label: 'Chord', example: 'chord-basic', use: 'Quantities between groups', kinds: 'flow radial' },
    { page: 'graph', label: 'Network graph', example: 'graph-basic', use: 'Connections between nodes', kinds: 'flow' },
  ] },
  { section: 'Migration', pages: [
    { page: 'migrate-chartjs', label: 'From Chart.js' },
    { page: 'migrate-recharts', label: 'From Recharts' },
  ] },
  { section: 'Reference', pages: [
    { page: 'options', label: 'API reference' },
    { page: 'api-features', label: 'Features' },
    { page: 'api-stats', label: 'Statistics' },
    { page: 'api-sync', label: 'Linked charts' },
    { page: 'api-export', label: 'Export' },
    { page: 'diagnostics', label: 'Diagnostics' },
    { page: 'stability', label: 'Stability and size' },
  ] },
];

export const pages = nav.flatMap(group => group.pages);

/** The filters of the gallery, by the name the `kinds` of a page use. */
export const kinds = {
  cartesian: 'Cartesian', distribution: 'Distribution', radial: 'Pie and radial', hierarchy: 'Hierarchy', flow: 'Flow and network', kpi: 'KPI', financial: 'Financial',
};
