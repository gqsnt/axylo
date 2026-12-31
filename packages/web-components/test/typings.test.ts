import type {} from "@axylo/web-components/preact";
import type {} from "@axylo/web-components/react";
import type {} from "@axylo/web-components/solid";
import type { AxyloChartElement, AxyloChartEventMap } from "@axylo/web-components";
import type { BarPoint } from "axylo/charts/bar";
import type { ChartEvents, HoverReading } from "axylo/shell";
import type { JSX as PreactJSX } from "preact";
import type { JSX as ReactJSX } from "react";
import { expectTypeOf, test } from "vitest";

test("the DOM knows the element and its events", () => {
  expectTypeOf<HTMLElementTagNameMap["axylo-chart"]>().toEqualTypeOf<AxyloChartElement>();
  expectTypeOf<AxyloChartEventMap<BarPoint>["axylo-select"]["detail"]>().toEqualTypeOf<ChartEvents<BarPoint>["select"]>();
  expectTypeOf<AxyloChartEventMap<BarPoint>["axylo-hover"]["detail"]>().toEqualTypeOf<HoverReading<BarPoint> | null>();
  expectTypeOf<AxyloChartEventMap["axylo-ready"]["detail"]>().toEqualTypeOf<ChartEvents["ready"]>();
});

test("JSX accepts the element with its properties and events", () => {
  type React = ReactJSX.IntrinsicElements["axylo-chart"];
  type Preact = PreactJSX.IntrinsicElements["axylo-chart"];
  const props = { shadow: true, width: 640, "onaxylo-select": (_: CustomEvent) => {} };
  expectTypeOf(props).toExtend<React>();
  expectTypeOf(props).toExtend<Preact>();
  expectTypeOf<{ shadow: string }>().not.toExtend<React>();
  expectTypeOf<React>().toHaveProperty("options");
});
