import type {
  CapabilitiesOf,
  ChartDriver,
  ChartListener,
  MountOptions,
  ShellChart,
  ShellEvent,
} from "axylo/shell";
import type { AxyloControllerConfig, AxyloFeatures } from "./controller.js";

export {
  createAxyloController,
  type AxyloController,
  type AxyloControllerConfig,
  type AxyloFeatures,
} from "./controller.js";
export type { ChartEvents, HoverReading, KeyboardReading, TooltipRenderer } from "axylo/shell";
export { bindFrameworkEvents, SHELL_EVENTS } from "./events.js";
export { bindDriverConfig, type DriverBoundProps } from "./presets.js";
export { observeContainerSize, type ContainerSize } from "./resize.js";
export { hasSsrFrame, mountOrHydrate } from "./ssr.js";
export { tooltipSlot, type OpenTooltip } from "./tooltip.js";

export interface AxyloFrameworkProps<
  Options,
  State,
  Point,
  Delta = never,
  Features extends readonly unknown[] | undefined = undefined,
> extends MountOptions<Options, Features> {
  readonly driver: ChartDriver<Options, State, Point, Delta>;
}

/** Listeners by chart event. Name the chart's point type (`LinePoint`) to read it from the details. */
export type AxyloFrameworkEvents<Point = unknown> = {
  [Event in ShellEvent]?: ChartListener<Event, Point>;
};

/** A mounted chart. `Features` is the type of its feature list and adds what they provide, such as `chart.zoom`. */
export type AxyloChartHandle<Options, Point, Features = readonly []> = ShellChart<
  Options,
  Point,
  CapabilitiesOf<Features>
>;

/** Adds the driver to the rest of a config. */
export function createDriverConfig<
  Options,
  State,
  Point,
  Delta = never,
  const Features extends AxyloFeatures<NoInfer<Options>, NoInfer<Point>, NoInfer<Delta>> =
    AxyloFeatures<Options, Point, Delta>,
>(
  driver: ChartDriver<Options, State, Point, Delta>,
  rest: Omit<
    AxyloControllerConfig<NoInfer<Options>, NoInfer<State>, NoInfer<Point>, NoInfer<Delta>, Features>,
    "driver"
  >,
): AxyloControllerConfig<Options, State, Point, Delta, Features> {
  return { ...rest, driver };
}
