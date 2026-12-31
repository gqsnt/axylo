import {
  AxyloArea,
  AxyloBar,
  AxyloDonut,
  AxyloGauge,
  AxyloHistogram,
  AxyloLine,
  AxyloPie,
  AxyloRadar,
  AxyloScatter,
  AxyloWaterfall,
  createVueChart,
  type AxyloVueChart,
} from "@axylo/vue";
import * as vueBarrel from "@axylo/vue";
import { pieDriver } from "axylo/charts/pie";
import { waterfallDriver } from "axylo/charts/waterfall";
import * as vueCharts from "../src/charts.js";
import { areaDriver } from "axylo/charts/area";
import { barDriver } from "axylo/charts/bar";
import { donutDriver } from "axylo/charts/donut";
import { gaugeDriver } from "axylo/charts/gauge";
import { histogramDriver } from "axylo/charts/histogram";
import { lineDriver } from "axylo/charts/line";
import { radarDriver } from "axylo/charts/radar";
import { scatterDriver } from "axylo/charts/scatter";
import { beforeEach, expect, test, vi } from "vitest";

const { mountChart, update, onMounted, watch } = vi.hoisted(() => ({
  mountChart: vi.fn(),
  update: vi.fn(),
  onMounted: vi.fn<(callback: () => void) => void>(),
  watch: vi.fn<(source: () => unknown, callback: (config: unknown) => void) => void>(),
}));

vi.mock("vue", () => ({
  getCurrentInstance: () => null,
  onActivated: () => {},
  defineComponent: (options: object) => options,
  h: (type: string, props: object) => ({ type, props }),
  onMounted,
  onBeforeUnmount: vi.fn(),
  shallowRef: (value: unknown) => ({ value }),
  watch,
}));

vi.mock("@axylo/framework-core", () => ({
  createAxyloController: mountChart,
  tooltipSlot: vi.fn(),
}));

beforeEach(() => {
  vi.clearAllMocks();
  mountChart.mockReturnValue({ update });
});

/** The mocked defineComponent returns the options object. */
interface Definition<Options> {
  name: string;
  props: Record<string, { required?: boolean }>;
  setup(props: { options: Options; size?: object }, context: object): () => { props: Record<string, unknown> | null };
}
const definition = <Options, Point, Delta>(component: AxyloVueChart<Options, Point, Delta>) =>
  component as unknown as Definition<Options>;

const context = { emit: vi.fn(), expose: vi.fn() };
const series = [{ name: "A", values: [4, 7] }];
const lineOptions = { data: { x: [1, 2], series } };
const host = {};

function mount(render: () => { props: Record<string, unknown> | null }) {
  const ref = render().props!.ref as { value: unknown };
  ref.value = host;
  onMounted.mock.calls[0]![0]();
}

test("createVueChart binds the driver on mount and keeps reading updated props", () => {
  const driver = { ...lineDriver, kind: "custom" };
  const Chart = definition(createVueChart(driver));
  const props = { options: lineOptions, size: { width: 640, height: 360 } };

  expect(Chart.props).not.toHaveProperty("driver");
  expect(Chart.props.options!.required).toBe(true);
  mount(Chart.setup(props, context));
  expect(mountChart).toHaveBeenCalledWith(host, expect.objectContaining(props));
  expect(mountChart.mock.calls[0]![1].driver).toBe(driver);

  props.options = { data: { x: [3, 4], series } };
  props.size = { width: 480, height: 280 };
  const [readConfig, applyConfig] = watch.mock.calls[0]!;
  applyConfig(readConfig());
  expect(update).toHaveBeenCalledWith(expect.objectContaining(props));
  expect(update.mock.calls[0]![0].driver).toBe(driver);
});

test.each([
  [lineDriver, () => definition(AxyloLine).setup({ options: lineOptions }, context)],
  [barDriver, () => definition(AxyloBar).setup({ options: { categories: ["A", "B"], series } }, context)],
  [scatterDriver, () => definition(AxyloScatter).setup({ options: { series: [{ x: [1, 2], y: [4, 7] }] } }, context)],
  [donutDriver, () => definition(AxyloDonut).setup({ options: { data: [{ label: "A", value: 4 }] } }, context)],
  [areaDriver, () => definition(AxyloArea).setup({ options: { ...lineOptions, stacked: true } }, context)],
  [histogramDriver, () => definition(AxyloHistogram).setup({ options: { values: [1, 2, 2, 3], bins: 3 } }, context)],
  [pieDriver, () => definition(AxyloPie).setup({ options: { data: [{ label: "A", value: 4 }] } }, context)],
  [
    waterfallDriver,
    () => definition(AxyloWaterfall).setup({ options: { categories: ["A", "B"], values: [4, -2] } }, context),
  ],
  [gaugeDriver, () => definition(AxyloGauge).setup({ options: { value: 42, max: 100 } }, context)],
  [
    radarDriver,
    () => definition(AxyloRadar).setup({ options: { axes: ["A", "B", "C"], series: [{ values: [4, 7, 2] }] } }, context),
  ],
] as const)("$kind wrapper mounts its chart driver", (driver, setup) => {
  mount(setup());
  expect(mountChart.mock.calls[0]![1].driver).toBe(driver);
});

test("pie and waterfall wrappers are named and re-exported from the barrel", () => {
  expect(definition(AxyloPie).name).toBe("AxyloPie");
  expect(definition(AxyloWaterfall).name).toBe("AxyloWaterfall");
  expect(vueBarrel.AxyloPie).toBe(vueCharts.AxyloPie);
  expect(vueBarrel.AxyloWaterfall).toBe(vueCharts.AxyloWaterfall);
});

test("gauge and radar wrappers are named and re-exported from the barrel", () => {
  expect(definition(AxyloGauge).name).toBe("AxyloGauge");
  expect(definition(AxyloRadar).name).toBe("AxyloRadar");
  expect(vueBarrel.AxyloGauge).toBe(vueCharts.AxyloGauge);
  expect(vueBarrel.AxyloRadar).toBe(vueCharts.AxyloRadar);
});
