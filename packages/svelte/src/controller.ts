import {
  createAxyloController,
  type AxyloChartHandle,
  type AxyloController,
  type AxyloFeatures,
} from "@axylo/framework-core";
import { snippetTooltips, type AxyloSvelteConfig } from "./tooltip.js";

export type { AxyloControllerConfig } from "@axylo/framework-core";

/** A chart you mount from an effect. */
export interface AxyloState<
  Options,
  State,
  Point,
  Delta = never,
  Features extends AxyloFeatures<Options, Point, Delta> = AxyloFeatures<Options, Point, Delta>,
> {
  /** The mounted chart, or null while there is none. */
  readonly chart: AxyloChartHandle<Options, Point, Features> | null;
  mount(node: HTMLElement): void;
  update(nextConfig: AxyloSvelteConfig<Options, State, Point, Delta, Features>): void;
  resize(width?: number, height?: number): void;
  openTable(page?: number): void;
  closeTable(): void;
  focusPoint(index?: number): void;
  destroy(): void;
}

/** Mount and destroy from a Svelte effect, and pass reactive config changes to update. */
export function createAxyloState<
  Options,
  State,
  Point,
  Delta = never,
  const Features extends AxyloFeatures<NoInfer<Options>, NoInfer<Point>, NoInfer<Delta>> =
    AxyloFeatures<Options, Point, Delta>,
>(
  initialConfig: AxyloSvelteConfig<Options, State, Point, Delta, Features>,
): AxyloState<Options, State, Point, Delta, Features> {
  const withTooltip = snippetTooltips();
  let config = withTooltip(initialConfig);
  let controller: AxyloController<Options, Point, Features> | undefined;

  function destroy() {
    const mounted = controller;
    controller = undefined;
    mounted?.destroy();
  }

  return {
    get chart() {
      return controller?.chart ?? null;
    },
    mount(node) {
      destroy();
      controller = createAxyloController(node, config);
    },
    update(nextConfig) {
      config = withTooltip(nextConfig);
      controller?.update(config);
    },
    resize(width, height) {
      controller?.resize(width, height);
    },
    openTable(page) {
      controller?.chart?.openTable(page);
    },
    closeTable() {
      controller?.chart?.closeTable();
    },
    focusPoint(index) {
      controller?.chart?.focus(index);
    },
    destroy,
  };
}
