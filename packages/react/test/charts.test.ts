import {
  AxyloArea,
  AxyloBar,
  AxyloChart,
  AxyloGauge,
  AxyloHistogram,
  AxyloLine,
  AxyloPie,
  AxyloRadar,
  AxyloWaterfall,
  createReactChart,
  type AxyloChartRef,
} from "@axylo/react";
import * as reactBarrel from "@axylo/react";
import { pieDriver, type PieOptions, type PieSlice } from "axylo/charts/pie";
import { waterfallDriver, type WaterfallOptions, type WaterfallPoint } from "axylo/charts/waterfall";
import { areaDriver, type AreaOptions } from "axylo/charts/area";
import { barDriver, type BarOptions } from "axylo/charts/bar";
import { gaugeDriver, type GaugeOptions, type GaugePoint } from "axylo/charts/gauge";
import { histogramDriver, type HistogramOptions } from "axylo/charts/histogram";
import { lineDriver, type LineOptions, type LinePoint } from "axylo/charts/line";
import { radarDriver, type RadarOptions, type RadarPoint } from "axylo/charts/radar";
import type { Ref } from "react";
import { expect, expectTypeOf, test, vi } from "vitest";
import { AxyloGauge as GaugeWrapper, AxyloRadar as RadarWrapper } from "../src/charts.js";

vi.mock("react", () => ({
  forwardRef: (render: (props: object, ref: unknown) => unknown) =>
    ({ ref, ...props }: { ref?: unknown }) => render(props, ref),
  createElement: (type: unknown, props: object) => ({ type, props }),
}));
vi.mock("react-dom", () => ({ createPortal: vi.fn() }));

const lineOptions: LineOptions = {
  data: { x: [1, 2], series: [{ name: "A", values: [4, 7] }] },
};

test("createReactChart binds the driver and forwards chart props and ref", () => {
  const driver = { ...lineDriver, kind: "custom-line" };
  const Chart = createReactChart(driver);
  const ref = { current: null };
  const onReady = vi.fn();
  const props = { options: lineOptions, className: "plot", onReady, ref };
  const propsWithDriver = { ...props, driver: lineDriver };

  expect(Chart(propsWithDriver)).toEqual({ type: AxyloChart, props: { ...props, driver } });
  expectTypeOf<Parameters<typeof Chart>[0]>().not.toHaveProperty("driver");
  expectTypeOf<Parameters<typeof Chart>[0]["ref"]>()
    .toEqualTypeOf<Ref<AxyloChartRef<LineOptions, LinePoint>> | undefined>();
});

test("AxyloLine and AxyloBar bind their respective drivers", () => {
  const barOptions: BarOptions = {
    data: { categories: ["A", "B"], series: [{ name: "Values", values: [4, 7] }] },
  };

  expect(AxyloLine({ options: lineOptions })).toHaveProperty("props.driver", lineDriver);
  expect(AxyloBar({ options: barOptions })).toHaveProperty("props.driver", barDriver);
  expectTypeOf<Parameters<typeof AxyloLine>[0]["options"]>().toEqualTypeOf<LineOptions | null | undefined>();
  expectTypeOf<Parameters<typeof AxyloBar>[0]["options"]>().toEqualTypeOf<BarOptions | null | undefined>();
});

test("the public AxyloArea and AxyloHistogram wrappers bind their respective drivers", () => {
  const areaOptions: AreaOptions = {
    data: { x: [1, 2], series: [{ name: "Values", values: [4, 7] }] },
  };
  const histogramOptions: HistogramOptions = { values: [1, 2, 2, 3], bins: 2 };

  expect(AxyloArea({ options: areaOptions })).toHaveProperty("props.driver", areaDriver);
  expect(AxyloHistogram({ options: histogramOptions })).toHaveProperty("props.driver", histogramDriver);
  expectTypeOf<Parameters<typeof AxyloArea>[0]["options"]>().toEqualTypeOf<AreaOptions | null | undefined>();
  expectTypeOf<Parameters<typeof AxyloHistogram>[0]["options"]>().toEqualTypeOf<HistogramOptions | null | undefined>();
});

test("the public AxyloPie and AxyloWaterfall wrappers bind their respective drivers", () => {
  const pieOptions: PieOptions = {
    data: [{ label: "A", value: 4 }, { label: "B", value: 7 }],
  };
  const waterfallOptions: WaterfallOptions = {
    data: { categories: ["Start", "Change", "End"], values: [10, -3, 7], kinds: ["delta", "delta", "total"] },
  };

  expect(AxyloPie({ options: pieOptions })).toHaveProperty("props.driver", pieDriver);
  expect(AxyloWaterfall({ options: waterfallOptions })).toHaveProperty("props.driver", waterfallDriver);
  expectTypeOf<Parameters<typeof AxyloPie>[0]["options"]>().toEqualTypeOf<PieOptions | null | undefined>();
  expectTypeOf<Parameters<typeof AxyloWaterfall>[0]["options"]>().toEqualTypeOf<WaterfallOptions | null | undefined>();
  expectTypeOf<Parameters<typeof AxyloPie>[0]["ref"]>()
    .toEqualTypeOf<Ref<AxyloChartRef<PieOptions, PieSlice>> | undefined>();
  expectTypeOf<Parameters<typeof AxyloWaterfall>[0]["ref"]>()
    .toEqualTypeOf<Ref<AxyloChartRef<WaterfallOptions, WaterfallPoint>> | undefined>();
});

test("the barrel re-exports AxyloPie and AxyloWaterfall from the charts module", () => {
  expect(Object.keys(reactBarrel)).toEqual(expect.arrayContaining(["AxyloPie", "AxyloWaterfall"]));
  expect(reactBarrel.AxyloPie).toBe(AxyloPie);
  expect(reactBarrel.AxyloWaterfall).toBe(AxyloWaterfall);
  expect(typeof reactBarrel.AxyloPie).toBe("function");
  expect(typeof reactBarrel.AxyloWaterfall).toBe("function");
});

test("the public AxyloGauge and AxyloRadar wrappers bind their respective drivers", () => {
  const gaugeOptions: GaugeOptions = { value: 42, min: 0, max: 100 };
  const radarOptions: RadarOptions = {
    axes: ["A", "B", "C"],
    series: [{ name: "Values", values: [4, 7, 5] }],
  };

  expect(AxyloGauge({ options: gaugeOptions })).toHaveProperty("props.driver", gaugeDriver);
  expect(AxyloRadar({ options: radarOptions })).toHaveProperty("props.driver", radarDriver);
  expectTypeOf<Parameters<typeof AxyloGauge>[0]["options"]>().toEqualTypeOf<GaugeOptions | null | undefined>();
  expectTypeOf<Parameters<typeof AxyloRadar>[0]["options"]>().toEqualTypeOf<RadarOptions | null | undefined>();
  expectTypeOf<Parameters<typeof AxyloGauge>[0]["ref"]>()
    .toEqualTypeOf<Ref<AxyloChartRef<GaugeOptions, GaugePoint>> | undefined>();
  expectTypeOf<Parameters<typeof AxyloRadar>[0]["ref"]>()
    .toEqualTypeOf<Ref<AxyloChartRef<RadarOptions, RadarPoint>> | undefined>();
});

test("the barrel re-exports AxyloGauge and AxyloRadar from the charts module", () => {
  expect(reactBarrel.AxyloGauge).toBe(GaugeWrapper);
  expect(reactBarrel.AxyloRadar).toBe(RadarWrapper);
});
