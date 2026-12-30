import { lineDriver } from "axylo/charts/line";
import type { Diagnostic } from "axylo/shell";
import { expect, test } from "vitest";
import { DocumentFixture } from "../../ssr/test/hydration-dom.js";
import { createAxyloController } from "../src/index.js";

const options = (values: number[]) => ({
  label: "Orders", data: { x: [1, 2, 3], series: [{ name: "A", values }] },
});

test("reports what the first options were found to contain, once, to the event and the sink", () => {
  const doc = new DocumentFixture();
  const host = doc.createElement("div");
  doc.body.append(host);
  const events: string[] = [];
  const sink: string[] = [];
  const config = {
    driver: lineDriver,
    options: options([4, NaN, 5]),
    size: { width: 640, height: 360 },
    events: { diagnostic: (detail: unknown) => events.push((detail as Diagnostic).code) },
    sink: { report: ({ code }: Diagnostic) => { sink.push(code); } },
  };
  const controller = createAxyloController(host as unknown as HTMLElement, config);
  expect(events).toEqual(["AX103"]);
  doc.flush();
  expect(events).toEqual(sink);

  controller.update({ ...config, options: options([Infinity, NaN, 5]) });
  doc.flush();
  expect(events.length).toBeGreaterThan(1);
  expect(events).toEqual(sink);
  controller.destroy();
});
