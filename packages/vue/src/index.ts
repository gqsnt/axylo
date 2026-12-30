import type { useAxyloChart } from "./composable.js";

export type { AxyloFrameworkProps as AxyloVueProps } from "@axylo/framework-core";
export type { AxyloChartHandle, AxyloControllerConfig } from "@axylo/framework-core";
export { AxyloChart } from "./component.js";
export { useAxyloChart } from "./composable.js";
export {
  AxyloArea,
  AxyloBar,
  AxyloDonut,
  AxyloGauge,
  AxyloHistogram,
  AxyloLine,
  AxyloPie,
  AxyloRadar,
  AxyloScatter,
  AxyloWaterfall,
  createVueChart,
} from "./charts.js";

export type {
  AxyloChartExposed,
  AxyloChartInstance,
  AxyloChartListeners,
  AxyloChartProps,
  AxyloVueChart,
  AxyloVueChartProps,
  AxyloVueComponent,
} from "./types.js";

export type UseAxyloChartReturn<Options, State, Point, Delta = never> = ReturnType<
  typeof useAxyloChart<Options, State, Point, Delta>
>;
