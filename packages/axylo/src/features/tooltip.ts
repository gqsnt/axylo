// axylo/features/tooltip
import type {
  ChartGeometry,
  FeaturePlugin,
  HoverReading,
  KeyboardReading,
  LookupIndex,
  LookupMode,
  ShellEvent,
  TooltipRenderer,
} from "../shell/contracts.js";
import { adoptReadoutCss } from "../theme/feel-css.js";
import { createTooltip } from "./readout.js";

/**
 * Shows the reading under the pointer. A click or tap pins it; Escape closes it.
 *
 * Name the chart's point type to read it in the callbacks: `tooltip<LinePoint>({ text: (_, hover) => … })`.
 */
export function tooltip<Point = unknown>(
  opts?: TooltipOptions<Point>,
): FeaturePlugin<PointerHost<Point>, void, "tooltip"> {
  return createTooltip(opts as TooltipOptions, adoptReadoutCss);
}

/** Options of `tooltip()`. */
export interface TooltipOptions<Point = unknown> {
  /**
   * The tooltip's text; null closes it. Read the datum from `hover` (`hover.point`, `hover.sourceIndex`,
   * `hover.rows`): `index` is the chart's own reading order, which differs between chart types.
   * Defaults to the chart's reading of the datum, or of every series at the hovered x.
   */
  readonly text?: (index: number, hover: HoverReading<Point>) => string | null;
  /**
   * `false` draws no tooltip but keeps the `hover` events, guides and marks, for a tooltip of your own.
   * A function draws the contents into an unstyled element that Axylo positions. It runs again when the datum
   * or its data changes, and with null when the tooltip closes.
   */
  readonly render?: false | TooltipRenderer<Point>;
  /** Hits farther than this many pixels are ignored (default 40; unlimited in 'x' mode so sparse lines still read). */
  readonly radius?: number;
  /** Hit-test mode: 'auto' (default) resolves to host.defaultLookupMode ?? 'nearest'. */
  readonly mode?: "auto" | LookupMode;
}

/** The detail of a `hover` event. The event carries null when the pointer leaves. */
export type HoverDetail<Point = unknown> = HoverReading<Point>;

/** Structural host subset for pointer-driven features; installs on any chart's ShellHost. */
export interface PointerHost<Point = unknown> {
  readonly element: HTMLElement;
  readonly chart: {
    readonly ready: Promise<void>;
    readonly on?: (event: ShellEvent, listener: (detail: unknown) => void) => () => void;
    readonly readout?: () => KeyboardReading<Point> | null;
  };
  // Kept for source compatibility with hosts typed against earlier releases; the stage comes from the handle.
  options(): unknown;
  readonly svg?: SVGSVGElement;
  readonly figure?: HTMLElement;
  readonly overlay?: () => SVGGElement;
  readonly lookup?: () => LookupIndex | null;
  readonly defaultLookupMode?: LookupMode;
  readonly geometry?: () => ChartGeometry | null;
  readonly emit?: (event: "view" | "hover", detail: unknown) => void;
  renderTooltip?(element: HTMLElement, hover: HoverReading | null): void;
}
