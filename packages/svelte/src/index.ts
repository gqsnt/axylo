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
export type { AxyloFrameworkProps as AxyloSvelteProps } from "@axylo/framework-core";

export interface AxyloSvelteActionResult<Parameter = undefined> {
  update?: (parameter: Parameter) => void;
  destroy?: () => void;
}
