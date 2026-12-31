import { AxyloArea, AxyloHistogram, AxyloPie, AxyloWaterfall } from "@axylo/preact";
import { areaDriver } from "axylo/charts/area";
import { barDriver } from "axylo/charts/bar";
import { donutDriver } from "axylo/charts/donut";
import { histogramDriver } from "axylo/charts/histogram";
import { lineDriver } from "axylo/charts/line";
import { pieDriver } from "axylo/charts/pie";
import { scatterDriver } from "axylo/charts/scatter";
import { waterfallDriver } from "axylo/charts/waterfall";
import { expect, test, vi } from "vitest";
import {
  AxyloArea as AreaChartExport,
  AxyloBar,
  AxyloDonut,
  AxyloHistogram as HistogramChartExport,
  AxyloLine,
  AxyloPie as PieChartExport,
  AxyloScatter,
  AxyloWaterfall as WaterfallChartExport,
  createPreactChart,
} from "../src/charts.js";
import { AxyloChart } from "../src/component.js";

vi.mock("../src/component.js", () => ({
  AxyloChart: vi.fn(() => ({ type: "div", props: {}, key: null })),
}));

const props = {
  options: { data: { x: [1, 2], series: [{ name: "A", values: [4, 7] }] } },
  size: { width: 640, height: 360 },
  class: "plot",
  onReady: vi.fn(),
};

test("createPreactChart forwards props and fixes the driver for the component", () => {
  const driver = { ...lineDriver };
  const Chart = createPreactChart(driver);
  const propsWithDriver = { ...props, driver: barDriver };
  const rendered = Chart(propsWithDriver);

  expect(AxyloChart).toHaveBeenLastCalledWith({ ...props, driver });
  expect(vi.mocked(AxyloChart).mock.lastCall?.[0].driver).toBe(driver);
  expect(rendered).toBe(vi.mocked(AxyloChart).mock.results.at(-1)?.value);
});

test("line and bar wrappers bind their corresponding drivers", () => {
  AxyloLine(props);
  expect(vi.mocked(AxyloChart).mock.lastCall?.[0].driver).toBe(lineDriver);

  AxyloBar(props);
  expect(vi.mocked(AxyloChart).mock.lastCall?.[0].driver).toBe(barDriver);
});

test("scatter and donut wrappers bind their corresponding drivers", () => {
  AxyloScatter({ ...props, options: { series: [] } });
  expect(vi.mocked(AxyloChart).mock.lastCall?.[0].driver).toBe(scatterDriver);

  AxyloDonut({ ...props, options: { data: [] } });
  expect(vi.mocked(AxyloChart).mock.lastCall?.[0].driver).toBe(donutDriver);
});

test("re-exports area and histogram components from the package barrel", () => {
  expect(AxyloArea).toBe(AreaChartExport);
  expect(AxyloHistogram).toBe(HistogramChartExport);
});

test("area and histogram wrappers bind their corresponding drivers", () => {
  AxyloArea({ ...props, options: { data: props.options.data, mode: "stacked" } });
  expect(vi.mocked(AxyloChart).mock.lastCall?.[0].driver).toBe(areaDriver);

  AxyloHistogram({ ...props, options: { values: [1, 2, 2, 3], bins: 2 } });
  expect(vi.mocked(AxyloChart).mock.lastCall?.[0].driver).toBe(histogramDriver);
});

test("re-exports pie and waterfall components from the package barrel", () => {
  expect(AxyloPie).toBe(PieChartExport);
  expect(AxyloWaterfall).toBe(WaterfallChartExport);
});

test("pie and waterfall wrappers bind their corresponding drivers", () => {
  const pieOptions = { data: [{ label: "A", value: 3 }] };
  AxyloPie({ ...props, options: pieOptions, driver: barDriver } as never);
  expect(vi.mocked(AxyloChart).mock.lastCall?.[0].driver).toBe(pieDriver);
  expect(vi.mocked(AxyloChart).mock.lastCall?.[0].options).toBe(pieOptions);

  const waterfallOptions = { categories: ["A", "B"], values: [4, -2] };
  AxyloWaterfall({ ...props, options: waterfallOptions });
  expect(vi.mocked(AxyloChart).mock.lastCall?.[0].driver).toBe(waterfallDriver);
  expect(vi.mocked(AxyloChart).mock.lastCall?.[0].options).toBe(waterfallOptions);
});
