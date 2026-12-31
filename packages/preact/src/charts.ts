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
import type { AxyloFeatures } from "@axylo/framework-core";
import type { ChartDriver } from "axylo/shell";
import type { VNode } from "preact";
import { AxyloChart, type AxyloChartProps } from "./component.js";

/** Props of a component whose chart type is fixed, such as `AxyloLine`. */
export type PreactChartProps<
  Options,
  Point,
  Delta = never,
  Features extends AxyloFeatures<Options, Point, Delta> = AxyloFeatures<Options, Point, Delta>,
> = Omit<AxyloChartProps<Options, unknown, Point, Delta, Features>, "driver">;

/** Makes a component for one chart driver, including your own. Call it once, outside any component. */
export function createPreactChart<Options, State, Point, Delta = never>(
  driver: ChartDriver<Options, State, Point, Delta>,
) {
  return function BoundChart<
    const Features extends AxyloFeatures<Options, Point, Delta> = AxyloFeatures<Options, Point, Delta>,
  >(props: PreactChartProps<Options, Point, Delta, Features>): VNode<any> {
    return AxyloChart({ ...props, driver } as unknown as AxyloChartProps<Options, State, Point, Delta, Features>);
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
