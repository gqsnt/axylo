import { hydrate } from "axylo/hydrate";
import {
  mount,
  type AnyFeature,
  type ChartDriver,
  type ChartEvents,
  type Diagnostic,
  type DiagnosticSink,
  type HoverReading,
  type MountOptions,
  type ShellEvent,
  type ShellHost,
  type TooltipRenderer,
} from "axylo/shell";
import type { AxyloChartHandle, AxyloFrameworkEvents } from "./index.js";

/** Replaced at build time: true in the development flavour, false in production. Tests run with true. */
declare const __DEV__: boolean;

/** A feature list a chart with these options, points and stream deltas accepts. */
export type AxyloFeatures<Options, Point, Delta = never> = readonly AnyFeature<ShellHost<Options, Point, Delta>>[];

export interface AxyloControllerConfig<
  Options,
  State,
  Point,
  Delta = never,
  Features extends AxyloFeatures<Options, Point, Delta> = AxyloFeatures<Options, Point, Delta>,
> extends Omit<MountOptions<Options, Features>, "options"> {
  /** The chart type, such as `lineDriver`. Changing it mounts a new chart. */
  readonly driver: ChartDriver<Options, State, Point, Delta>;
  /**
   * The driver's options. A new object updates the chart in place. `null` or `undefined` means the data is still
   * loading: the container stays empty, or keeps its server markup, until options arrive.
   */
  readonly options: Options | null | undefined;
  /**
   * The opt-in features. Keep one list between renders (a module constant, `useMemo`): a new list mounts a new
   * chart. `defineFeatures` from `axylo` keeps its exact type.
   */
  readonly features?: Features;
  /** Set false to replace server markup instead of adopting it. */
  readonly hydrate?: boolean;
  /** Listeners by event name. They can change on every render without touching the chart. */
  readonly events?: AxyloFrameworkEvents<Point>;
  /** Called after the first paint of each mounted chart. */
  readonly onReady?: (chart: AxyloChartHandle<Options, Point, Features>) => void;
  /**
   * Called when options, features or the first frame are refused, instead of throwing. The last good chart stays.
   * Without this, a `diagnostic` listener or a `sink`, the error is written to the console.
   */
  readonly onError?: (error: Error) => void;
  /**
   * Draws the contents of the tooltip into the element Axylo positions; `hover` is null when it closes. Needs
   * `tooltip()` or `interactive()` in `features`.
   */
  readonly renderTooltip?: TooltipRenderer<Point>;
}

export interface AxyloController<Options, Point, Features = readonly []> {
  /**
   * The mounted chart, typed from the features the controller was created with. Null while loading, after refused
   * first options and while the container is out of the document.
   */
  readonly chart: AxyloChartHandle<Options, Point, Features> | null;
  /**
   * Applies the next config: in place where possible, otherwise with a new chart. Called from a listener while
   * another config is being applied, it takes effect right after.
   */
  update<
    State,
    Delta = never,
    NextFeatures extends AxyloFeatures<Options, Point, Delta> = AxyloFeatures<Options, Point, Delta>,
  >(nextConfig: AxyloControllerConfig<Options, State, Point, Delta, NextFeatures>): void;
  resize(width?: number, height?: number): void;
  /** Removes the chart for good. */
  destroy(): void;
}

// The controller compares and forwards configs whose driver types it does not need.
type AnyConfig = AxyloControllerConfig<any, any, any, any, any>;
type AnyHandle = AxyloChartHandle<any, any>;

const shellEvents = [
  "focus", "select", "diagnostic", "ready", "resize", "render", "view", "hover",
] as const satisfies readonly ShellEvent[];

const idsOf = (features: AnyConfig["features"]): string =>
  (features ?? []).map((feature: { readonly id: string }) => feature.id).join();

/** Whether `next` asks for a different mounted chart rather than an update of the current one. */
const replaces = (previous: AnyConfig, next: AnyConfig): boolean =>
  previous.driver !== next.driver ||
  previous.features !== next.features ||
  previous.theme !== next.theme ||
  previous.focusable !== next.focusable;

/**
 * The lifecycle the framework packages share: mounts into `container`, applies later configs, reports refused
 * ones, and mounts again when a container the framework had taken out of the document returns.
 */
export function createAxyloController<
  Options,
  State,
  Point,
  Delta = never,
  const Features extends AxyloFeatures<NoInfer<Options>, NoInfer<Point>, NoInfer<Delta>> =
    AxyloFeatures<Options, Point, Delta>,
>(
  container: HTMLElement,
  initialConfig: AxyloControllerConfig<Options, State, Point, Delta, Features>,
): AxyloController<Options, Point, Features> {
  // The latest config: its callbacks are the ones called, even when its options were refused.
  let config: AnyConfig | null = initialConfig;
  let chart: AnyHandle | null = null;
  // The config the mounted chart shows, and the last one that was seen to paint.
  let applied: AnyConfig | undefined;
  let good: AnyConfig | undefined;
  // What the last frame drew. On a first frame it becomes good once the whole frame has succeeded.
  let drawn: AnyConfig | undefined;
  let updateSink: ((sink: DiagnosticSink | undefined) => void) | undefined;
  let accepted: (() => unknown) | undefined;
  let unsubscribe: (() => void)[] = [];
  let drawContents: AnyConfig["renderTooltip"];
  // Who drew the open tooltip: the same renderer is told when it closes, even if the config has dropped it since.
  let drawnBy: AnyConfig["renderTooltip"];
  // Set while options are examined, so that a listener's own error is not mistaken for a refusal.
  let examined: Diagnostic[] | null = null;
  // An error the caller's sink threw while options were examined. It is the caller's, so it is passed on.
  let sinkError: { readonly error: unknown } | undefined;
  // The last refusal, so one that repeats on every render is reported once and cannot drive a render loop.
  let refusal: string | undefined;
  // Whether it was a repeat. The chart that comes back is then not announced: calling onReady again each time could
  // drive a render loop.
  let repeated = false;
  // The document or shadow root the chart was mounted in, where its container may come back.
  let root: Node | undefined;
  // Watches for the container to return to the document.
  let returning: { stop(): void } | undefined;
  // Only a painted chart clears the last refusal: a first frame that fails each time is one refusal, not many.
  let painted = false;
  let rebuilds = 0;
  // A listener may call update() while an update is applied. The nested config waits for its turn.
  let applying = false;
  let queued: AnyConfig | undefined;

  const passOn = () => {
    if (sinkError) throw sinkError.error;
  };

  // Give framework portals a stable child so clearing the outer tooltip leaves their nodes intact.
  let slot: HTMLElement | undefined;
  const drawTooltip = (element: HTMLElement, hover: HoverReading<unknown> | null) => {
    const draw = hover ? drawContents : (drawnBy ?? drawContents);
    drawnBy = hover ? draw : undefined;
    if (hover && slot?.parentNode !== element) {
      slot = element.ownerDocument.createElement("div");
      element.replaceChildren(slot);
    }
    draw?.(slot ?? element, hover);
    if (!hover) slot = undefined;
  };

  function clearChart() {
    const previous = chart;
    chart = null;
    applied = updateSink = accepted = undefined;
    for (const stop of unsubscribe) stop();
    unsubscribe = [];
    return previous;
  }

  function refuse(next: AnyConfig, reason: unknown, found: readonly Diagnostic[]) {
    const error = reason instanceof Error ? reason : new Error(String(reason));
    const key = JSON.stringify([error.message, found]);
    repeated = key === refusal;
    if (repeated || config !== next) return;
    refusal = key;
    const { events, onError, sink } = next;
    const named: readonly Diagnostic[] = found.some(({ severity }) => severity === "error")
      ? found
      : [...found, { code: "AX199", severity: "error", field: "options", ...(__DEV__ && { message: error.message }) }];
    for (const diagnostic of named) {
      events?.diagnostic?.(diagnostic);
      // The listener may have moved on, or ended the chart.
      if (config !== next) return;
    }
    if (onError) onError(error);
    else if (!events?.diagnostic && !sink) console.error(error);
  }

  /** The browser dropped the chart: its figure left the document, or its owner destroyed the handle. */
  function lose() {
    clearChart();
    if (!config || container.isConnected) return;
    const doc = container.ownerDocument;
    const { ResizeObserver, MutationObserver } = doc.defaultView ?? ({} as Partial<Window & typeof globalThis>);
    const back = () => {
      const latest = config;
      if (returning && latest && container.isConnected) inTurn(() => mountLatest(latest));
    };
    // A change of the document, or of the shadow root it was in, tells when the container is back. Another shadow
    // root hides its changes, so the container's first box tells too: a detached element has none.
    const changes = MutationObserver && new MutationObserver(back);
    for (const node of new Set([doc, root ?? doc])) changes?.observe(node, { childList: true, subtree: true });
    const box = ResizeObserver && new ResizeObserver(back);
    box?.observe(container);
    returning = {
      stop() {
        changes?.disconnect();
        box?.disconnect();
      },
    };
  }

  function stopWaiting() {
    returning?.stop();
    returning = undefined;
  }

  /** Whether the options alone are refused: tried out of sight, so that the chart on the page is left as it is. */
  function refused(next: AnyConfig): boolean {
    const found: Diagnostic[] = [];
    try {
      const trial = mount(container.ownerDocument.createElement("div"), next.driver, {
        options: next.options, size: next.size, sink: { report: (diagnostic) => { found.push(diagnostic); } },
      });
      trial.ready.catch(() => {});
      trial.destroy();
      return false;
    } catch (error) {
      for (const diagnostic of found) next.sink?.report(diagnostic);
      refuse(next, error, found);
      return true;
    }
  }

  /** Mounts `next`, or the last good config when `next` is refused, so that a refusal never empties the page. */
  function mountLatest(next: AnyConfig) {
    const fallback = good;
    if (refusal === undefined || !fallback) mountChart(next);
    if (!chart && fallback && fallback !== next && config === next && !returning) mountChart(fallback, true);
  }

  /** `restoring` mounts a config that was reported before, for the chart to come back quietly after a refusal. */
  function mountChart(next: AnyConfig, restoring = false) {
    const announced = !(restoring && repeated);
    stopWaiting();
    if (next.options == null) return;
    const mountOrHydrate = next.hydrate === false ? mount : hydrate;
    // Keep diagnostics scoped to this mount, including reports made during teardown.
    let sink = restoring ? undefined : next.sink;
    // The first options are examined before anyone can subscribe to the chart.
    let early: Diagnostic[] | null = [];
    let mounted: AnyHandle | undefined;
    let options: typeof accepted;
    root = container.getRootNode?.();
    const lifecycle: AnyFeature<ShellHost<any, any, any>> = {
      id: "@axylo/framework-core",
      setup(host) {
        options = host.options;
        Object.defineProperty(host, "renderTooltip", { get: () => drawContents && drawTooltip });
        return () => {
          if (mounted && chart === mounted) lose();
        };
      },
    };
    if (__DEV__ && next.renderTooltip && !/\btooltip\b/.test(idsOf(next.features)))
      console.warn("[axylo] A custom tooltip needs tooltip() or interactive() in features; nothing will be drawn.");
    const found = early;
    sinkError = undefined;
    try {
      mounted = mountOrHydrate(container, next.driver, {
        options: next.options,
        theme: next.theme,
        focusable: next.focusable,
        size: (restoring && config ? config : next).size,
        features: [lifecycle, ...(next.features ?? [])],
        sink: {
          report(diagnostic) {
            // A sink that threw while options were examined has ended that examination.
            if (sinkError && (early || examined)) return;
            early?.push(diagnostic);
            try {
              sink?.report(diagnostic);
            } catch (error) {
              sinkError = { error };
              throw error;
            }
          },
        },
      }) as AnyHandle;
    } catch (error) {
      early = null;
      passOn();
      if (restoring) good = undefined;
      else refuse(next, error, found);
      return;
    }
    if (!config || (config !== next && !restoring)) {
      mounted.destroy();
      return;
    }
    const current = (chart = mounted);
    applied = next;
    accepted = options;
    painted = false;
    updateSink = (nextSink) => { sink = nextSink; };
    const settled = () => {
      if (painted) return;
      painted = true;
      good = drawn;
      if (!restoring) refusal = undefined;
    };
    // Subscribe once per chart, including events that may only get a callback in a later update.
    unsubscribe = shellEvents.map((event) =>
      current.on(event, (detail: ChartEvents[typeof event]) => {
        if (chart !== current) return;
        // Only what was drawn is worth going back to: options can pass their checks and still fail to draw.
        if (event === "render") {
          drawn = applied;
          if (painted) good = drawn;
        } else if (event === "ready") {
          settled();
          if (!announced) return;
        }
        if (event === "diagnostic" && examined) examined.push(detail as Diagnostic);
        else (config?.events?.[event] as ((detail: unknown) => void) | undefined)?.(detail);
      }),
    );
    early = null;
    if (restoring) updateSink(config.sink);
    else for (const diagnostic of found) {
      if (chart === current) config?.events?.diagnostic?.(diagnostic);
    }
    if (chart !== current) return;
    void current.ready.then(
      () => {
        if (chart !== current) return;
        // A feature's own listener may have thrown before the event got here.
        settled();
        if (announced) config?.onReady?.(current);
      },
      (error) => {
        // A frame that failed has already removed its chart. One cut short by a detach or destroy is no failure.
        const failed = chart === current ? applied : next;
        if (chart === current) clearChart();
        if (!config || chart || returning || /destroyed before ready$/.test(String(error))) return;
        if (good === failed) good = undefined;
        const latest = config;
        refuse(latest, error, []);
        if (good && !chart && config === latest && latest.options != null) mountChart(good, true);
      },
    );
  }

  function apply(next: AnyConfig) {
    const previous = config;
    if (!previous) return;
    config = next;
    if (next.options == null) {
      refusal = good = undefined;
      clearChart()?.destroy();
      drawContents = next.renderTooltip;
      return;
    }
    drawContents = next.renderTooltip;
    const changed = replaces(previous, next) || previous.options !== next.options;
    if (!chart) {
      // Out of the document the chart would only be dropped again; the return mounts the latest config.
      if (returning && !container.isConnected) {
        if (changed) refusal = undefined;
        return;
      }
      // A refused config is not tried again until something in it changes.
      if (refusal === undefined || changed) {
        mountChart(next);
        if (!chart && good && config === next) mountChart(good, true);
      }
      return;
    }
    // A refusal that repeats with a new feature list leaves the chart alone. Mounting it again each time would call
    // onReady each time, and a component that sets state there would never stop rendering.
    if (refusal !== undefined && (!changed || (replaces(applied!, next) && refused(next)))) {
      if (config !== next) return;
      updateSink?.(next.sink);
      resizeFrom(previous, next);
      return;
    }
    if (config !== next) return;
    if (replaces(applied!, next)) {
      if (__DEV__) {
        const same = applied!.driver === next.driver && applied!.features !== next.features &&
          idsOf(applied!.features) === idsOf(next.features);
        rebuilds = same ? rebuilds + 1 : 0;
        if (rebuilds === 3)
          console.warn(
            "[axylo] The chart was mounted again 3 times in a row because `features` was a new array with the same " +
              `features (${idsOf(next.features)}). Each mount loses hidden series and zoom, and calls onReady again, ` +
              "which loops when onReady sets state. Create the list once, outside the component or memoized.",
          );
      }
      // Until its first paint nobody has seen this chart, but its options were accepted.
      good ??= applied;
      clearChart()?.destroy();
      if (config !== next) return;
      mountChart(next);
      if (!chart && good && config === next) mountChart(good, true);
      return;
    }
    rebuilds = 0;

    const current = chart;
    updateSink?.(next.sink);
    if (applied!.options !== next.options) {
      const found: Diagnostic[] = (examined = []);
      let error: unknown;
      sinkError = undefined;
      const before = accepted?.();
      try {
        current.update(next.options);
        // Features such as zoom() replace accepted options with their own, so only unchanged ones mean a refusal.
        if (chart === current && before !== next.options && accepted?.() === before)
          error = new Error("axylo: options rejected; the previous chart stays");
      } catch (thrown) {
        passOn();
        error = thrown;
      } finally {
        examined = null;
      }
      if (error) refuse(next, error, found);
      else {
        if (chart === current) applied = next;
        if (painted) refusal = undefined;
        for (const diagnostic of found) if (config === next) next.events?.diagnostic?.(diagnostic);
      }
    } else {
      applied = next;
      if (painted) refusal = undefined;
    }
    if (chart === current && config === next) resizeFrom(previous, next);
  }

  function resizeFrom({ size: from }: AnyConfig, { size: to }: AnyConfig) {
    if (from?.width !== to?.width || from?.height !== to?.height) chart?.resize(to?.width, to?.height);
  }

  /** Runs `work`, then applies whatever config its listeners asked for meanwhile. */
  function inTurn(work: () => void) {
    applying = true;
    try {
      work();
    } finally {
      applying = false;
      const following = queued;
      queued = undefined;
      if (following && config) inTurn(() => apply(following));
    }
  }

  function destroy() {
    config = null;
    good = queued = undefined;
    stopWaiting();
    clearChart()?.destroy();
  }

  drawContents = initialConfig.renderTooltip;
  try {
    mountChart(initialConfig);
  } catch (error) {
    // The caller's own listener threw, so the caller gets no controller to clean up with.
    destroy();
    throw error;
  }
  return {
    get chart() {
      return chart as AxyloChartHandle<Options, Point, Features> | null;
    },
    update(next) {
      if (applying) queued = next;
      else inTurn(() => apply(next));
    },
    resize(width, height) {
      chart?.resize(width, height);
    },
    destroy,
  };
}
