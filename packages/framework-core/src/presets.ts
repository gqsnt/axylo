import type { ChartDriver, MountOptions } from "axylo/shell";
import type { AxyloControllerConfig, AxyloFeatures } from "./controller.js";

/** The config of a component whose driver is already bound. */
export type DriverBoundProps<Options, Features extends readonly unknown[] | undefined> =
  Omit<AxyloControllerConfig<Options, unknown, unknown>, "driver" | "features"> &
  Pick<MountOptions<Options, Features>, "features">;

/** Adds the driver to a component's props. */
export function bindDriverConfig<
  Options,
  State,
  Point,
  Delta = never,
  const Features extends AxyloFeatures<NoInfer<Options>, NoInfer<Point>, NoInfer<Delta>> =
    AxyloFeatures<Options, Point, Delta>,
>(
  driver: ChartDriver<Options, State, Point, Delta>,
  props: Omit<
    AxyloControllerConfig<NoInfer<Options>, NoInfer<State>, NoInfer<Point>, NoInfer<Delta>, Features>,
    "driver"
  >,
): AxyloControllerConfig<Options, State, Point, Delta, Features> {
  return { ...props, driver };
}
