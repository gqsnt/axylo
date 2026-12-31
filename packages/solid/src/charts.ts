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
import { AxyloChart, type AxyloChartProps } from "./component.js";

/** Props of a component whose chart type is fixed, such as `AxyloLine`. */
export type SolidChartProps<
  Options,
  Point,
  Delta = never,
  Features extends AxyloFeatures<Options, Point, Delta> = AxyloFeatures<Options, Point, Delta>,
> = Omit<AxyloChartProps<Options, unknown, Point, Delta, Features>, "driver">;

/** Makes a component for one chart driver, including your own. */
export function createSolidChart<Options, State, Point, Delta = never>(
  driver: ChartDriver<Options, State, Point, Delta>,
) {
  return <const Features extends AxyloFeatures<Options, Point, Delta> = AxyloFeatures<Options, Point, Delta>>(
    props: SolidChartProps<Options, Point, Delta, Features>,
  ): HTMLDivElement => {
    const config = { driver } as unknown as AxyloChartProps<Options, State, Point, Delta, Features>;

    // Let the component's effect read the current prop values.
    for (const key of Reflect.ownKeys(props)) {
      if (key === "driver" || !Object.prototype.propertyIsEnumerable.call(props, key)) continue;
      Object.defineProperty(config, key, {
        enumerable: true,
        get: () => Reflect.get(props, key),
      });
    }

    return AxyloChart(config);
  };
}

export const AxyloLine = /* @__PURE__ */ createSolidChart(lineDriver);
export const AxyloBar = /* @__PURE__ */ createSolidChart(barDriver);
export const AxyloScatter = /* @__PURE__ */ createSolidChart(scatterDriver);
export const AxyloDonut = /* @__PURE__ */ createSolidChart(donutDriver);
export const AxyloArea = /* @__PURE__ */ createSolidChart(areaDriver);
export const AxyloHistogram = /* @__PURE__ */ createSolidChart(histogramDriver);
export const AxyloPie = /* @__PURE__ */ createSolidChart(pieDriver);
export const AxyloWaterfall = /* @__PURE__ */ createSolidChart(waterfallDriver);
export const AxyloGauge = /* @__PURE__ */ createSolidChart(gaugeDriver);
export const AxyloRadar = /* @__PURE__ */ createSolidChart(radarDriver);
