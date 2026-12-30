/** The Node examples of the Diagnostics page, run as a reader would run them. Needs built packages. Vitest finds chart-data.test.ts by itself. */
import { execFileSync } from "node:child_process";
import path from "node:path";
import { expect, it } from "vitest";
import { examplesDir } from "../lib/examples.mjs";

const directory = path.join(examplesDir, "node");
const node = (...args: string[]) => execFileSync(process.execPath, args, { cwd: directory, encoding: "utf8" }).trim();

it.each([
  { build: "production", flags: [] },
  { build: "development", flags: ["--conditions=development"] },
])("check.mjs reports the gap in the $build build", ({ flags }) => {
  expect(node(...flags, "check.mjs").split("\n")).toEqual([expect.stringMatching(/^AX103 warning(?: .+)?$/)]);
});

it("validate.ts finds nothing blocking", () => {
  expect(node("--no-warnings", "validate.ts")).toBe('Checked "Orders per day": 0 diagnostics, none blocking.');
});
