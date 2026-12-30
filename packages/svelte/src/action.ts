import {
  createAxyloController,
  type AxyloControllerConfig,
} from "@axylo/framework-core";

export type AxyloActionParams<Options, State, Point, Delta = never> =
  AxyloControllerConfig<Options, State, Point, Delta>;

/** Svelte passes the same reactive object to every update, so copy what the controller compares. */
function snapshot<Options, State, Point, Delta>(
  params: AxyloActionParams<Options, State, Point, Delta>,
): AxyloActionParams<Options, State, Point, Delta> {
  const { size } = params;
  return { ...params, size: size && { width: size.width, height: size.height } };
}

/** Mount a chart with Svelte's `use:axylo` directive. */
export function axylo<Options, State, Point, Delta = never>(
  node: HTMLElement,
  params: AxyloActionParams<Options, State, Point, Delta>,
) {
  const controller = createAxyloController(node, snapshot(params));
  return {
    update(nextParams: AxyloActionParams<Options, State, Point, Delta>) {
      controller.update(snapshot(nextParams));
    },
    destroy() {
      controller.destroy();
    },
  };
}
