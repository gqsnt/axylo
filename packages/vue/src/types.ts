import type {
  AxyloChartHandle,
  AxyloControllerConfig,
  AxyloFrameworkEvents,
  HoverReading,
} from "@axylo/framework-core";
import type { ComponentPublicInstance } from "vue";

export type AxyloChartProps<Options, State, Point, Delta = never> = Omit<
  AxyloControllerConfig<Options, State, Point, Delta>,
  "sink" | "events" | "onReady" | "onError" | "renderTooltip"
>;

/** Props of a component whose chart driver is already bound. */
export type AxyloVueChartProps<Options, Point, Delta = never> = Omit<
  AxyloChartProps<Options, unknown, Point, Delta>,
  "driver"
>;

/** The events of every chart component, as listener props. */
export interface AxyloChartListeners<Options, Point> {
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
  /** Options or features were refused. The last good chart stays. */
  readonly onError?: (error: Error) => void;
  /** After the first paint of each mounted chart. */
  readonly onReady?: (chart: AxyloChartHandle<Options, Point>) => void;
}

/** Slots of every chart component. */
export interface AxyloChartSlots<Point> {
  /** The tooltip's contents. Needs `tooltip()` or `interactive()` in `features`. */
  tooltip?(props: { readonly hover: HoverReading<Point> }): any;
}

/** What a template ref to a chart component exposes. */
export interface AxyloChartExposed<Options, Point> {
  getChart(): AxyloChartHandle<Options, Point> | null;
  openTable(page?: number): void;
  closeTable(): void;
  focusPoint(index?: number): void;
  resize(width?: number, height?: number): void;
}

export type AxyloChartInstance<Props, Options, Point> =
  & ComponentPublicInstance<Props & AxyloChartListeners<Options, Point>>
  & AxyloChartExposed<Options, Point>
  & { readonly $slots: AxyloChartSlots<Point> };

/** A chart component with its driver bound, such as AxyloLine. */
export interface AxyloVueChart<Options, Point, Delta = never> {
  new (...args: any[]): AxyloChartInstance<AxyloVueChartProps<Options, Point, Delta>, Options, Point>;
}

/** The generic chart component: its options follow from the `driver` prop. */
export interface AxyloVueComponent {
  new <Options, State, Point, Delta = never>(
    props: AxyloChartProps<Options, State, Point, Delta> & AxyloChartListeners<Options, Point>,
    ...args: any[]
  ): AxyloChartInstance<AxyloChartProps<Options, State, Point, Delta>, Options, Point>;
}
