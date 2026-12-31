import type { HoverReading, TooltipRenderer } from "axylo/shell";

/** An open tooltip: where a framework renders its contents, and what they are about. */
export interface OpenTooltip<Point> {
  readonly element: HTMLElement;
  readonly hover: HoverReading<Point>;
}

/**
 * Hands each open tooltip to a framework's own renderer. The contents get an element of their own, so that Axylo
 * emptying the tooltip never removes nodes the framework still tracks.
 */
export function tooltipSlot<Point>(show: (tooltip: OpenTooltip<Point> | null) => void): TooltipRenderer<Point> {
  let slot: HTMLElement | undefined;
  return (element, hover) => {
    if (!hover) {
      show(null);
      return;
    }
    if (slot?.parentNode !== element) element.replaceChildren((slot = element.ownerDocument.createElement("div")));
    show({ element: slot!, hover });
  };
}
