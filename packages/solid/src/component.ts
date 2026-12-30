import * as solid from "solid-js";
import type { Accessor } from "solid-js";
import {
  createAxyloController,
  type AxyloController,
  type AxyloControllerConfig,
} from "@axylo/framework-core";

/** Mounts and updates a chart for the lifetime of the current Solid owner. */
export function createAxyloChart<Options, State, Point, Delta = never>(
  getContainer: Accessor<HTMLElement | null | undefined>,
  getConfig: Accessor<AxyloControllerConfig<Options, State, Point, Delta>>,
): void {
  let container: HTMLElement | null | undefined;
  let controller: AxyloController<Options, Point> | undefined;

  // Solid 2 separates reactive reads from imperative writes. Solid 1 uses one tracked effect.
  // Snapshot before applying so a computed prop getter is evaluated in the compute phase.
  const compute = () => {
    const nextContainer = getContainer();
    const config = { ...getConfig() };
    if (config.size) config.size = { width: config.size.width, height: config.size.height };
    return { container: nextContainer, config };
  };
  const apply = ({ config }: ReturnType<typeof compute>) => {
    // A plain ref may be assigned after initial compute but before effects apply.
    const nextContainer = getContainer();
    if (container !== nextContainer) {
      controller?.destroy();
      controller = undefined;
      container = nextContainer;
    }
    if (!nextContainer) return;
    if (controller) controller.update(config);
    else controller = createAxyloController(nextContainer, config);
  };
  if ("createTrackedEffect" in solid && typeof solid.createTrackedEffect === "function") {
    solid.createEffect(compute, apply);
  } else {
    (solid.createEffect as unknown as (effect: () => void) => void)(() => apply(compute()));
  }

  solid.onCleanup(() => controller?.destroy());
}

export function AxyloChart<Options, State, Point, Delta = never>(
  props: AxyloControllerConfig<Options, State, Point, Delta>,
): HTMLDivElement {
  const container = document.createElement("div");
  createAxyloChart(() => container, () => props);
  return container;
}
