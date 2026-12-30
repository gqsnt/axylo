import { hydrate } from "@axylo/ssr/client";
import {
  mount,
  type AnyFeature,
  type ChartDriver,
  type Diagnostic,
  type DiagnosticSink,
  type MountOptions,
  type ShellEvent,
  type ShellHost,
} from "axylo/shell";
import type { AxyloChartHandle, AxyloFrameworkEvents } from "./index.js";

export interface AxyloControllerConfig<Options, State, Point, Delta = never>
  extends MountOptions<Options, readonly AnyFeature<ShellHost<Options, Point, Delta>>[]> {
  readonly driver: ChartDriver<Options, State, Point, Delta>;
  readonly hydrate?: boolean;
  readonly events?: AxyloFrameworkEvents;
  readonly onReady?: (chart: AxyloChartHandle<Options, Point>) => void;
}

export interface AxyloController<Options, Point> {
  readonly chart: AxyloChartHandle<Options, Point> | null;
  update<State, Delta = never>(nextConfig: AxyloControllerConfig<Options, State, Point, Delta>): void;
  resize(width?: number, height?: number): void;
  destroy(): void;
}

type MountedConfig<Options, Point> = MountOptions<Options, readonly unknown[]> & {
  readonly driver: unknown;
  readonly events?: AxyloFrameworkEvents;
  readonly onReady?: (chart: AxyloChartHandle<Options, Point>) => void;
};

const shellEvents = [
  "focus", "select", "diagnostic", "resize", "render", "view", "hover",
] as const satisfies readonly ShellEvent[];

export function createAxyloController<Options, State, Point, Delta = never>(
  container: HTMLElement,
  initialConfig: AxyloControllerConfig<Options, State, Point, Delta>,
): AxyloController<Options, Point> {
  let config: MountedConfig<Options, Point> | null = initialConfig;
  let chart: AxyloChartHandle<Options, Point> | null = null;
  let updateSink: ((sink: DiagnosticSink | undefined) => void) | undefined;
  let unsubscribe: (() => void)[] = [];

  function clearChart() {
    const previous = chart;
    chart = null;
    updateSink = undefined;
    for (const stop of unsubscribe) stop();
    unsubscribe = [];
    return previous;
  }

  function mountChart<NextState, NextDelta>(
    next: AxyloControllerConfig<Options, NextState, Point, NextDelta>,
  ) {
    const mountOrHydrate = next.hydrate === false ? mount : hydrate;
    // Keep diagnostics scoped to this mount, including reports made during teardown.
    let sink = next.sink;
    // The first options are examined before anyone can subscribe to the chart.
    let early: Diagnostic[] | null = [];
    const mounted = mountOrHydrate(container, next.driver, {
      ...next,
      sink: {
        report(diagnostic) {
          early?.push(diagnostic);
          sink?.report(diagnostic);
        },
      },
    });
    if (config !== next) {
      mounted.destroy();
      return;
    }
    chart = mounted;
    updateSink = (nextSink) => { sink = nextSink; };
    // Subscribe once per chart, including events that may only get a callback in a later update.
    unsubscribe = shellEvents.map((event) =>
      mounted.on(event, (detail) => {
        if (chart === mounted) config?.events?.[event]?.(detail);
      }),
    );
    const found = early;
    early = null;
    for (const diagnostic of found) {
      if (chart === mounted) config?.events?.diagnostic?.(diagnostic);
    }
    if (chart !== mounted) return;
    void mounted.ready.then(
      () => {
        if (chart === mounted) config?.onReady?.(mounted);
      },
      () => {
        if (chart === mounted) clearChart();
      },
    );
  }

  mountChart(initialConfig);
  return {
    get chart() {
      return chart;
    },
    update(next) {
      const previous = config;
      if (!previous) return;
      config = next;
      if (
        !chart ||
        previous.driver !== next.driver ||
        previous.features !== next.features ||
        previous.theme !== next.theme ||
        previous.focusable !== next.focusable
      ) {
        clearChart()?.destroy();
        if (config === next) mountChart(next);
        return;
      }

      const current = chart;
      updateSink?.(next.sink);
      if (previous.options !== next.options) current.update(next.options);
      if (
        chart === current && config === next &&
        (previous.size?.width !== next.size?.width || previous.size?.height !== next.size?.height)
      ) {
        current.resize(next.size?.width, next.size?.height);
      }
    },
    resize(width, height) {
      chart?.resize(width, height);
    },
    destroy() {
      config = null;
      clearChart()?.destroy();
    },
  };
}
