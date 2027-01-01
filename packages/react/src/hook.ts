import { useEffect, useRef } from "react";
import {
  createAxyloController,
  type AxyloController,
  type AxyloControllerConfig,
  type AxyloFeatures,
} from "@axylo/framework-core";

/**
 * Mounts a chart in an element you render yourself, and updates it when `config` changes. `null` removes the chart.
 * The returned object is the same on every render.
 */
export function useAxyloChart<
  Options,
  State,
  Point,
  Delta = never,
  const Features extends AxyloFeatures<NoInfer<Options>, NoInfer<Point>, NoInfer<Delta>> =
    AxyloFeatures<Options, Point, Delta>,
>(
  containerRef: { readonly current: HTMLElement | null },
  config: AxyloControllerConfig<Options, State, Point, Delta, Features> | null,
) {
  const mounted = useRef<{
    container: HTMLElement;
    controller: AxyloController<Options, Point, Features>;
  } | null>(null);

  const helper = useRef({
    getChart() {
      return mounted.current?.controller.chart ?? null;
    },
    resize(width?: number, height?: number) {
      mounted.current?.controller.resize(width, height);
    },
    openTable(page?: number) {
      mounted.current?.controller.chart?.openTable(page);
    },
    closeTable() {
      mounted.current?.controller.chart?.closeTable();
    },
    focusPoint(index?: number) {
      mounted.current?.controller.chart?.focus(index);
    },
    destroy() {
      const previous = mounted.current;
      mounted.current = null;
      previous?.controller.destroy();
    },
  }).current;

  useEffect(() => () => helper.destroy(), [helper]);

  // React assigns the host ref during commit, so read it after every render.
  useEffect(() => {
    const container = containerRef.current;
    if (mounted.current && (!config || mounted.current.container !== container)) {
      helper.destroy();
    }
    if (!container || !config) return;

    if (mounted.current) {
      mounted.current.controller.update(config);
    } else {
      mounted.current = { container, controller: createAxyloController(container, config) };
    }
  });

  return helper;
}
