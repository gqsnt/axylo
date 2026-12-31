import * as solidBarrel from "@axylo/solid";
import {
  AxyloArea,
  AxyloBar,
  AxyloChart,
  AxyloDonut,
  AxyloHistogram,
  AxyloLine,
  AxyloPie,
  AxyloScatter,
  AxyloWaterfall,
  createSolidChart,
  type SolidChartProps,
} from "@axylo/solid";
import { areaDriver, type AreaOptions } from "axylo/charts/area";
import { barDriver, type BarOptions } from "axylo/charts/bar";
import { donutDriver, type DonutOptions } from "axylo/charts/donut";
import { histogramDriver, type HistogramOptions } from "axylo/charts/histogram";
import * as chartsModule from "../src/charts.js";
import { lineDriver, type LineOptions, type LinePoint, type LineStreamDelta } from "axylo/charts/line";
import { pieDriver, type PieOptions, type PieSlice } from "axylo/charts/pie";
import { scatterDriver, type ScatterOptions } from "axylo/charts/scatter";
import { waterfallDriver, type WaterfallOptions, type WaterfallPoint } from "axylo/charts/waterfall";
import { build } from "esbuild";
import { fileURLToPath } from "node:url";
import { expect, expectTypeOf, test, vi } from "vitest";

vi.mock("../src/component.js", () => ({
  AxyloChart: vi.fn(() => ({ tagName: "DIV" })),
  createAxyloChart: vi.fn(),
}));

const lineOptions: LineOptions = {
  data: { x: [1, 2], series: [{ name: "A", values: [4, 7] }] },
};

test("createSolidChart forwards props and fixes the driver for the component", () => {
  const driver = { ...lineDriver };
  const Chart = createSolidChart(driver);
  const props: SolidChartProps<LineOptions, LinePoint, LineStreamDelta> = {
    options: lineOptions,
    size: { width: 640, height: 360 },
    hydrate: true,
    onReady: vi.fn(),
  };
  const propsWithDriver = { ...props, driver: lineDriver };
  const rendered = Chart(propsWithDriver);

  expect(AxyloChart).toHaveBeenLastCalledWith({ ...props, driver });
  expect(vi.mocked(AxyloChart).mock.lastCall?.[0].driver).toBe(driver);
  expect(rendered).toBe(vi.mocked(AxyloChart).mock.results.at(-1)?.value);
  expectTypeOf(Chart).parameter(0)
    .toEqualTypeOf<SolidChartProps<LineOptions, LinePoint, LineStreamDelta>>();
  expectTypeOf(Chart).parameter(0).not.toHaveProperty("driver");
  expectTypeOf(Chart).returns.toEqualTypeOf<HTMLDivElement>();
});

test("AxyloLine forwards getter-backed options for each config snapshot", () => {
  let options = lineOptions;
  const getOptions = vi.fn(() => options);
  AxyloLine({
    get options() {
      return getOptions();
    },
  });
  const forwarded = vi.mocked(AxyloChart).mock.lastCall?.[0];

  expect(getOptions).not.toHaveBeenCalled();
  expect({ ...forwarded }.options).toBe(lineOptions);

  options = { data: { x: [3], series: [{ name: "A", values: [9] }] } };
  expect({ ...forwarded }.options).toBe(options);
});

test("the public wrappers bind their corresponding drivers and option types", () => {
  AxyloLine({ options: lineOptions });
  expect(vi.mocked(AxyloChart).mock.lastCall?.[0].driver).toBe(lineDriver);

  AxyloBar({ options: { data: { categories: ["A"], series: [{ name: "Values", values: [4] }] } } });
  expect(vi.mocked(AxyloChart).mock.lastCall?.[0].driver).toBe(barDriver);

  AxyloScatter({ options: { series: [] } });
  expect(vi.mocked(AxyloChart).mock.lastCall?.[0].driver).toBe(scatterDriver);

  AxyloDonut({ options: { data: [] } });
  expect(vi.mocked(AxyloChart).mock.lastCall?.[0].driver).toBe(donutDriver);

  expectTypeOf(AxyloLine).parameter(0).toHaveProperty("options").toEqualTypeOf<LineOptions | null | undefined>();
  expectTypeOf(AxyloBar).parameter(0).toHaveProperty("options").toEqualTypeOf<BarOptions | null | undefined>();
  expectTypeOf(AxyloScatter).parameter(0).toHaveProperty("options").toEqualTypeOf<ScatterOptions | null | undefined>();
  expectTypeOf(AxyloDonut).parameter(0).toHaveProperty("options").toEqualTypeOf<DonutOptions | null | undefined>();
});

test("AxyloArea and AxyloHistogram bind their drivers and option types", () => {
  const areaProps = { options: { data: { x: [1, 2], series: [{ name: "A", values: [4, 7] }] } } };
  const areaRendered = AxyloArea(areaProps);
  expect(AxyloChart).toHaveBeenLastCalledWith({ ...areaProps, driver: areaDriver });
  expect(vi.mocked(AxyloChart).mock.lastCall?.[0].driver).toBe(areaDriver);
  expect(areaRendered).toBe(vi.mocked(AxyloChart).mock.results.at(-1)?.value);

  const histogramProps = { options: { values: [1, 2, 2, 3] } };
  const histogramRendered = AxyloHistogram(histogramProps);
  expect(AxyloChart).toHaveBeenLastCalledWith({ ...histogramProps, driver: histogramDriver });
  expect(vi.mocked(AxyloChart).mock.lastCall?.[0].driver).toBe(histogramDriver);
  expect(histogramRendered).toBe(vi.mocked(AxyloChart).mock.results.at(-1)?.value);

  expectTypeOf(AxyloArea).parameter(0).toHaveProperty("options").toEqualTypeOf<AreaOptions | null | undefined>();
  expectTypeOf(AxyloHistogram).parameter(0).toHaveProperty("options").toEqualTypeOf<HistogramOptions | null | undefined>();
  expectTypeOf(AxyloArea).parameter(0).not.toHaveProperty("driver");
  expectTypeOf(AxyloHistogram).parameter(0).not.toHaveProperty("driver");
});

test("the barrel re-exports AxyloArea and AxyloHistogram from the charts module", () => {
  expect(solidBarrel.AxyloArea).toBe(chartsModule.AxyloArea);
  expect(solidBarrel.AxyloHistogram).toBe(chartsModule.AxyloHistogram);
  expect(typeof solidBarrel.AxyloArea).toBe("function");
  expect(typeof solidBarrel.AxyloHistogram).toBe("function");
});

test("AxyloPie and AxyloWaterfall bind their drivers and infer their props", () => {
  const pieOptions = { data: [{ label: "A", value: 3 }] };
  AxyloPie({ options: pieOptions });
  expect(vi.mocked(AxyloChart).mock.lastCall?.[0].driver).toBe(pieDriver);
  expect(vi.mocked(AxyloChart).mock.lastCall?.[0].options).toBe(pieOptions);

  const waterfallOptions = { categories: ["A", "B"], values: [4, -2] };
  AxyloWaterfall({ options: waterfallOptions });
  expect(vi.mocked(AxyloChart).mock.lastCall?.[0].driver).toBe(waterfallDriver);
  expect(vi.mocked(AxyloChart).mock.lastCall?.[0].options).toBe(waterfallOptions);

  expectTypeOf(AxyloPie).parameter(0).toEqualTypeOf<SolidChartProps<PieOptions, PieSlice>>();
  expectTypeOf(AxyloWaterfall).parameter(0)
    .toEqualTypeOf<SolidChartProps<WaterfallOptions, WaterfallPoint>>();
});

test("the barrel re-exports AxyloPie and AxyloWaterfall from the charts module", () => {
  expect(AxyloPie).toBe(chartsModule.AxyloPie);
  expect(AxyloWaterfall).toBe(chartsModule.AxyloWaterfall);
});

function bundleSolid(contents: string, condition: string) {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  return build({
    absWorkingDir: root,
    stdin: { contents, resolveDir: root },
    tsconfig: "tsconfig.base.json",
    define: { __DEV__: String(condition === "development") },
    conditions: [condition],
    external: ["solid-js"],
    bundle: true,
    minify: true,
    format: "esm",
    target: "es2022",
    write: false,
    metafile: true,
    logLevel: "silent",
  });
}

test.each(["production", "development"])(
  "a %s bare import bundles to zero bytes",
  async (condition) => {
    const { outputFiles } = await bundleSolid('import "@axylo/solid";', condition);
    expect(outputFiles[0]!.contents).toHaveLength(0);
  },
);

test("importing only AxyloLine drops the other chart drivers", async () => {
  const { metafile } = await bundleSolid('export { AxyloLine } from "@axylo/solid";', "production");
  const { inputs } = Object.values(metafile.outputs)[0]!;

  expect(inputs["packages/axylo/src/charts/line.ts"]?.bytesInOutput).toBeGreaterThan(0);
  for (const chart of ["bar", "scatter", "donut", "area", "histogram", "pie", "waterfall"]) {
    expect(inputs[`packages/axylo/src/charts/${chart}.ts`]?.bytesInOutput ?? 0).toBe(0);
  }
});

test.each([
  ["AxyloArea", "area"],
  ["AxyloHistogram", "histogram"],
])("importing only %s drops the other chart drivers", async (name, own) => {
  const { metafile } = await bundleSolid(`export { ${name} } from "@axylo/solid";`, "production");
  const { inputs } = Object.values(metafile.outputs)[0]!;

  expect(inputs[`packages/axylo/src/charts/${own}.ts`]?.bytesInOutput).toBeGreaterThan(0);
  for (const chart of ["line", "bar", "scatter", "donut", "area", "histogram"].filter((c) => c !== own)) {
    expect(inputs[`packages/axylo/src/charts/${chart}.ts`]?.bytesInOutput ?? 0).toBe(0);
  }
});
