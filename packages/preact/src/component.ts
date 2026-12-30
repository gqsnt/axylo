import {
  createAxyloController,
  type AxyloController,
  type AxyloControllerConfig,
  type AxyloFrameworkEvents,
} from "@axylo/framework-core";
import { h, type VNode } from "preact";
import { useEffect, useRef } from "preact/hooks";

export interface AxyloChartProps<Options, State, Point, Delta = never>
  extends AxyloControllerConfig<Options, State, Point, Delta> {
  readonly class?: string;
  readonly style?: string | Readonly<Record<string, string | number | null | undefined>>;
  readonly "aria-label"?: string;
  readonly id?: string;
  readonly onFocus?: AxyloFrameworkEvents["focus"];
  readonly onSelect?: AxyloFrameworkEvents["select"];
  readonly onHover?: AxyloFrameworkEvents["hover"];
  readonly onView?: AxyloFrameworkEvents["view"];
  readonly onDiagnostic?: AxyloFrameworkEvents["diagnostic"];
}

/** Returns the ref for a host whose children are owned by Axylo. */
export function useAxyloChart<Options, State, Point, Delta = never>(
  config: AxyloControllerConfig<Options, State, Point, Delta>,
): { current: HTMLDivElement | null } {
  const host = useRef<HTMLDivElement | null>(null);
  const mounted = useRef<{
    container: HTMLDivElement;
    controller: AxyloController<Options, Point>;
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

// Keep chart children out of Preact's reconciliation, including during hydration.
const chartContent = { __html: "" };

export function AxyloChart<Options, State, Point, Delta = never>({
  class: className, style, "aria-label": ariaLabel, id,
  events, onFocus, onSelect, onHover, onView, onDiagnostic,
  ...config
}: AxyloChartProps<Options, State, Point, Delta>): VNode<any> {
  const ref = useAxyloChart({
    ...config,
    events: {
      ...events,
      focus: onFocus ?? events?.focus,
      select: onSelect ?? events?.select,
      hover: onHover ?? events?.hover,
      view: onView ?? events?.view,
      diagnostic: onDiagnostic ?? events?.diagnostic,
    },
  });
  return h("div", {
    ref, class: className, style, "aria-label": ariaLabel, id, dangerouslySetInnerHTML: chartContent,
  });
}
