export { axylo, type AxyloActionParams } from "./action.js";
export {
  axyloArea,
  axyloBar,
  axyloDonut,
  axyloGauge,
  axyloHistogram,
  axyloLine,
  axyloPie,
  axyloRadar,
  axyloScatter,
  axyloWaterfall,
  createSvelteChartAction,
} from "./charts.js";
export { createAxyloState, type AxyloControllerConfig, type AxyloState } from "./controller.js";
export type { AxyloSvelteConfig } from "./tooltip.js";
export type {
  AxyloChartHandle,
  AxyloFeatures,
  AxyloFrameworkProps as AxyloSvelteProps,
  ChartEvents,
  HoverReading,
  KeyboardReading,
} from "@axylo/framework-core";

export interface AxyloSvelteActionResult<Parameter = undefined> {
  update?: (parameter: Parameter) => void;
  destroy?: () => void;
}
