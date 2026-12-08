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
import { createElement, forwardRef } from "react";
import { AxyloChart, type AxyloChartProps, type AxyloChartRef } from "./component.js";

export type ReactChartProps<Options, Point, Delta = never> = Omit<
  AxyloChartProps<Options, unknown, Point, Delta>,
  "driver"
>;

export function createReactChart<Options, State, Point, Delta = never>(
  driver: ChartDriver<Options, State, Point, Delta>,
) {
  return forwardRef<AxyloChartRef<Options, Point>, ReactChartProps<Options, Point, Delta>>(
    (props, ref) => createElement(AxyloChart<Options, State, Point, Delta>, { ...props, driver, ref }),
  );
}

export const AxyloLine = /* @__PURE__ */ createReactChart(lineDriver);
export const AxyloBar = /* @__PURE__ */ createReactChart(barDriver);
export const AxyloScatter = /* @__PURE__ */ createReactChart(scatterDriver);
export const AxyloDonut = /* @__PURE__ */ createReactChart(donutDriver);
export const AxyloArea = /* @__PURE__ */ createReactChart(areaDriver);
export const AxyloHistogram = /* @__PURE__ */ createReactChart(histogramDriver);
export const AxyloPie = /* @__PURE__ */ createReactChart(pieDriver);
export const AxyloWaterfall = /* @__PURE__ */ createReactChart(waterfallDriver);
export const AxyloGauge = /* @__PURE__ */ createReactChart(gaugeDriver);
export const AxyloRadar = /* @__PURE__ */ createReactChart(radarDriver);
