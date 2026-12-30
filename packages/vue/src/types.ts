import type { AxyloChartHandle, AxyloControllerConfig } from "@axylo/framework-core";
import type { ComponentPublicInstance } from "vue";

export type AxyloChartProps<Options, State, Point, Delta = never> = Omit<
  AxyloControllerConfig<Options, State, Point, Delta>,
  "sink" | "events" | "onReady"
>;

/** Props of a component whose chart driver is already bound. */
export type AxyloVueChartProps<Options, Point, Delta = never> = Omit<
  AxyloChartProps<Options, unknown, Point, Delta>,
  "driver"
>;

/** The events of every chart component, as listener props. */
export interface AxyloChartListeners<Options, Point> {
  readonly onFocus?: (detail: unknown) => void;
  readonly onSelect?: (detail: unknown) => void;
  readonly onHover?: (detail: unknown) => void;
  readonly onView?: (detail: unknown) => void;
  readonly onDiagnostic?: (detail: unknown) => void;
  readonly onReady?: (chart: AxyloChartHandle<Options, Point>) => void;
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
  & AxyloChartExposed<Options, Point>;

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
