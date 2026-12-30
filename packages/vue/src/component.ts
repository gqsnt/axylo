import {
  defineComponent,
  h,
  onBeforeUnmount,
  onMounted,
  shallowRef,
  watch,
  type PropType,
  type SetupContext,
} from "vue";
import {
  createAxyloController,
  type AxyloController,
  type AxyloControllerConfig,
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

export const chartEmits = ["focus", "select", "hover", "view", "diagnostic", "ready"] as const;

/** The setup function of every chart component. It reads through `props` so Vue tracks replacements. */
export function setupChart(
  props: ChartProps,
  { emit, expose }: Pick<SetupContext<(typeof chartEmits)[number][]>, "emit" | "expose">,
) {
  const host = shallowRef<HTMLElement | null>(null);
  let controller: AxyloController<any, any> | undefined;

  const events: ChartConfig["events"] = {
    focus: (detail) => emit("focus", detail),
    select: (detail) => emit("select", detail),
    hover: (detail) => emit("hover", detail),
    view: (detail) => emit("view", detail),
    diagnostic: (detail) => emit("diagnostic", detail),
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
    };
  };

  onMounted(() => {
    if (host.value) controller = createAxyloController(host.value, readConfig());
  });
  watch(readConfig, (config) => controller?.update(config));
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

  return () => h("div", { ref: host });
}

export const AxyloChart = /* @__PURE__ */ defineComponent({
  name: "AxyloChart",
  props: {
    driver: { type: Object as PropType<ChartProps["driver"]>, required: true },
    ...chartProps,
  },
  emits: [...chartEmits],
  setup: (props, context) => setupChart(props as ChartProps, context),
}) as unknown as AxyloVueComponent;
