// The documented API, type-checked: what should compile does, and every `@ts-expect-error` line must fail.
import {
  defineFeatures, line, treemap, tree, sunburst, zoom, tooltip, stream,
  type ChartEvents, type HierarchyData, type HierarchyNode, type HierarchyRow, type HoverReading, type LineOptions,
  type LinePoint, type ShellChart, type TooltipRenderer,
} from '../../src/index';
import { syncCharts } from '../../src/sync';
import { toCsv } from '../../src/export';
import { line as leanLine } from '../../src/charts/line';
import { interactive, legend, caption, sync } from '../../src/features/external-css';

// --- the first chart: columns in, a chart out
declare const host: HTMLElement;
const options: LineOptions = { label: 'Monthly visitors', data: { x: [1, 2, 3, 4], series: [{ name: 'Visitors', values: [4210, 4685, 5302, 5127] }] } };
const chart = line(host, options);
chart.update({ ...options, label: 'Visitors' });
const off = chart.on('focus', reading => reading);
off();

// --- features are opt-in and typed on the handle
const zoomed = line(host, options, { features: [zoom(), tooltip()] });
zoomed.zoom.setDomain([1, 3]);
const stored: ShellChart<LineOptions, LinePoint> = chart;
syncCharts([stored, zoomed]).destroy();
toCsv(stored);
chart.destroy();

// --- a feature list declared apart from the chart keeps its capabilities
const declared = defineFeatures([zoom(), stream({ keep: 100 }), tooltip()]);
const separate = line(host, options, { features: declared });
separate.zoom.reset();
separate.stream.append(5, 5240);

// --- events and custom tooltips carry the chart's own point
const draw: TooltipRenderer<LinePoint> = (element, hover) => { element.textContent = hover ? `${hover.header} ${hover.point.y}` : ''; };
line(host, options, { features: [tooltip<LinePoint>({ render: draw })] });
chart.on('hover', (hover: HoverReading<LinePoint> | null) => hover?.rows[0]?.value);
chart.on('view', (domain: ChartEvents['view']) => domain?.[0]);

// --- hierarchies: one root, several top-level nodes, or flat rows. Other fields and nulls from JSON are fine
interface Team { id: number; parent: number | null; label: string | null; value: number | null; owner: string }
declare const teams: Team[];
declare const parsed: HierarchyData;
const root: HierarchyNode = { label: 'All', children: [{ id: 1, label: 'A', value: 3 }, { label: 'B', children: null }] };
const rows: readonly HierarchyRow[] = [{ id: 'a' }, { id: 'b', parent: 'a', value: 2 }];
treemap(host, { data: root });
treemap(host, { data: [root, { label: 'C', value: 1 }] });
tree(host, { data: rows, layout: 'icicle' });
sunburst(host, { data: teams });
sunburst(host, { data: [{ id: 1, parent: null, owner: 'x' }, { id: 2, parent: 1, value: 4, owner: 'y' }] });
sunburst(host, { data: { label: 'All', team: 'x', children: [{ label: 'A', value: 1, children: [], team: 'y' }] } });
treemap(host, { data: parsed });

// --- external CSS for a chart with hover and a legend
// Link the stylesheet from 'axylo/style.css' (also published as 'axylo/axylo.css') in the host document.
// For an isolated ShadowRoot, link or adopt the same stylesheet in that root.
// Use 'axylo/charts/line' for the chart and 'axylo/features/external-css' for the features below.
declare const linkedHost: HTMLElement;
const styled = leanLine(host, options, {
  features: [...interactive(), legend(), caption('Monthly totals')],
});
const linked = leanLine(linkedHost, options);
const group = sync([styled, linked]);
styled.legend.setVisible(0, false);
group.destroy();
styled.destroy();
linked.destroy();

// --- performance: live data appends, it does not update
// stream({ keep }) holds the newest `keep` points in a sliding window. append() hands the chart only the
// new points; chart.update() re-reads every column, so calling it on each tick repeats work that is already done.
const live = line(host, options, { features: [stream({ keep: 600 })] });
// The window starts empty: seed it with the mounted points first, or the first append replaces them.
live.stream.appendBatch([1, 2, 3, 4], [[4210, 4685, 5302, 5127]]);
live.stream.append(5, 5240); // one x, then one y per series
live.stream.appendBatch([6, 7], [[5311, 5298]]); // several ticks that arrived together
live.destroy();

// --- performance: keep page CSS from widening dense lines
// A line with far more points than pixels is drawn one pixel wide, which browsers rasterise on a much faster
// path than a wide stroke. A page rule such as `.axylo-line { stroke-width: 2 }` wins over that and makes every
// repaint of a dense line slower, most of all on high-density screens. Style sparse lines only:
//   .axylo-line:not([data-axylo-dense]) { stroke-width: 2 }

// ===== mistakes that must not compile =====
// @ts-expect-error a selector is not an element
line('#chart', options);
// @ts-expect-error zoom is not on a chart mounted without the feature
chart.zoom.reset();
// @ts-expect-error a value read from a form is text, which no hierarchy draws
treemap(host, { data: { label: 'All', children: [{ label: 'A', value: '3' }] } });
// @ts-expect-error the branches of a node are a list
treemap(host, { data: { label: 'All', children: { label: 'A', value: 3 } } });
// @ts-expect-error a hierarchy needs data
sunburst(host, { data: undefined });
// @ts-expect-error two features cannot share an id
defineFeatures([zoom(), zoom()]);
