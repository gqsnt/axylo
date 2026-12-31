import { type LineOptions, type LinePoint } from "axylo";
import type { ChartEvents, MountOptions, ShellChartBase, ShellEvent } from "axylo/shell";
import * as framework from "@axylo/framework-core";
import {
  type AxyloChartHandle,
  type AxyloController,
  type AxyloControllerConfig,
  type AxyloFrameworkEvents,
  type AxyloFrameworkProps,
} from "@axylo/framework-core";
import { expect, expectTypeOf, test } from "vitest";
import * as controller from "../src/controller.js";

test("only exports the controller at runtime", () => {
  expect(Object.keys(framework)).toEqual(["createAxyloController"]);
  expect(framework.createAxyloController).toBe(controller.createAxyloController);
});

test("exposes the public framework types", () => {
  expectTypeOf<AxyloChartHandle<LineOptions, LinePoint>>()
    .toEqualTypeOf<ShellChartBase<LineOptions, LinePoint>>();
  expectTypeOf<AxyloController<LineOptions, LinePoint>>()
    .toEqualTypeOf<controller.AxyloController<LineOptions, LinePoint>>();
  expectTypeOf<AxyloFrameworkEvents>()
    .toEqualTypeOf<{ [Event in ShellEvent]?: (detail: ChartEvents[Event]) => void }>();
  expectTypeOf<AxyloFrameworkProps<LineOptions, unknown, LinePoint>>()
    .toExtend<MountOptions<LineOptions>>();
  expectTypeOf<AxyloControllerConfig<LineOptions, unknown, LinePoint>>()
    .toEqualTypeOf<controller.AxyloControllerConfig<LineOptions, unknown, LinePoint>>();
});
