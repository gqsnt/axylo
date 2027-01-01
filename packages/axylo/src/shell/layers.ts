/**
 * The children of a cartesian chart's `<svg>`, in paint order. The line, bar, area, candlestick and combined
 * charts share this frame; what they draw above the series (volume, overlays) follows it. Other drivers lay
 * out their `<svg>` differently.
 */
export const DEFS_LAYER = 0;
export const GRID_LAYER = 1;
export const X_AXIS_LAYER = 2;
export const Y_AXIS_LAYER = 3;
export const SERIES_LAYER = 4;
/** The first child above the frame. */
export const FRAME_LAYERS = 5;

/** A layer of the shared cartesian frame, or undefined before the first paint. */
export const frameLayer = (svg: Element, layer: number): Element | undefined => svg.children[layer];
