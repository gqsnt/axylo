/** The generated reference covers every chart, option and diagnostic code of the built packages. */
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { diagnostics, reserved } from "../data/diagnostics.mjs";
import { kinds, pages } from "../data/nav.mjs";
import { chartApi, moduleApi, typeApi } from "../lib/api.mjs";
import { apiEntries, apiSection } from "../lib/reference.mjs";
import { repoRoot, websiteRoot } from "../lib/repo.mjs";

const source = path.join(repoRoot, "packages/axylo/src");
const exports = Object.keys(JSON.parse(fs.readFileSync(path.join(repoRoot, "packages/axylo/package.json"), "utf8")).exports);
const page = (name: string) => fs.readFileSync(path.join(websiteRoot, "pages", `${name}.md`), "utf8");
const charts = pages.filter((p) => p.kinds).map((p) => p.page);

it("has a chart page with an API section for every chart entry", () => {
  const entries = exports.filter((name) => name.startsWith("./charts/")).map((name) => name.slice(9)).filter((name) => name !== "line-base");
  expect([...charts].sort()).toEqual(entries.sort());
  expect(charts).toHaveLength(33);
  for (const chart of charts) expect(page(chart), chart).toContain(`## API\n\n[api: axylo/charts/${chart}](`);
});

describe.each(charts)("%s", (chart) => {
  const api = chartApi(chart);

  it("describes every function and option", () => {
    expect(api.functions.filter((f) => !f.doc)).toEqual([]);
    expect(api.tables.length).toBeGreaterThan(0);
    for (const table of api.tables) {
      expect(table.rows.length, table.name).toBeGreaterThan(0);
      expect(table.rows.filter((row) => !row.doc).map((row) => `${table.name}.${row.name}`)).toEqual([]);
    }
  });

  it("lists the options its declarations require", () => {
    expect(api.tables[0]!.rows.map((row) => row.name)).toContain(chart === "compact" ? "values" : "label");
  });
});

it("reads the types as an editor shows them", () => {
  const rows = Object.fromEntries(chartApi("bar").tables[0]!.rows.map((row) => [row.name, row]));
  expect(rows.mode).toMatchObject({ type: '"grouped" | "stacked" | "normalized"', optional: true });
  expect(rows.yAxis).toMatchObject({ type: "AxisOptions", optional: true });
  expect(chartApi("pie").tables[0]!.rows.find((row) => row.name === "data")).toMatchObject({ type: "PolarSliceInput[]", optional: false });
});

it("covers the feature, statistics, sync and export modules", () => {
  const documented = ["api-features", "api-stats", "api-sync", "api-export"].flatMap((name) => [...page(name).matchAll(/^\[api: (axylo\/[^\]]+)\]/gm)].map((m) => m[1]!));
  const features = exports.filter((name) => name.startsWith("./features/")).map((name) => `axylo/${name.slice(2)}`)
    // The first repeats other modules without their CSS and is described in words; the second is their shared CSS.
    .filter((name) => !["axylo/features/external-css", "axylo/features/styles"].includes(name));
  expect(documented.sort()).toEqual([...features, "axylo/stats", "axylo/sync", "axylo/export"].sort());
  for (const name of documented) expect(moduleApi(name).functions.filter((f) => !f.doc).map((f) => f.name), name).toEqual([]);
});

it("describes every setting, method and event of a chart", () => {
  for (const name of ["MountOptions", "ShellChart", "ChartEvents", "KeyboardReading"]) expect(typeApi(name).rows.filter((row) => !row.doc).map((row) => `${name}.${row.name}`)).toEqual([]);
});

it("links every search entry to a row that exists", () => {
  for (const name of ["axylo/charts/bar", "axylo/features/zoom", "MountOptions"]) {
    const html = apiSection(name, (url) => url);
    for (const entry of apiEntries(name)) expect(html).toContain(`id="${entry.hash}"`);
  }
  expect(typeApi("MountOptions").rows.map((row) => row.name)).toContain("features");
});

it("documents every diagnostic code or lists it as reserved", () => {
  const contracts = path.join(source, "shell/contracts.ts");
  const union = /export type DiagnosticCode =([\s\S]*?);/.exec(fs.readFileSync(contracts, "utf8"))![1]!;
  const declared = [...union.matchAll(/AX\d{3}/g)].map(([code]) => code).sort();
  expect(declared).toHaveLength(49);
  expect([...diagnostics.map((d) => d.code), ...reserved].sort()).toEqual(declared);
  const files = fs.readdirSync(source, { recursive: true, encoding: "utf8" }).map((file) => path.join(source, file)).filter((file) => file.endsWith(".ts") && file !== contracts);
  const raised = new Set(files.flatMap((file) => [...fs.readFileSync(file, "utf8").matchAll(/['"`](AX\d{3})['"`]/g)].map((m) => m[1]!)));
  expect(reserved.filter((code) => raised.has(code))).toEqual([]);
});

it("puts every chart under a filter of the gallery", () => {
  for (const { page: name, kinds: own } of pages.filter((p) => p.kinds)) for (const kind of own!.split(" ")) expect(Object.keys(kinds), name).toContain(kind);
});
