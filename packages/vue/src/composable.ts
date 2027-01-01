import { onActivated, onMounted } from "vue";
import {
  createAxyloController,
  type AxyloController,
  type AxyloControllerConfig,
  type AxyloFeatures,
} from "@axylo/framework-core";

/** Mount a chart in a Vue component. Call sync after config changes and destroy on teardown. */
export function useAxyloChart<
  Options,
  State,
  Point,
  Delta = never,
  const Features extends AxyloFeatures<NoInfer<Options>, NoInfer<Point>, NoInfer<Delta>> =
    AxyloFeatures<Options, Point, Delta>,
>(
  containerRef: { readonly value: HTMLElement | null },
  getConfig: () => AxyloControllerConfig<Options, State, Point, Delta, Features> | null,
) {
  // Keep the controller and its chart out of Vue's reactive state.
  let controller: AxyloController<Options, Point, Features> | null = null;
  let container: HTMLElement | null = null;
  let mounted = false;
  let destroyed = false;

  function sync() {
    if (!mounted || destroyed) return;
    const config = getConfig();
    if (!config || destroyed) return;
    // The host may have been replaced since the last call, for example by a v-if or a new key.
    if (container !== containerRef.value) {
      const previous = controller;
      controller = null;
      container = containerRef.value;
      previous?.destroy();
    }
    if (controller) {
      controller.update(config);
      return;
    }
    if (!container || destroyed) return;
    const created = createAxyloController(container, config);
    if (destroyed) created.destroy();
    else controller = created;
  }

  onMounted(() => {
    mounted = true;
    sync();
  });
  // KeepAlive takes the chart out of the document, which ends it. Mount again before the page paints.
  onActivated(sync);

  return {
    getChart() {
      return controller?.chart ?? null;
    },
    sync,
    resize(width?: number, height?: number) {
      controller?.resize(width, height);
    },
    openTable(page?: number) {
      controller?.chart?.openTable(page);
    },
    closeTable() {
      controller?.chart?.closeTable();
    },
    focusPoint(index?: number) {
      controller?.chart?.focus(index);
    },
    destroy() {
      destroyed = true;
      const current = controller;
      controller = null;
      current?.destroy();
    },
  };
}
