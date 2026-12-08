import { areaDriver } from "axylo/charts/area";
import { barDriver } from "axylo/charts/bar";
import { donutDriver } from "axylo/charts/donut";
import { histogramDriver } from "axylo/charts/histogram";
import { lineDriver } from "axylo/charts/line";
import { pieDriver } from "axylo/charts/pie";
import { scatterDriver } from "axylo/charts/scatter";
import { waterfallDriver } from "axylo/charts/waterfall";
import type { ChartDriver } from "axylo/shell";
import { AxyloChart } from "./component.js";

export type SolidChartProps<Options, Point, Delta = never> = Omit<
  Parameters<typeof AxyloChart<Options, unknown, Point, Delta>>[0],
  "driver"
>;

export function createSolidChart<Options, State, Point, Delta = never>(
  driver: ChartDriver<Options, State, Point, Delta>,
) {
  return (props: SolidChartProps<Options, Point, Delta>) => AxyloChart({ ...props, driver });
}

export const AxyloLine = /* @__PURE__ */ createSolidChart(lineDriver);
export const AxyloBar = /* @__PURE__ */ createSolidChart(barDriver);
export const AxyloScatter = /* @__PURE__ */ createSolidChart(scatterDriver);
export const AxyloDonut = /* @__PURE__ */ createSolidChart(donutDriver);
export const AxyloArea = /* @__PURE__ */ createSolidChart(areaDriver);
export const AxyloHistogram = /* @__PURE__ */ createSolidChart(histogramDriver);
export const AxyloPie = /* @__PURE__ */ createSolidChart(pieDriver);
export const AxyloWaterfall = /* @__PURE__ */ createSolidChart(waterfallDriver);
