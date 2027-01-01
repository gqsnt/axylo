import { axyloArea, axyloHistogram, axyloPie, axyloWaterfall } from "@axylo/svelte";
import { describe, expect, it, vi } from "vitest";
import { barDriver } from "axylo/charts/bar";
import { lineDriver } from "axylo/charts/line";
import { DocumentFixture } from "../../ssr/test/hydration-dom.js";
import {
  axyloArea as areaActionExport,
  axyloBar,
  axyloHistogram as histogramActionExport,
  axyloLine,
  axyloPie as pieActionExport,
  axyloWaterfall as waterfallActionExport,
  createSvelteChartAction,
} from "../src/charts.js";

const size = { width: 640, height: 360 };
const series = [{ name: "A", values: [1, 3, 2] }];
const lineOptions = { label: "Trace", data: { x: [1, 2, 3], series } };
const barOptions = { label: "Totals", categories: ["A", "B", "C"], series };

function fixture() {
  const doc = new DocumentFixture();
  const host = doc.createElement("div");
  doc.body.append(host);
  return { doc, host, node: host as unknown as HTMLElement };
}

describe("Svelte chart actions", () => {
  it("keeps the factory driver on mount and update and disposes it on destroy", async () => {
    const { doc, host, node } = fixture();
    const prepare = vi.fn(lineDriver.prepare);
    const dispose = vi.fn(lineDriver.dispose);
    const driver = { ...lineDriver, prepare, dispose };
    const useChart = createSvelteChartAction(driver);
    const initial = { options: lineOptions, size, driver: barDriver };
    const action = useChart(node, initial);
    await Promise.resolve();

    const figure = host.firstElementChild!;
    expect(figure.getAttribute("aria-label")).toBe("Trace");
    expect(prepare.mock.calls[0]?.[0]).toBe(lineOptions);

    const updatedOptions = { ...lineOptions, label: "Updated trace" };
    action.update({ ...initial, options: updatedOptions });
    doc.flush();
    expect(prepare.mock.calls[1]?.[0]).toBe(updatedOptions);
    expect(host.firstElementChild).toBe(figure);
    expect(figure.getAttribute("aria-label")).toBe("Updated trace");

    action.destroy();
    expect(dispose).toHaveBeenCalledTimes(1);
    expect(host.children).toHaveLength(0);
  });

  it("renders line and bar marks with their respective options", async () => {
    const line = fixture();
    const bar = fixture();
    const lineAction = axyloLine(line.node, { options: lineOptions, size });
    const barAction = axyloBar(bar.node, { options: barOptions, size });
    await Promise.resolve();

    expect(line.host.toHTML()).toContain('class="axylo-line"');
    expect(bar.host.toHTML()).toContain('class="axylo-bar"');

    lineAction.destroy();
    barAction.destroy();
    expect(line.host.children).toHaveLength(0);
    expect(bar.host.children).toHaveLength(0);
  });

  it("re-exports area and histogram actions from the package barrel", () => {
    expect(axyloArea).toBe(areaActionExport);
    expect(axyloHistogram).toBe(histogramActionExport);
  });

  it("renders area and histogram marks with their respective options", async () => {
    const area = fixture();
    const histogram = fixture();
    const areaAction = axyloArea(area.node, {
      options: { data: lineOptions.data, mode: "stacked" },
      size,
    });
    const histogramAction = axyloHistogram(histogram.node, {
      options: { values: [1, 2, 2, 3], bins: 2 },
      size,
    });
    await Promise.resolve();

    expect(area.host.toHTML()).toContain('class="axylo-area"');
    expect(histogram.host.toHTML()).toContain('class="axylo-bin"');

    areaAction.destroy();
    histogramAction.destroy();
  });

  it("re-exports pie and waterfall actions from the package barrel", () => {
    expect(axyloPie).toBe(pieActionExport);
    expect(axyloWaterfall).toBe(waterfallActionExport);
  });

  it("binds the pie and waterfall drivers to their actions", async () => {
    const pie = fixture();
    const waterfall = fixture();
    const pieOptions = {
      label: "Share",
      data: [
        { label: "A", value: 3 },
        { label: "B", value: 1 },
      ],
    };
    const waterfallOptions = { label: "Bridge", categories: ["A", "B", "C"], values: [4, -2, 3] };
    const pieAction = axyloPie(pie.node, { options: pieOptions, size });
    const waterfallAction = axyloWaterfall(waterfall.node, { options: waterfallOptions, size });
    await Promise.resolve();

    expect(pie.host.firstElementChild!.getAttribute("aria-label")).toBe("Share");
    expect(waterfall.host.firstElementChild!.getAttribute("aria-label")).toBe("Bridge");
    expect(waterfall.host.toHTML()).toContain('class="axylo-connector"');
    expect(pie.host.toHTML()).not.toContain('class="axylo-connector"');

    pieAction.destroy();
    waterfallAction.destroy();
    expect(pie.host.children).toHaveLength(0);
    expect(waterfall.host.children).toHaveLength(0);
  });
});
