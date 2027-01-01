// Types only: `import type {} from "@axylo/web-components/react"` types <axylo-chart> in React's JSX.
import type { DetailedHTMLProps, HTMLAttributes } from 'react';
import type { AxyloChartElement, AxyloChartElementProps, AxyloChartEventMap } from './element.js';

/** React 19 sets the properties and adds each `on…` prop as a listener for the event named after it. */
export type AxyloChartJsxProps =
  & DetailedHTMLProps<HTMLAttributes<AxyloChartElement>, AxyloChartElement>
  & AxyloChartElementProps
  & { readonly [Type in keyof AxyloChartEventMap as `on${Type}`]?: (event: AxyloChartEventMap[Type]) => void };

declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      'axylo-chart': AxyloChartJsxProps;
    }
  }
}
