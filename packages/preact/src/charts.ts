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
import { AxyloChart, type AxyloChartProps } from "./component.js";

export function createPreactChart<Options, State, Point, Delta = never>(
  driver: ChartDriver<Options, State, Point, Delta>,
) {
  return function BoundChart(props: Omit<AxyloChartProps<Options, unknown, Point, Delta>, "driver">) {
    return AxyloChart({ ...props, driver });
  };
}

export const AxyloLine = /* @__PURE__ */ createPreactChart(lineDriver);
export const AxyloBar = /* @__PURE__ */ createPreactChart(barDriver);
export const AxyloScatter = /* @__PURE__ */ createPreactChart(scatterDriver);
export const AxyloDonut = /* @__PURE__ */ createPreactChart(donutDriver);
export const AxyloArea = /* @__PURE__ */ createPreactChart(areaDriver);
export const AxyloHistogram = /* @__PURE__ */ createPreactChart(histogramDriver);
export const AxyloPie = /* @__PURE__ */ createPreactChart(pieDriver);
export const AxyloWaterfall = /* @__PURE__ */ createPreactChart(waterfallDriver);
export const AxyloGauge = /* @__PURE__ */ createPreactChart(gaugeDriver);
export const AxyloRadar = /* @__PURE__ */ createPreactChart(radarDriver);
