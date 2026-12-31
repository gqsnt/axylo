import {
  createAxyloController,
  type TooltipRenderer,
  type AxyloChartHandle,
  type AxyloController,
  type AxyloControllerConfig,
  type AxyloFeatures,
  type AxyloFrameworkEvents,
  type HoverReading,
  type OpenTooltip,
} from "@axylo/framework-core";
import {
  createElement,
  forwardRef,
  Fragment,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type CSSProperties,
  type ReactElement,
  type ReactNode,
  type Ref,
  type RefAttributes,
} from "react";
import { createPortal } from "react-dom";

/** Props of `<AxyloChart>`. `data-*` and `aria-*` attributes, `id`, `className` and `style` go to its `<div>`. */
export interface AxyloChartProps<
  Options,
  State,
  Point,
  Delta = never,
  Features extends AxyloFeatures<Options, Point, Delta> = AxyloFeatures<Options, Point, Delta>,
> extends Omit<AxyloControllerConfig<Options, State, Point, Delta, Features>, "events" | "renderTooltip"> {
  readonly className?: string;
  readonly style?: CSSProperties;
  readonly id?: string;
  readonly dir?: string;
  readonly role?: string;
  readonly "aria-label"?: string;
  readonly [attribute: `aria-${string}`]: string | number | boolean | undefined;
  readonly [attribute: `data-${string}`]: string | number | boolean | undefined;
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
   * Renders the tooltip's contents as React nodes, with this component's context. Axylo still opens, positions and
   * closes the tooltip. Needs `tooltip()` or `interactive()` in `features`.
   */
  readonly renderTooltip?: (hover: HoverReading<Point>) => ReactNode;
  /**
   * The `html` of `renderToString` from `@axylo/ssr`. The server sends it and the browser adopts it without a
   * redraw. Pass the same string on both sides; only the first value is read.
   */
  readonly ssrHtml?: string;
}

/** What a ref to a chart component holds. */
export interface AxyloChartRef<Options, Point, Features = readonly []> {
  /** The mounted chart, or null while there is none. */
  readonly chart: AxyloChartHandle<Options, Point, Features> | null;
  openTable(page?: number): void;
  closeTable(): void;
  focusPoint(index?: number): void;
  resize(width?: number, height?: number): void;
}

type AnyProps = AxyloChartProps<any, any, any, any, any>;

function renderChart(
  {
    className, style, id, dir, role,
    onFocus, onSelect, onHover, onView, onDiagnostic, renderTooltip, ssrHtml,
    ...rest
  }: AnyProps,
  ref: Ref<AxyloChartRef<any, any>>,
) {
  const host = useRef<HTMLDivElement>(null);
  const controller = useRef<AxyloController<any, any> | null>(null);
  const [tooltip, setTooltip] = useState<OpenTooltip<any> | null>(null);
  const drawTooltip: TooltipRenderer<any> = (element, hover) => setTooltip(hover && { element, hover });
  // React writes the markup again whenever this object changes, which would erase the live chart.
  const markup = useRef(ssrHtml === undefined ? undefined : { __html: ssrHtml }).current;

  const attributes: Record<string, unknown> = {};
  const chartProps: Record<string, unknown> = {};
  for (const [name, value] of Object.entries(rest)) {
    (/^(aria|data)-/.test(name) ? attributes : chartProps)[name] = value;
  }
  const config = {
    ...(chartProps as unknown as AxyloControllerConfig<any, any, any, any, any>),
    renderTooltip: renderTooltip && drawTooltip,
    events: {
      focus: onFocus,
      select: onSelect,
      hover: onHover,
      view: onView,
      diagnostic: onDiagnostic,
    },
  };

  // Each effect setup owns a controller, including setups replayed by StrictMode.
  useEffect(() => {
    if (!host.current) return;
    const mounted = createAxyloController(host.current, config);
    controller.current = mounted;
    return () => {
      controller.current = null;
      mounted.destroy();
    };
  }, []);

  useEffect(() => {
    controller.current?.update(config);
  }, [config]);

  useImperativeHandle(ref, () => ({
    get chart() {
      return controller.current?.chart ?? null;
    },
    openTable(page) {
      controller.current?.chart?.openTable(page);
    },
    closeTable() {
      controller.current?.chart?.closeTable();
    },
    focusPoint(index) {
      controller.current?.chart?.focus(index);
    },
    resize(width, height) {
      controller.current?.resize(width, height);
    },
  }), []);

  const element = createElement("div", {
    ...attributes, ref: host, className, style, id, dir, role,
    // The browser may serialize the same markup differently.
    ...(markup && { dangerouslySetInnerHTML: markup, suppressHydrationWarning: true }),
  });
  // React keeps the host when the second child comes or goes: both forms have it first, without a key.
  return renderTooltip && tooltip
    ? createElement(Fragment, null, element, createPortal(renderTooltip(tooltip.hover), tooltip.element))
    : element;
}

/**
 * A chart of any type, in a `<div>` you size with `className` or `style`. Pass a module constant or a memoized list
 * as `features`: a new list mounts a new chart. Options the driver refuses go to `onError` and `onDiagnostic`, and
 * the last good chart stays.
 */
// forwardRef preserves the runtime component but erases the chart driver's type parameters.
export const AxyloChart = /* @__PURE__ */ forwardRef(renderChart) as unknown as {
  /** With the feature list's own type, `ref` and `onReady` also give what the features add, such as `chart.zoom`. */
  <
    Options,
    State,
    Point,
    Delta = never,
    const Features extends AxyloFeatures<NoInfer<Options>, NoInfer<Point>, NoInfer<Delta>> =
      AxyloFeatures<Options, Point, Delta>,
  >(
    props: AxyloChartProps<Options, State, Point, Delta, Features> & {
      readonly features: Features;
    } & RefAttributes<AxyloChartRef<Options, Point, Features>>,
  ): ReactElement;
  <Options, State, Point, Delta = never>(
    props: AxyloChartProps<Options, State, Point, Delta> & RefAttributes<AxyloChartRef<Options, Point>>,
  ): ReactElement;
};
