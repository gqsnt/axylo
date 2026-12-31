// Compile-time checks: each adapter types its events from the chart and its handle from the feature list.
import { AxyloChart as PreactChart, AxyloLine as PreactLine } from "@axylo/preact";
import { AxyloChart as ReactChart, AxyloLine as ReactLine, useAxyloChart, type AxyloChartRef } from "@axylo/react";
import { AxyloLine as SolidLine } from "@axylo/solid";
import { axyloLine, createAxyloState } from "@axylo/svelte";
import { useAxyloChart as useVueChart, type AxyloChartListeners, type AxyloChartSlots } from "@axylo/vue";
import { defineFeatures } from "axylo";
import { lineDriver, type LineOptions, type LinePoint } from "axylo/charts/line";
import { interactive } from "axylo/features/interactive";
import { zoom } from "axylo/features/zoom";
import type { ChartEvents, HoverReading } from "axylo/shell";
import { createElement, createRef, type ComponentProps } from "react";
import { expectTypeOf, test } from "vitest";

const options: LineOptions = { data: { x: [1, 2], series: [{ name: "A", values: [4, 7] }] } };
const features = defineFeatures([...interactive(), zoom()]);
type Select = ChartEvents<LinePoint>["select"];

// Only type-checked: the components never render here.
const checks = {
  react() {
    ReactLine({
      options, features,
      onReady: (chart) => { expectTypeOf(chart.zoom).not.toBeAny(); chart.zoom.reset(); },
      onSelect: (detail) => { expectTypeOf(detail).toEqualTypeOf<Select>(); },
      renderTooltip: (hover) => { expectTypeOf(hover).toEqualTypeOf<HoverReading<LinePoint>>(); return hover.point.x; },
      ref: (chart) => { chart?.chart?.zoom.reset(); },
      "data-testid": "line",
    });
    ReactChart({ driver: lineDriver, options, features, onReady: (chart) => { chart.zoom.reset(); } });
    // A ref declared without the feature types, as in 1.0, still fits.
    const plain = createRef<AxyloChartRef<LineOptions, LinePoint>>();
    ReactLine({ options, features, ref: plain });
    ReactLine({ options: null });
    createElement(ReactLine, { options, features });
    expectTypeOf<ComponentProps<typeof ReactLine>["options"]>().toEqualTypeOf<LineOptions | null | undefined>();
    // @ts-expect-error: without zoom() the handle has no zoom.
    ReactLine({ options, onReady: (chart) => { chart.zoom.reset(); } });
    // @ts-expect-error: not a line chart's options.
    ReactLine({ options: { categories: [] } });
    useAxyloChart({ current: null }, { driver: lineDriver, options, features }).getChart()?.zoom.reset();
  },
  preact() {
    PreactLine({ options, features, onReady: (chart) => { chart.zoom.reset(); }, onHover: (hover) => { hover?.point.x.toFixed(); } });
    PreactChart({ driver: lineDriver, options, features, onReady: (chart) => { chart.zoom.reset(); }, "aria-hidden": true });
  },
  solid() {
    SolidLine({
      options, features, class: "plot", style: { height: "200px" },
      onReady: (chart) => { chart.zoom.reset(); },
      renderTooltip: (hover) => hover().rows.length,
    });
  },
  vue() {
    useVueChart({ value: null }, () => ({ driver: lineDriver, options, features })).getChart()?.zoom.reset();
    expectTypeOf<NonNullable<AxyloChartListeners<LineOptions, LinePoint>["onSelect"]>>().parameter(0).toEqualTypeOf<Select>();
    expectTypeOf<Parameters<NonNullable<AxyloChartSlots<LinePoint>["tooltip"]>>[0]["hover"]>().toEqualTypeOf<HoverReading<LinePoint>>();
  },
  svelte(node: HTMLElement) {
    createAxyloState({ driver: lineDriver, options, features }).chart?.zoom.reset();
    axyloLine(node, { options, features, events: { select: (detail) => { expectTypeOf(detail).toEqualTypeOf<Select>(); } } });
  },
};

test("adapters keep the types of points and features", () => {
  expectTypeOf(checks.react).toBeFunction();
});
