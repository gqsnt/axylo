// Types only: `import type {} from "@axylo/web-components/solid"` types <axylo-chart> in Solid 1's JSX.
import type {} from 'solid-js';
import type { AxyloChartElement, AxyloChartElementProps, AxyloChartEventMap } from './element.js';

/** Solid 1 sets properties on custom elements and takes their events as `on:axylo-select`. */
export type AxyloChartJsxProps =
  & AxyloChartElementProps
  & { readonly [Type in keyof AxyloChartEventMap as `on:${Type}`]?: (event: AxyloChartEventMap[Type]) => void }
  & { readonly [attribute: `data-${string}` | `aria-${string}`]: string | number | boolean | undefined }
  & {
    readonly id?: string;
    readonly class?: string;
    readonly style?: string | Readonly<Record<string, string | number | undefined>>;
    readonly ref?: AxyloChartElement | ((element: AxyloChartElement) => void);
  };

declare module 'solid-js' {
  namespace JSX {
    interface IntrinsicElements {
      'axylo-chart': AxyloChartJsxProps;
    }
  }
}
