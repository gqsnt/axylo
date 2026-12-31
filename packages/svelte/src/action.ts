import { createAxyloController, type AxyloFeatures } from "@axylo/framework-core";
import { snippetTooltips, type AxyloSvelteConfig } from "./tooltip.js";

/** What `use:axylo` takes. */
export type AxyloActionParams<
  Options,
  State,
  Point,
  Delta = never,
  Features extends AxyloFeatures<Options, Point, Delta> = AxyloFeatures<Options, Point, Delta>,
> = AxyloSvelteConfig<Options, State, Point, Delta, Features>;

/** Svelte passes the same reactive object to every update, so copy what the controller compares. */
function snapshot<Params extends AxyloActionParams<any, any, any, any, any>>(params: Params): Params {
  const { size } = params;
  return { ...params, size: size && { width: size.width, height: size.height } };
}

/**
 * Mounts a chart in the element of Svelte's `use:axylo` directive. A new `options` object updates it. Options the
 * driver refuses go to `onError` and `events.diagnostic`, and the last good chart stays.
 */
export function axylo<
  Options,
  State,
  Point,
  Delta = never,
  const Features extends AxyloFeatures<NoInfer<Options>, NoInfer<Point>, NoInfer<Delta>> =
    AxyloFeatures<Options, Point, Delta>,
>(
  node: HTMLElement,
  params: AxyloActionParams<Options, State, Point, Delta, Features>,
) {
  const withTooltip = snippetTooltips();
  const controller = createAxyloController(node, withTooltip(snapshot(params)));
  return {
    update(nextParams: AxyloActionParams<Options, State, Point, Delta, Features>) {
      controller.update(withTooltip(snapshot(nextParams)));
    },
    destroy() {
      controller.destroy();
    },
  };
}
