import {
  type TooltipRenderer,
  type AxyloControllerConfig,
  type AxyloFeatures,
  type HoverReading,
} from "@axylo/framework-core";
import { getAllContexts, mount, unmount, type Component, type Snippet } from "svelte";

/** A chart's configuration in Svelte: the shared one, plus a snippet for the tooltip. */
export interface AxyloSvelteConfig<
  Options,
  State,
  Point,
  Delta = never,
  Features extends AxyloFeatures<Options, Point, Delta> = AxyloFeatures<Options, Point, Delta>,
> extends AxyloControllerConfig<Options, State, Point, Delta, Features> {
  /**
   * Draws the tooltip's contents from the hovered datum. Axylo still opens, positions and closes the tooltip. Needs
   * `tooltip()` or `interactive()` in `features`. For plain DOM code, use `renderTooltip` instead.
   */
  readonly tooltip?: Snippet<[hover: HoverReading<Point>]>;
}

type AnyConfig = AxyloSvelteConfig<any, any, any, any, any>;

// The compiled form of a component whose only content is {@render tooltip(hover)}.
const Contents = ((anchor: unknown, props: { tooltip: (...args: unknown[]) => void; hover: unknown }) => {
  props.tooltip(anchor, () => props.hover);
}) as unknown as Component<{ tooltip: unknown; hover: unknown }>;

/** Returns a function that turns the `tooltip` snippet of each next config into its `renderTooltip`. */
export function snippetTooltips(): <Config extends AnyConfig>(config: Config) => Config {
  let snippet: AnyConfig["tooltip"];
  let shown: ReturnType<typeof mount> | undefined;
  let context: Map<any, any> | undefined;
  try {
    // Components in the snippet read the context of the component that has the chart.
    context = getAllContexts();
  } catch {
    // Created outside a component.
  }
  const draw: TooltipRenderer<any> = (element, hover) => {
    if (shown) void unmount(shown);
    shown = undefined;
    if (hover && snippet)
      shown = mount(Contents, { target: element, props: { tooltip: snippet, hover }, context });
  };
  return (config) => {
    snippet = config.tooltip;
    return snippet ? { ...config, renderTooltip: draw } : config;
  };
}
