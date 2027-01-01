import type {
  CapabilitiesOf,
  ChartDriver,
  ChartListener,
  MountOptions,
  ShellChart,
  ShellEvent,
} from "axylo/shell";

export {
  createAxyloController,
  type AxyloController,
  type AxyloControllerConfig,
  type AxyloFeatures,
} from "./controller.js";
export type { ChartEvents, HoverReading, KeyboardReading, TooltipRenderer } from "axylo/shell";

/** A framework renderer's target and current reading. */
export interface OpenTooltip<Point> {
  readonly element: HTMLElement;
  readonly hover: import("axylo/shell").HoverReading<Point>;
}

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
