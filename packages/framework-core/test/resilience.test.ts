// What the controller does with options it cannot draw, missing options, detached hosts and unstable features.
import { lineDriver, type LineOptions, type LinePoint } from "axylo/charts/line";
import { tooltip } from "axylo/features/tooltip";
import { zoom } from "axylo/features/zoom";
import type { Diagnostic, ShellHost } from "axylo/shell";
import { afterEach, expect, expectTypeOf, onTestFinished, test, vi } from "vitest";
import { DocumentFixture } from "../../ssr/test/hydration-dom.js";
import { createAxyloController, type AxyloControllerConfig, type ChartEvents } from "../src/index.js";

const good = (label: string): LineOptions => ({ label, data: { x: [1, 2, 3], series: [{ name: "A", values: [4, 7, 5] }] } });
const bad = (label = "Bad") => ({ label, data: 7 }) as unknown as LineOptions;
const size = { width: 640, height: 360 };

function fixture() {
  const doc = new DocumentFixture();
  const host = doc.createElement("div");
  doc.body.append(host);
  return { doc, host, container: host as unknown as HTMLElement, label: () => host.firstElementChild?.getAttribute("aria-label") };
}
afterEach(() => vi.restoreAllMocks());

test("a refused update keeps the chart and reports once until something else is refused", async () => {
  const { doc, container, label } = fixture();
  const onError = vi.fn();
  const diagnostic = vi.fn<(detail: Diagnostic) => void>();
  const config = { driver: lineDriver, size, onError, events: { diagnostic } };
  const controller = createAxyloController(container, { ...config, options: good("Good") });
  const chart = controller.chart!;
  doc.flush();
  await chart.ready;
  // A component that renders again because of the report passes an equal, new object.
  for (let render = 0; render < 5; render++) controller.update({ ...config, options: bad() });
  doc.flush();
  expect(controller.chart).toBe(chart);
  expect(label()).toBe("Good");
  expect(onError).toHaveBeenCalledTimes(1);
  expect(onError.mock.calls[0]![0]).toBeInstanceOf(Error);
  expect(diagnostic.mock.calls.some(([{ severity }]) => severity === "error")).toBe(true);
  controller.update({ ...config, options: good("Better") });
  doc.flush();
  expect(label()).toBe("Better");
  controller.destroy();
});

test("a refused replacement brings the last good chart back, quietly", async () => {
  const { doc, host, container, label } = fixture();
  const onError = vi.fn(), diagnostic = vi.fn(), report = vi.fn();
  const gap = { ...good("Gap"), data: { x: [1, 2, 3], series: [{ name: "A", values: [4, NaN, 5] }] } };
  const config = () => ({ driver: lineDriver, size, onError, features: [tooltip()], events: { diagnostic }, sink: { report } });
  const controller = createAxyloController(container, { ...config(), options: gap as LineOptions });
  doc.flush();
  await controller.chart!.ready;
  const warnings = report.mock.calls.length;
  expect(warnings).toBeGreaterThan(0);
  // New options and a new feature list in one render ask for a new chart, which the options then refuse.
  for (let render = 0; render < 3; render++) controller.update({ ...config(), options: bad() });
  doc.flush();
  await controller.chart!.ready;
  expect(label()).toBe("Gap");
  expect(host.children).toHaveLength(1);
  expect(onError).toHaveBeenCalledTimes(1);
  expect(report.mock.calls.slice(warnings).every(([{ severity }]) => severity === "error")).toBe(true);
  controller.update({ ...config(), options: good("Better") });
  doc.flush();
  await controller.chart!.ready;
  expect(label()).toBe("Better");
  controller.destroy();
});

test("a replacement whose first frame fails gives way to the last good chart", async () => {
  const { doc, container, label } = fixture();
  const onError = vi.fn();
  const controller = createAxyloController(container, { driver: lineDriver, size, options: good("Good"), onError });
  doc.flush();
  await controller.chart!.ready;
  const driver = { ...lineDriver, measureAndRender() { throw new Error("cannot draw"); } };
  controller.update({ driver, size, options: good("Next"), onError });
  try { doc.flush(); } catch { /* the frame's own report */ }
  await Promise.resolve();
  await Promise.resolve();
  doc.flush();
  await controller.chart!.ready;
  expect(onError).toHaveBeenCalledTimes(1);
  expect(label()).toBe("Good");
  controller.destroy();
});

test("a refusal that repeats with new feature lists leaves the chart and does not announce it again", async () => {
  const { doc, container, label } = fixture();
  const onReady = vi.fn(), onError = vi.fn();
  const config = () => ({ driver: lineDriver, size, onReady, onError, features: [tooltip()] });
  const controller = createAxyloController(container, { ...config(), options: good("Good") });
  doc.flush();
  await controller.chart!.ready;
  controller.update({ ...config(), options: bad() });
  doc.flush();
  const chart = controller.chart!;
  await chart.ready;
  await Promise.resolve();
  const announced = onReady.mock.calls.length;
  for (let render = 0; render < 4; render++) {
    controller.update({ ...config(), options: bad() });
    doc.flush();
    await controller.chart!.ready;
  }
  expect(controller.chart).toBe(chart);
  expect(onReady).toHaveBeenCalledTimes(announced);
  expect(onError).toHaveBeenCalledTimes(1);
  controller.update({ ...config(), options: bad("Other"), driver: { ...lineDriver, prepare() { throw new Error("other"); } } });
  expect(onError).toHaveBeenCalledTimes(2);
  controller.update({ ...config(), options: good("Better") });
  doc.flush();
  await controller.chart!.ready;
  expect(label()).toBe("Better");
  controller.destroy();
});

test.each(["setup", "draw"])("a %s that fails with every new feature list does not announce the chart each time", async (stage) => {
  const { doc, container, label } = fixture();
  const onReady = vi.fn(), ready = vi.fn(), onError = vi.fn();
  const failing: typeof lineDriver = { ...lineDriver, measureAndRender() { throw new Error("cannot draw"); } };
  const config = { driver: lineDriver, size, onReady, onError, events: { ready } };
  const next = () => ({
    ...config, options: good("Next"), driver: stage === "draw" ? failing : lineDriver,
    features: [{ id: "own", setup() { if (stage === "setup") throw new Error("no setup"); } }],
  });
  const settle = async () => {
    for (let turn = 0; turn < 3; turn++) {
      try { doc.flush(); } catch { /* the frame's own report */ }
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    }
  };
  const controller = createAxyloController(container, { ...config, options: good("Good") });
  await settle();
  controller.update(next());
  await settle();
  const announced = onReady.mock.calls.length;
  for (let render = 0; render < 4; render++) {
    controller.update(next());
    await settle();
  }
  expect(label()).toBe("Good");
  expect(onReady).toHaveBeenCalledTimes(announced);
  expect(ready).toHaveBeenCalledTimes(announced);
  expect(onError).toHaveBeenCalledTimes(1);
  controller.destroy();
});

test("features that need their place in the document are not refused for a trial", async () => {
  const { doc, container, label } = fixture();
  const config = { driver: lineDriver, size, onError: vi.fn() };
  const controller = createAxyloController(container, { ...config, options: good("A") });
  doc.flush();
  await controller.chart!.ready;
  controller.update({ ...config, options: bad() });
  const setup = vi.fn((host: ShellHost<LineOptions, LinePoint>) => {
    if (host.element !== container) throw new Error("not the chart's own element");
  });
  controller.update({ ...config, options: good("B"), features: [{ id: "own", setup }] });
  doc.flush();
  await controller.chart!.ready;
  expect(setup).toHaveBeenCalledTimes(1);
  expect(config.onError).toHaveBeenCalledTimes(1);
  expect(label()).toBe("B");
  controller.destroy();
});

test("a chart counts as good from its ready event on", async () => {
  const { doc, container, label } = fixture();
  const config = { driver: lineDriver, size, onError: vi.fn() };
  const controller = createAxyloController(container, { ...config, options: good("A") });
  doc.flush();
  await controller.chart!.ready;
  controller.update({
    ...config, options: good("B"), features: [tooltip()],
    events: { ready() { controller.update({ ...config, options: bad("C") }); } },
  });
  doc.flush();
  await Promise.resolve();
  doc.flush();
  await controller.chart!.ready;
  expect(config.onError).toHaveBeenCalledTimes(1);
  expect(label()).toBe("B");
  controller.destroy();
});

test("a feature's failing ready listener does not hide that the chart was drawn", async () => {
  // The page's own error handler hears the listener's error, from a microtask.
  const thrown: string[] = [];
  const heard = (error: Error) => { thrown.push(error.message); };
  process.on("uncaughtException", heard);
  onTestFinished(() => { process.off("uncaughtException", heard); });
  const { doc, container, label } = fixture();
  const config = { driver: lineDriver, size, onError: vi.fn() };
  const controller = createAxyloController(container, { ...config, options: good("A") });
  doc.flush();
  await controller.chart!.ready;
  const own = { id: "own", setup(host: ShellHost<LineOptions, LinePoint>) {
    host.chart.on("ready", () => { throw new Error("mine"); });
  } };
  controller.update({ ...config, options: good("B"), features: [own] });
  doc.flush();
  await controller.chart!.ready;
  await Promise.resolve();
  controller.update({ ...config, options: bad("C") });
  doc.flush();
  await controller.chart!.ready;
  expect(label()).toBe("B");
  controller.destroy();
  await vi.waitFor(() => expect(new Set(thrown)).toEqual(new Set(["mine"])));
});

test("a first frame that a render listener ends gives way to the last good chart", async () => {
  const { doc, container, label } = fixture();
  const config = { driver: lineDriver, size, onError: vi.fn() };
  const controller = createAxyloController(container, { ...config, options: good("A") });
  doc.flush();
  await controller.chart!.ready;
  let failed = false;
  controller.update({
    ...config, options: good("B"), features: [tooltip()],
    events: { render() { if (!failed) { failed = true; throw new Error("mine"); } } },
  });
  try { doc.flush(); } catch { /* the frame's own report */ }
  for (let turn = 0; turn < 4; turn++) await Promise.resolve();
  doc.flush();
  await controller.chart!.ready;
  expect(failed).toBe(true);
  expect(label()).toBe("A");
  controller.destroy();
});

test("options that were accepted but never drawn are not what a refusal goes back to", async () => {
  const { doc, container, label } = fixture();
  const driver: typeof lineDriver = {
    ...lineDriver,
    measureAndRender(state, env, svg, dirty) {
      if (state.options.label === "B") throw new Error("cannot draw B");
      lineDriver.measureAndRender(state, env, svg, dirty);
    },
  };
  const config = { driver, size, onError: vi.fn(), features: [zoom()] as const };
  const controller = createAxyloController(container, { ...config, options: good("A") });
  doc.flush();
  await controller.chart!.ready;
  controller.update({ ...config, options: good("B") });
  // A view change before B's frame must not pass for B having been drawn.
  controller.chart!.zoom.setDomain([1, 2]);
  controller.update({ ...config, options: bad("C"), features: [tooltip()] });
  doc.flush();
  await controller.chart!.ready;
  expect(label()).toBe("A");
  controller.destroy();
});

test("a new size reaches the chart although the options are still refused", async () => {
  const { doc, container } = fixture();
  const config = { driver: lineDriver, onError: vi.fn() };
  const controller = createAxyloController(container, { ...config, size, options: good("A") });
  doc.flush();
  await controller.chart!.ready;
  const resize = vi.spyOn(controller.chart!, "resize");
  const options = bad();
  controller.update({ ...config, size, options });
  expect(resize).not.toHaveBeenCalled();
  controller.update({ ...config, size: { width: 800, height: 360 }, options });
  expect(resize).toHaveBeenCalledExactlyOnceWith(800, 360);
  controller.destroy();
});

test("a sink that throws once is not called again and its own error reaches the caller", () => {
  const { container } = fixture();
  const mine = new Error("mine");
  const report = vi.fn().mockImplementationOnce(() => { throw mine; });
  const options: LineOptions = { data: { x: [1, 2, 3], series: [{ name: "A", values: [4, NaN, 5] }] } };
  let thrown: unknown;
  try { createAxyloController(container, { driver: lineDriver, size, options, sink: { report } }); } catch (error) { thrown = error; }
  expect(thrown).toBe(mine);
  expect(report).toHaveBeenCalledTimes(1);
});

test("a config applied from a listener of the previous one wins", async () => {
  const { doc, container } = fixture();
  const config = { driver: lineDriver, size };
  const controller = createAxyloController(container, { ...config, options: good("A") });
  doc.flush();
  await controller.chart!.ready;
  const last = good("C");
  const gap: LineOptions = { label: "B", data: { x: [1, 2, 3], series: [{ name: "A", values: [4, NaN, 5] }] } };
  controller.update({ ...config, options: gap, sink: { report() { controller.update({ ...config, options: last }); } } });
  doc.flush();
  expect(container.firstElementChild?.getAttribute("aria-label")).toBe("C");
  controller.destroy();
});

test("an error thrown by the caller's first diagnostic listener or sink leaves no chart behind", () => {
  const gap: LineOptions = { data: { x: [1, 2, 3], series: [{ name: "A", values: [4, NaN, 5] }] } };
  const fail = () => { throw new Error("mine"); };
  for (const own of [{ events: { diagnostic: fail } }, { sink: { report: fail } }]) {
    const { doc, host, container } = fixture();
    const onError = vi.fn();
    expect(() => createAxyloController(container, { driver: lineDriver, size, options: gap, onError, ...own })).toThrow("mine");
    doc.flush();
    expect(host.children).toHaveLength(0);
    expect(onError).not.toHaveBeenCalled();
  }
});

test("a controller destroyed by its diagnostic listener reports nothing more", () => {
  const { doc, host, container } = fixture();
  const onError = vi.fn();
  const config = { driver: lineDriver, size, onError };
  const controller = createAxyloController(container, { ...config, options: good("A") });
  controller.update({ ...config, options: bad(), events: { diagnostic: () => controller.destroy() } });
  doc.flush();
  expect(onError).not.toHaveBeenCalled();
  expect(host.children).toHaveLength(0);
});

test("refused first options leave no chart and do not throw; good ones then mount", async () => {
  const { doc, container, label } = fixture();
  const onError = vi.fn();
  const config = { driver: lineDriver, size, onError };
  const first = { ...config, options: bad() };
  const controller = createAxyloController(container, first);
  expect(controller.chart).toBeNull();
  controller.update({ ...first });
  expect(onError).toHaveBeenCalledTimes(1);
  controller.update({ ...config, options: good("Good") });
  doc.flush();
  await controller.chart!.ready;
  expect(label()).toBe("Good");
  controller.destroy();
});

test("a refusal nobody listens for reaches the console", () => {
  const { container } = fixture();
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  createAxyloController(container, { driver: lineDriver, size, options: bad() }).destroy();
  expect(log).toHaveBeenCalledTimes(1);
  createAxyloController(container, { driver: lineDriver, size, options: bad(), sink: { report() {} } }).destroy();
  createAxyloController(container, { driver: lineDriver, size, options: bad(), events: { diagnostic() {} } }).destroy();
  expect(log).toHaveBeenCalledTimes(1);
});

test("a first frame that fails every time is reported once, not once per render", async () => {
  const { doc, host, container } = fixture();
  const onError = vi.fn();
  const driver = { ...lineDriver, measureAndRender() { throw new Error("cannot draw"); } };
  const config = { driver, size, onError };
  const controller = createAxyloController(container, { ...config, options: good("A") });
  for (let render = 0; render < 4; render++) {
    try { doc.flush(); } catch { /* the frame's own report */ }
    await Promise.resolve();
    await Promise.resolve();
    controller.update({ ...config, options: good("A") });
  }
  expect(onError.mock.calls.map(([error]) => (error as Error).message)).toEqual(["cannot draw"]);
  controller.destroy();
  expect(host.children).toHaveLength(0);
});

test("an error thrown by a listener is the listener's, not a refusal", () => {
  const { doc, container } = fixture();
  const onError = vi.fn();
  const config = { driver: lineDriver, size, onError };
  const controller = createAxyloController(container, { ...config, options: good("A") });
  doc.flush();
  const gap: LineOptions = { data: { x: [1, 2, 3], series: [{ name: "A", values: [4, NaN, 5] }] } };
  expect(() => controller.update({ ...config, options: gap, events: { diagnostic() { throw new Error("mine"); } } })).toThrow("mine");
  expect(onError).not.toHaveBeenCalled();
  controller.destroy();
});

test("null options are a loading state: the container is left alone, and a chart is removed", async () => {
  const { doc, host, container } = fixture();
  const placeholder = doc.createElement("p");
  host.append(placeholder);
  const config = { driver: lineDriver, size };
  const controller = createAxyloController(container, { ...config, options: null as LineOptions | null });
  expect(host.firstElementChild).toBe(placeholder);
  expect(controller.chart).toBeNull();
  controller.update({ ...config, options: good("Loaded") });
  doc.flush();
  await controller.chart!.ready;
  expect(host.lastElementChild?.getAttribute("aria-label")).toBe("Loaded");
  controller.update({ ...config, options: undefined });
  expect([...host.children]).toEqual([placeholder]);
  controller.destroy();
});

test("warns once when features keep changing identity, and not when they really change", () => {
  const { doc, container } = fixture();
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  const options = good("A");
  const config = () => ({ driver: lineDriver, size, options, features: [tooltip()] });
  const controller = createAxyloController(container, config());
  for (let render = 0; render < 2; render++) controller.update(config());
  doc.flush();
  expect(warn).not.toHaveBeenCalled();
  for (let render = 0; render < 4; render++) controller.update(config());
  expect(warn).toHaveBeenCalledTimes(1);
  expect(warn.mock.calls[0]![0]).toContain("tooltip");
  controller.destroy();

  warn.mockClear();
  const stable = createAxyloController(container, { driver: lineDriver, size, options });
  for (const id of ["a", "b", "c", "d", "e"]) stable.update({ driver: lineDriver, size, options, features: [{ id, setup() {} }] });
  expect(warn).not.toHaveBeenCalled();
  stable.destroy();
});

test("the tooltip renderer follows the config and is closed with the chart", () => {
  const { container } = fixture();
  let host!: ShellHost<LineOptions, LinePoint>;
  const features = [{ id: "tooltip", setup(given: ShellHost<LineOptions, LinePoint>) { host = given; } }] as const;
  const config = { driver: lineDriver, size, options: good("A"), features };
  const controller = createAxyloController(container, config);
  expect(host.renderTooltip).toBeUndefined();
  const first = vi.fn(), second = vi.fn();
  controller.update({ ...config, renderTooltip: first });
  const draw = host.renderTooltip!;
  controller.update({ ...config, renderTooltip: second });
  expect(host.renderTooltip).toBe(draw);
  draw(container, null);
  expect(first).not.toHaveBeenCalled();
  expect(second).toHaveBeenCalledExactlyOnceWith(container, null);

  // Whoever drew the open tooltip hears that it closed, although the config no longer names them.
  draw(container, { index: 0 } as Parameters<typeof draw>[1]);
  controller.update({ ...config, options: null as LineOptions | null, renderTooltip: undefined });
  draw(container, null);
  expect(second).toHaveBeenLastCalledWith(second.mock.calls[1]![0], null);
  expect(second).toHaveBeenCalledTimes(3);
  controller.destroy();
});

test("a tooltip slot survives Axylo emptying the tooltip", () => {
  const { doc, container } = fixture();
  const show = vi.fn();
  let host!: ShellHost<LineOptions, LinePoint>;
  const controller = createAxyloController(container, {
    driver: lineDriver, size, options: good("A"), renderTooltip: show,
    features: [{ id: "tooltip", setup(given) { host = given; } }],
  });
  const draw = host.renderTooltip!;
  const hover = { index: 0 } as Parameters<typeof draw>[1];
  draw(container, hover);
  const element = show.mock.lastCall![0];
  draw(container, hover);
  expect(show.mock.lastCall![0]).toBe(element);
  element.append(doc.createElement("b"));
  container.replaceChildren();
  expect(element.children).toHaveLength(1);
  draw(container, null);
  expect(show).toHaveBeenLastCalledWith(element, null);
  controller.destroy();
});

test("types events, readiness and the handle from the driver and its features", () => {
  const { container } = fixture();
  const controller = createAxyloController(container, {
    driver: lineDriver, options: good("A"), size,
    events: {
      select(detail) { expectTypeOf(detail).toEqualTypeOf<ChartEvents<LinePoint>["select"]>(); },
      hover(detail) {
        expectTypeOf(detail?.point.x).toEqualTypeOf<number | undefined>();
        expectTypeOf(detail?.sourceIndex).toEqualTypeOf<number | undefined>();
      },
      diagnostic(detail) { expectTypeOf(detail).toEqualTypeOf<Diagnostic>(); },
    },
    renderTooltip(element, hover) {
      expectTypeOf(element).toEqualTypeOf<HTMLElement>();
      expectTypeOf(hover?.point).toEqualTypeOf<LinePoint | undefined>();
    },
  });
  expectTypeOf<AxyloControllerConfig<LineOptions, unknown, LinePoint>["options"]>().toEqualTypeOf<LineOptions | null | undefined>();
  controller.destroy();
});
