import * as solid from "solid-js";
import type { Accessor } from "solid-js";
import {
  createAxyloController,
  tooltipSlot,
  type AxyloController,
  type AxyloControllerConfig,
  type AxyloFeatures,
  type AxyloFrameworkEvents,
  type HoverReading,
} from "@axylo/framework-core";
import { applyAttributes, browserHost, readAttributes, serverHost, type HostAttributes } from "./host.js";

/** Solid 2 separates reactive reads from imperative writes. Solid 1 uses one tracked effect. */
function effect<Value>(compute: () => Value, apply: (value: Value) => void): void {
  if ("createTrackedEffect" in solid && typeof solid.createTrackedEffect === "function") {
    solid.createEffect(compute, apply);
  } else {
    (solid.createEffect as unknown as (effect: () => void) => void)(() => apply(compute()));
  }
}

/**
 * Mounts a chart in an element you render yourself, and updates it for the lifetime of the current Solid owner.
 * On the server it does nothing.
 */
export function createAxyloChart<
  Options,
  State,
  Point,
  Delta = never,
  const Features extends AxyloFeatures<NoInfer<Options>, NoInfer<Point>, NoInfer<Delta>> =
    AxyloFeatures<Options, Point, Delta>,
>(
  getContainer: Accessor<HTMLElement | null | undefined>,
  getConfig: Accessor<AxyloControllerConfig<Options, State, Point, Delta, Features>>,
): void {
  bindChart(getContainer, getConfig);
}

function bindChart(
  getContainer: Accessor<HTMLElement | null | undefined>,
  getConfig: Accessor<AxyloControllerConfig<any, any, any, any, any>>,
  props?: object,
): void {
  let container: HTMLElement | null | undefined;
  let controller: AxyloController<any, any, any> | undefined;
  let attributes: Map<string, string> | undefined;

  // Snapshot before applying so a computed prop getter is evaluated in the compute phase.
  effect(() => {
    const nextContainer = getContainer();
    const config = { ...getConfig() };
    if (config.size) config.size = { width: config.size.width, height: config.size.height };
    return { container: nextContainer, config, nextAttributes: props && readAttributes(props) };
  }, ({ config, nextAttributes }) => {
    // A plain ref may be assigned after initial compute but before effects apply.
    const nextContainer = getContainer();
    if (container !== nextContainer) {
      controller?.destroy();
      controller = undefined;
      container = nextContainer;
    }
    if (!nextContainer) return;
    // Before the chart measures its host.
    if (nextAttributes) applyAttributes(nextContainer, nextAttributes, attributes);
    attributes = nextAttributes;
    if (controller) controller.update(config);
    else controller = createAxyloController(nextContainer, config);
  });

  solid.onCleanup(() => controller?.destroy());
}

/** Props of `<AxyloChart>`. `class`, `style`, `id`, `data-*` and `aria-*` go to its `<div>`. */
export interface AxyloChartProps<
  Options,
  State,
  Point,
  Delta = never,
  Features extends AxyloFeatures<Options, Point, Delta> = AxyloFeatures<Options, Point, Delta>,
> extends Omit<AxyloControllerConfig<Options, State, Point, Delta, Features>, "renderTooltip">, HostAttributes {
  /** Keyboard focus reached a datum. `null` when there is none to read. */
  readonly onFocus?: AxyloFrameworkEvents<Point>["focus"];
  /** A datum was chosen with a click, a tap, Enter or Space. `null` when a key found no datum to choose. */
  readonly onSelect?: AxyloFrameworkEvents<Point>["select"];
  /** The pointer or the keyboard is on a datum. Needs `tooltip()` or `interactive()`. `null` when it leaves. */
  readonly onHover?: AxyloFrameworkEvents<Point>["hover"];
  /** The visible domain changed through zoom, pan or brush. */
  readonly onView?: AxyloFrameworkEvents<Point>["view"];
  /** The data or options need attention. The chart may still draw. */
  readonly onDiagnostic?: AxyloFrameworkEvents<Point>["diagnostic"];
  /**
   * Renders the tooltip's contents. It runs once each time the tooltip opens; read `hover()` in the markup and it
   * follows the pointer. Axylo still positions and closes the tooltip. Needs `tooltip()` or `interactive()`.
   */
  readonly renderTooltip?: (hover: Accessor<HoverReading<Point>>) => unknown;
}

/** Puts what a Solid component returned into `parent`: nodes, text, accessors and lists of them. */
function fill(parent: HTMLElement, value: unknown): void {
  const flatten = (item: unknown): (Node | string)[] => {
    while (typeof item === "function") item = item();
    if (Array.isArray(item)) return item.flatMap(flatten);
    if (item == null || typeof item === "boolean") return [];
    return [typeof item === "object" ? (item as Node) : String(item)];
  };
  effect(() => flatten(value), (nodes) => parent.replaceChildren(...nodes));
}

/**
 * A chart of any type in a `<div>`. Options the driver refuses go to `onError` and `onDiagnostic`, and the last good
 * chart stays. On the server it renders the empty `<div>`, which the browser claims.
 */
export function AxyloChart<
  Options,
  State,
  Point,
  Delta = never,
  const Features extends AxyloFeatures<NoInfer<Options>, NoInfer<Point>, NoInfer<Delta>> =
    AxyloFeatures<Options, Point, Delta>,
>(props: AxyloChartProps<Options, State, Point, Delta, Features>): HTMLDivElement {
  if (typeof document === "undefined") return serverHost(props);
  const container = browserHost();

  const owner = solid.getOwner?.();
  let close: (() => void) | undefined;
  let move: ((hover: HoverReading<Point>) => void) | undefined;
  let drawnIn: HTMLElement | undefined;
  const drawTooltip = tooltipSlot<Point>((tooltip) => {
    if (move && tooltip?.element === drawnIn) {
      move(tooltip!.hover);
      return;
    }
    close?.();
    close = move = undefined;
    drawnIn = tooltip?.element;
    if (!tooltip) return;
    // The contents belong to this component, so they read its context and end with it.
    solid.runWithOwner(owner!, () => solid.createRoot((dispose) => {
      const [hover, setHover] = solid.createSignal(tooltip.hover as unknown as object);
      close = dispose;
      move = (next) => void setHover(() => next);
      const accessor = hover as unknown as Accessor<HoverReading<Point>>;
      fill(tooltip.element, solid.untrack(() => props.renderTooltip?.(accessor)));
    }));
  });

  const listener = (event: string, prop: string) => (detail: unknown) => {
    const { [prop]: own, events } = props as unknown as Record<string, unknown>;
    const listen = own ?? (events as Record<string, unknown> | undefined)?.[event];
    if (typeof listen === "function") listen(detail);
  };
  const events = {
    focus: listener("focus", "onFocus"),
    select: listener("select", "onSelect"),
    hover: listener("hover", "onHover"),
    view: listener("view", "onView"),
  };
  bindChart(() => container, () => {
    const config = { ...props } as unknown as AxyloControllerConfig<any, any, any, any, any>;
    return {
      ...config,
      renderTooltip: props.renderTooltip && drawTooltip,
      events: {
        ...config.events,
        ...events,
        // Left out when nobody listens, so that a refused config still reaches the console.
        diagnostic: props.onDiagnostic || config.events?.diagnostic ? listener("diagnostic", "onDiagnostic") : undefined,
      },
    };
  }, props);
  return container;
}
