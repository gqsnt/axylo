import type { AxyloFeatures } from "@axylo/framework-core";
import type { useAxyloChart } from "./composable.js";

export type { AxyloFrameworkProps as AxyloVueProps } from "@axylo/framework-core";
export type {
  AxyloChartHandle,
  AxyloControllerConfig,
  AxyloFeatures,
  ChartEvents,
  HoverReading,
  KeyboardReading,
} from "@axylo/framework-core";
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
  AxyloChartSlots,
  AxyloVueChart,
  AxyloVueChartProps,
  AxyloVueComponent,
} from "./types.js";

export type UseAxyloChartReturn<
  Options,
  State,
  Point,
  Delta = never,
  Features extends AxyloFeatures<Options, Point, Delta> = AxyloFeatures<Options, Point, Delta>,
> = ReturnType<typeof useAxyloChart<Options, State, Point, Delta, Features>>;
