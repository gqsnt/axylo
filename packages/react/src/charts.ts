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
import { createElement, forwardRef, type ReactElement, type RefAttributes } from "react";
import { AxyloChart, type AxyloChartProps, type AxyloChartRef } from "./component.js";

/** Props of a component whose chart type is fixed, such as `AxyloLine`. */
export type ReactChartProps<
  Options,
  Point,
  Delta = never,
  Features extends AxyloFeatures<Options, Point, Delta> = AxyloFeatures<Options, Point, Delta>,
> = Omit<AxyloChartProps<Options, unknown, Point, Delta, Features>, "driver">;

/** A component whose chart type is fixed. */
export interface ReactChart<Options, Point, Delta = never> {
  /** With the feature list's own type, `ref` and `onReady` also give what the features add, such as `chart.zoom`. */
  <const Features extends AxyloFeatures<Options, Point, Delta>>(
    props: ReactChartProps<Options, Point, Delta, Features> & {
      readonly features: Features;
    } & RefAttributes<AxyloChartRef<Options, Point, Features>>,
  ): ReactElement;
  (
    props: ReactChartProps<Options, Point, Delta> & RefAttributes<AxyloChartRef<Options, Point>>,
  ): ReactElement;
  readonly $$typeof: symbol;
  displayName?: string;
}

/** Makes a component for one chart driver, including your own. Call it once, outside any component. */
export function createReactChart<Options, State, Point, Delta = never>(
  driver: ChartDriver<Options, State, Point, Delta>,
): ReactChart<Options, Point, Delta> {
  return forwardRef((props: object, ref) =>
    createElement(AxyloChart as unknown as (props: object) => ReactElement, { ...props, driver, ref } as object),
  ) as unknown as ReactChart<Options, Point, Delta>;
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
