// Types only: `import type {} from "@axylo/web-components/preact"` types <axylo-chart> in Preact's JSX.
import type { HTMLAttributes } from 'preact';
import type { AxyloChartElement, AxyloChartElementProps, AxyloChartEventMap } from './element.js';

/** Preact sets the properties and adds each `on…` prop as a listener for the event named after it. */
export type AxyloChartJsxProps =
  & Omit<HTMLAttributes<AxyloChartElement>, keyof AxyloChartElementProps>
  & AxyloChartElementProps
  & { readonly [Type in keyof AxyloChartEventMap as `on${Type}`]?: (event: AxyloChartEventMap[Type]) => void };

declare module 'preact' {
  namespace JSX {
    interface IntrinsicElements {
      'axylo-chart': AxyloChartJsxProps;
    }
  }
}
