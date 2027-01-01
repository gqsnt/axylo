import {
  createAxyloController,
  type TooltipRenderer,
  type AxyloController,
  type AxyloControllerConfig,
  type AxyloFeatures,
  type AxyloFrameworkEvents,
  type HoverReading,
  type OpenTooltip,
} from "@axylo/framework-core";
import { Fragment, h, render, type Component, type ComponentChildren, type VNode } from "preact";
import { useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";

/** Props of `<AxyloChart>`. `data-*` and `aria-*` attributes, `id`, `class` and `style` go to its `<div>`. */
export interface AxyloChartProps<
  Options,
  State,
  Point,
  Delta = never,
  Features extends AxyloFeatures<Options, Point, Delta> = AxyloFeatures<Options, Point, Delta>,
> extends Omit<AxyloControllerConfig<Options, State, Point, Delta, Features>, "renderTooltip"> {
  readonly class?: string;
  readonly style?: string | Readonly<Record<string, string | number | null | undefined>>;
  readonly "aria-label"?: string;
  readonly [attribute: `aria-${string}`]: string | number | boolean | null | undefined;
  readonly [attribute: `data-${string}`]: string | number | boolean | null | undefined;
  readonly id?: string;
  readonly dir?: "auto" | "rtl" | "ltr";
  readonly role?: string;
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
   * Renders the tooltip's contents as Preact nodes, with this component's context. Axylo still opens, positions and
   * closes the tooltip. Needs `tooltip()` or `interactive()` in `features`.
   */
  readonly renderTooltip?: (hover: HoverReading<Point>) => ComponentChildren;
  /**
   * The `html` of `renderToString` from `@axylo/ssr`. The server sends it and the browser adopts it without a
   * redraw. Pass the same string on both sides; only the first value is read.
   */
  readonly ssrHtml?: string;
}

/** Returns the ref for a host whose children are owned by Axylo. */
export function useAxyloChart<
  Options,
  State,
  Point,
  Delta = never,
  const Features extends AxyloFeatures<NoInfer<Options>, NoInfer<Point>, NoInfer<Delta>> =
    AxyloFeatures<Options, Point, Delta>,
>(
  config: AxyloControllerConfig<Options, State, Point, Delta, Features>,
): { current: HTMLDivElement | null } {
  const host = useRef<HTMLDivElement | null>(null);
  const mounted = useRef<{
    container: HTMLDivElement;
    controller: AxyloController<Options, Point, any>;
  } | null>(null);
  const release = () => {
    const previous = mounted.current;
    mounted.current = null;
    previous?.controller.destroy();
  };

  useEffect(() => release, []);

  // The host may appear after the first render, or be replaced, so read the ref after every one.
  useEffect(() => {
    const container = host.current;
    if (mounted.current?.container !== container) release();
    if (mounted.current) mounted.current.controller.update(config);
    else if (container) mounted.current = { container, controller: createAxyloController(container, config) };
  });

  return host;
}

/** Passes the chart component's context down to the tree rendered into the tooltip. */
function Context(this: Component, { context, children }: { context: object; children?: ComponentChildren }) {
  this.getChildContext = () => context;
  return children;
}

/** Renders into the tooltip. `createPortal` needs `preact/compat` before Preact 11. */
function TooltipPortal(this: Component, { into, children }: { into: HTMLElement; children?: ComponentChildren }) {
  useLayoutEffect(() => render(h(Context as any, { context: this.context }, children), into));
  useLayoutEffect(() => () => render(null, into), [into]);
  return null;
}

/**
 * A chart of any type, in a `<div>` you size with `class` or `style`. Pass a module constant or a memoized list as
 * `features`: a new list mounts a new chart. Options the driver refuses go to `onError` and `onDiagnostic`, and the
 * last good chart stays.
 */
export function AxyloChart<
  Options,
  State,
  Point,
  Delta = never,
  const Features extends AxyloFeatures<NoInfer<Options>, NoInfer<Point>, NoInfer<Delta>> =
    AxyloFeatures<Options, Point, Delta>,
>({
  class: className, style, id, dir, role, ssrHtml,
  events, onFocus, onSelect, onHover, onView, onDiagnostic, renderTooltip,
  ...rest
}: AxyloChartProps<Options, State, Point, Delta, Features>): VNode<any> {
  const [tooltip, setTooltip] = useState<OpenTooltip<Point> | null>(null);
  const drawTooltip: TooltipRenderer<Point> = (element, hover) => setTooltip(hover && { element, hover });
  // Keeps the chart's elements out of Preact's reconciliation, including during hydration.
  const markup = useRef({ __html: ssrHtml ?? "" }).current;
  const attributes: Record<string, unknown> = {};
  const config: Record<string, unknown> = {};
  for (const [name, value] of Object.entries(rest)) {
    (/^(aria|data)-/.test(name) ? attributes : config)[name] = value;
  }
  const ref = useAxyloChart({
    ...(config as unknown as AxyloControllerConfig<Options, State, Point, Delta, Features>),
    renderTooltip: renderTooltip && drawTooltip,
    events: {
      ...events,
      focus: onFocus ?? events?.focus,
      select: onSelect ?? events?.select,
      hover: onHover ?? events?.hover,
      view: onView ?? events?.view,
      diagnostic: onDiagnostic ?? events?.diagnostic,
    },
  });
  const host = h("div", {
    ...attributes, ref, class: className, style, id, dir, role, dangerouslySetInnerHTML: markup,
  } as object);
  return renderTooltip && tooltip
    ? h(Fragment, null, host, h(TooltipPortal as any, { into: tooltip.element }, renderTooltip(tooltip.hover)))
    : host;
}
