import { areaDriver } from "axylo/charts/area";
import { barDriver } from "axylo/charts/bar";
import { donutDriver } from "axylo/charts/donut";
import { gaugeDriver } from "axylo/charts/gauge";
import { histogramDriver } from "axylo/charts/histogram";
import { lineDriver } from "axylo/charts/line";
import { pieDriver } from "axylo/charts/pie";
import { radarDriver } from "axylo/charts/radar";
import { scatterDriver } from "axylo/charts/scatter";
import { waterfallDriver } from "axylo/charts/waterfall";
import type { ChartDriver } from "axylo/shell";
import { defineComponent } from "vue";
import { chartEmits, chartProps, setupChart } from "./component.js";
import type { AxyloVueChart } from "./types.js";

/** Create a Vue chart component whose driver is fixed at creation time. */
export function createVueChart<Options, State, Point, Delta = never>(
  driver: ChartDriver<Options, State, Point, Delta>,
): AxyloVueChart<Options, Point, Delta> {
  return defineComponent({
    name: `Axylo${driver.kind.charAt(0).toUpperCase()}${driver.kind.slice(1)}`,
    props: chartProps,
    emits: [...chartEmits],
    setup: (props, context) =>
      setupChart({
        driver,
        get options() { return props.options; },
        get features() { return props.features; },
        get theme() { return props.theme; },
        get focusable() { return props.focusable; },
        get size() { return props.size; },
        get hydrate() { return props.hydrate; },
      }, context),
  }) as unknown as AxyloVueChart<Options, Point, Delta>;
}

export const AxyloLine = /* @__PURE__ */ createVueChart(lineDriver);
export const AxyloBar = /* @__PURE__ */ createVueChart(barDriver);
export const AxyloScatter = /* @__PURE__ */ createVueChart(scatterDriver);
export const AxyloDonut = /* @__PURE__ */ createVueChart(donutDriver);
export const AxyloArea = /* @__PURE__ */ createVueChart(areaDriver);
export const AxyloHistogram = /* @__PURE__ */ createVueChart(histogramDriver);
export const AxyloPie = /* @__PURE__ */ createVueChart(pieDriver);
export const AxyloWaterfall = /* @__PURE__ */ createVueChart(waterfallDriver);
export const AxyloGauge = /* @__PURE__ */ createVueChart(gaugeDriver);
export const AxyloRadar = /* @__PURE__ */ createVueChart(radarDriver);
