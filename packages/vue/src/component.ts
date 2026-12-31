import {
  defineComponent,
  getCurrentInstance,
  h,
  onActivated,
  onBeforeUnmount,
  onMounted,
  shallowRef,
  Teleport,
  watch,
  type PropType,
  type SetupContext,
} from "vue";
import {
  createAxyloController,
  type TooltipRenderer,
  type AxyloController,
  type AxyloControllerConfig,
  type OpenTooltip,
} from "@axylo/framework-core";
import type { AxyloChartProps, AxyloVueComponent } from "./types.js";

// Each driver supplies its own option, state, point, and delta types at runtime.
type ChartConfig = AxyloControllerConfig<any, any, any, any>;
type ChartProps = AxyloChartProps<any, any, any, any>;

export const chartProps = {
  options: { type: null as unknown as PropType<any>, required: true },
  features: { type: Array as PropType<ChartProps["features"]> },
  theme: { type: Object as PropType<ChartProps["theme"]> },
  focusable: { type: Boolean, default: undefined },
  size: { type: Object as PropType<ChartProps["size"]> },
  hydrate: { type: Boolean, default: undefined },
} as const;

export const chartEmits = ["focus", "select", "hover", "view", "diagnostic", "ready", "error"] as const;

/** @internal The setup function of every chart component. It reads through `props` so Vue tracks replacements. */
export function setupChart(
  props: ChartProps,
  { emit, expose, slots }: Pick<SetupContext<(typeof chartEmits)[number][]>, "emit" | "expose"> &
    Partial<Pick<SetupContext, "slots">>,
) {
  const host = shallowRef<HTMLElement | null>(null);
  let controller: AxyloController<any, any> | undefined;

  // Vue keeps no list of listeners. Without one for errors, the controller writes them to the console.
  const instance = getCurrentInstance();
  const listens = (prop: string) => {
    const given = instance?.vnode.props;
    return !instance || !!(given?.[prop] || given?.[`${prop}Once`]);
  };
  const tooltip = shallowRef<OpenTooltip<any> | null>(null);
  const drawTooltip: TooltipRenderer<any> = (element, hover) => { tooltip.value = hover && { element, hover }; };
  const events: ChartConfig["events"] = {
    focus: (detail) => emit("focus", detail),
    select: (detail) => emit("select", detail),
    hover: (detail) => emit("hover", detail),
    view: (detail) => emit("view", detail),
    get diagnostic() {
      return listens("onDiagnostic") ? (detail: unknown) => emit("diagnostic", detail) : undefined;
    },
  };
  const onReady: ChartConfig["onReady"] = (chart) => emit("ready", chart);
  const readConfig = (): ChartConfig => {
    const { driver, options, features, theme, focusable, size, hydrate } = props;
    return {
      driver,
      options,
      features,
      theme,
      focusable,
      size: size && { width: size.width, height: size.height },
      hydrate,
      events,
      onReady,
      get onError() {
        return listens("onError") ? (error: Error) => emit("error", error) : undefined;
      },
      renderTooltip: slots?.tooltip && drawTooltip,
    };
  };

  onMounted(() => {
    if (host.value) controller = createAxyloController(host.value, readConfig());
  });
  watch(readConfig, (config) => controller?.update(config));
  // KeepAlive takes the chart out of the document, which ends it. Mount again before the page paints.
  onActivated(() => controller?.update(readConfig()));
  onBeforeUnmount(() => {
    const mounted = controller;
    controller = undefined;
    mounted?.destroy();
  });

  expose({
    getChart: () => controller?.chart ?? null,
    openTable: (page?: number) => controller?.chart?.openTable(page),
    closeTable: () => controller?.chart?.closeTable(),
    focusPoint: (index?: number) => controller?.chart?.focus(index),
    resize: (width?: number, height?: number) => controller?.resize(width, height),
  });

  // Teleport leaves only empty text nodes in the host, beside the figure Axylo owns.
  return () => {
    const open = tooltip.value;
    return h("div", { ref: host }, open && slots?.tooltip
      ? [h(Teleport, { to: open.element }, slots.tooltip({ hover: open.hover }))]
      : undefined);
  };
}

/**
 * A chart of any type, in a `<div>` you size with `class` or `style`. Pass a constant list as `features`: a new list
 * mounts a new chart. Options the driver refuses are emitted as `error` and `diagnostic`, and the last good chart
 * stays. The `tooltip` slot draws the tooltip's contents from `hover`.
 */
export const AxyloChart = /* @__PURE__ */ defineComponent({
  name: "AxyloChart",
  props: {
    driver: { type: Object as PropType<ChartProps["driver"]>, required: true },
    ...chartProps,
  },
  emits: [...chartEmits],
  setup: (props, context) => setupChart(props as ChartProps, context),
}) as unknown as AxyloVueComponent;
