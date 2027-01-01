/**
 * What the tarballs contain against what their package.json promises. Expected files are derived from the packed
 * package.json (`exports`), from the modules those entries import and from the documented script-tag files;
 * anything else in a tarball is reported.
 */
import { describe, expect, it } from "vitest";
import { build } from "esbuild";
import fs from "node:fs";
import path from "node:path";
import { gzipSync } from "node:zlib";
import sizeCaps from "../../scripts/size-caps.json" with { type: "json" };
import {
  COMPANIONS,
  NAMES,
  exportTargets,
  fixture,
  fixtureGuard,
  manifest,
  packedJson,
  repo,
  unpacked,
  type PackedName,
} from "./paths";

const gzip9Bytes: Record<string, number> = sizeCaps.gzip9Bytes;
const { testGzip9Bytes } = sizeCaps;
const gzip = (code: string | Uint8Array): number => gzipSync(code, { level: 9 }).length;

/** npm adds these whatever `files` says. */
const ALWAYS = ["package.json", "README.md", "LICENSE"];
/** The script-tag files. They are not in `exports`, because a bundler never imports them. */
const SCRIPT_TAG = ["dist/axylo.iife.js", "dist/axylo.iife.min.js"];
const TREES = ["dist/prod", "dist/dev"] as const;

const strip = (file: string): string => file.replace(/^\.\//, "");
const packageOf = (specifier: string): string =>
  specifier.split("/").slice(0, specifier.startsWith("@") ? 2 : 1).join("/");

/** The files reachable from `entry` through relative imports, and the bare specifiers they import. */
function closure(name: PackedName, entries: string[]): { files: Set<string>; bare: Set<string>; missing: string[] } {
  const files = new Set<string>();
  const bare = new Set<string>();
  const missing: string[] = [];
  const queue = [...entries];
  while (queue.length) {
    const file = queue.pop()!;
    if (files.has(file)) continue;
    if (!fs.existsSync(unpacked(name, file))) {
      missing.push(file);
      continue;
    }
    files.add(file);
    const text = fs.readFileSync(unpacked(name, file), "utf8");
    for (const [, specifier] of text.matchAll(/(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s*)['"]([^'"]+)['"]/g)) {
      if (!specifier!.startsWith(".")) {
        bare.add(specifier!);
        continue;
      }
      const target = path.posix.join(path.posix.dirname(file), specifier!);
      if (file.endsWith(".js")) queue.push(target);
      else {
        const base = target.replace(/\.(js|d\.ts|ts)$/, "");
        queue.push([`${base}.d.ts`, `${base}/index.d.ts`].find((c) => fs.existsSync(unpacked(name, c))) ?? `${base}.d.ts`);
      }
    }
  }
  return { files, bare, missing };
}

describe.each(NAMES)("%s", (name) => {
  const pkg = packedJson(name);
  const { files } = manifest().packages[name];
  const targets = exportTargets(pkg.exports);
  const entries = (pattern: RegExp) => [...new Set(targets.map((t) => strip(t.target)).filter((f) => pattern.test(f)))];

  it("is the workspace package.json, unchanged by packing", () => {
    const workspace = path.join(repo, manifest().packages[name].directory, "package.json");
    expect(pkg).toEqual(JSON.parse(fs.readFileSync(workspace, "utf8")));
  });

  it("contains every file its exports map names, under every condition", () => {
    for (const { subpath, condition, target } of targets) {
      expect(files, `exports["${subpath}"].${condition} → ${target}`).toContain(strip(target));
    }
  });

  it("gives every JavaScript entry its types, a development and a default file, in that order", () => {
    for (const [subpath, value] of Object.entries(pkg.exports ?? {})) {
      if (typeof value === "string" || value.default!.endsWith(".css")) continue;
      expect(Object.keys(value), subpath).toEqual(["types", "development", "default"]);
    }
  });

  it("ships nothing but its entries, the modules they import, script-tag files and npm metadata", () => {
    const { files: reachable, missing } = closure(name, entries(/\.(d\.ts|js)$/));
    expect(missing, "imported but not shipped").toEqual([]);
    const expected = [...ALWAYS, ...reachable, ...targets.map((t) => strip(t.target)), ...(name === "axylo" ? SCRIPT_TAG : [])];
    expect(files).toEqual([...new Set(expected)].sort());
  });

  it("imports only what it declares, in code and in types", () => {
    const declared = Object.keys({ ...pkg.dependencies, ...pkg.peerDependencies });
    const { bare } = closure(name, entries(/\.(d\.ts|js)$/));
    const imported = [...new Set([...bare].map(packageOf))];
    expect(imported.filter((p) => !declared.includes(p))).toEqual([]);
  });

  it("keeps the two flavours apart", () => {
    for (const tree of TREES) {
      const { files: reachable } = closure(name, entries(new RegExp(`^${tree}/.*\\.js$`)));
      expect([...reachable].filter((f) => !f.startsWith(`${tree}/`))).toEqual([]);
    }
  });

  it("ships no source, tests, source maps or build state", () => {
    expect(files.filter((f) => /^src\/|(^|\/)tests?\/|\.(test|spec)\.|\.map$|\.tsbuildinfo$|(?<!\.d)\.tsx?$/.test(f))).toEqual([]);
    for (const f of files.filter((f) => f.endsWith(".js"))) {
      expect(fs.readFileSync(unpacked(name, f), "utf8"), `${f} refers to a source map`).not.toMatch(/sourceMappingURL/);
    }
  });

  it("describes itself for the registry", () => {
    expect(pkg).toMatchObject({ license: "MIT", type: "module", version: packedJson("axylo").version });
    expect(pkg.description).toMatch(/^.{20,160}$/);
    expect(pkg.keywords?.length).toBeGreaterThan(3);
    expect(pkg.repository?.directory).toBe(manifest().packages[name].directory);
    expect(fs.readFileSync(unpacked(name, "README.md"), "utf8")).toContain(`npm install`);
  });
});

describe("dependencies between the packages", () => {
  const { version } = packedJson("axylo");
  const siblings = (deps: Record<string, string> = {}) =>
    Object.entries(deps).filter(([name]) => (NAMES as string[]).includes(name));

  it.each(COMPANIONS.filter(name => name !== "@axylo/ssr"))("%s has no path to the server package", (name) => {
    const reachable = new Set<PackedName>([name]);
    for (const dependency of reachable) {
      const pkg = packedJson(dependency);
      const edges = { ...pkg.dependencies, ...pkg.optionalDependencies, ...pkg.peerDependencies };
      for (const sibling of NAMES) if (sibling in edges) reachable.add(sibling);
    }
    expect([...reachable]).not.toContain("@axylo/ssr");
  });

  it("axylo has none", () => {
    const pkg = packedJson("axylo");
    expect(pkg.dependencies).toBeUndefined();
    expect(pkg.peerDependencies).toBeUndefined();
  });

  it.each(COMPANIONS)("%s takes axylo as a peer and brings the rest itself", (name) => {
    const pkg = packedJson(name);
    expect(siblings(pkg.peerDependencies)).toEqual([["axylo", `^${version}`]]);
    for (const [sibling, range] of siblings(pkg.dependencies)) expect(range, sibling).toBe(`^${version}`);
    expect(Object.keys(pkg.dependencies ?? {}).filter((d) => !d.startsWith("@axylo/"))).toEqual([]);
  });
});

describe("axylo stylesheets", () => {
  const css = (file: string) => fs.readFileSync(unpacked("axylo", "dist", file), "utf8");

  it("exports each sheet with types, so a side-effect import type-checks", () => {
    for (const sheet of ["style", "axylo", "base"]) {
      expect(packedJson("axylo").exports?.[`./${sheet}.css`]).toEqual({
        types: "./dist/css.d.ts",
        style: `./dist/${sheet}.css`,
        default: `./dist/${sheet}.css`,
      });
    }
  });

  it("keeps feature rules out of the base sheet", () => {
    const base = css("base.css");
    const combined = css("style.css");
    expect(css("axylo.css")).toBe(combined);
    expect(base).toContain("--axylo-stylesheet:2");
    expect(base).not.toContain("--axylo-stylesheet:1");
    expect(combined).toMatch(/--axylo-stylesheet:\s*1\b/);
    for (const rule of ["@layer axylo", ".axylo-svg"]) {
      expect(base).toContain(rule);
      expect(combined).toContain(rule);
    }
    for (const selector of [".axylo-tooltip", ".axylo-legend", ".axylo-title", ".axylo-transient-svg", ".axylo-table", ".axylo-pager"]) {
      expect(base).not.toContain(selector);
      expect(combined).toContain(selector);
    }
  });
});

describe("axylo entries in a consumer's bundle", () => {
  const root = fixture("npm");
  type Condition = "development" | "production";
  const tree = { development: "dist/dev", production: "dist/prod" } as const;
  const inTree = (condition: Condition, ...rest: string[]) => fixture("npm", "node_modules/axylo", tree[condition], ...rest);
  const bundle = async (contents: string, condition: Condition) => {
    const result = await build({
      stdin: { contents, resolveDir: root }, bundle: true, write: false, minify: true, metafile: true, format: "esm",
      conditions: [condition], absWorkingDir: root, plugins: [fixtureGuard([root])], logLevel: "silent",
    });
    const inputs = Object.keys(result.metafile.inputs).filter((p) => !p.includes("<stdin>")).map((p) => path.resolve(root, p));
    return { code: result.outputFiles[0]!.text, inputs };
  };

  const subpaths = Object.entries(packedJson("axylo").exports ?? {})
    .filter(([, value]) => typeof value !== "string" && value.default!.endsWith(".js"))
    .map(([subpath]) => path.posix.join("axylo", subpath));

  describe.each(["development", "production"] as const)("under the %s condition", (condition) => {
    it.each(subpaths)("%s resolves within one flavour and costs nothing when imported bare", async (specifier) => {
      const { inputs } = await bundle(`export * from '${specifier}';`, condition);
      expect(inputs.length).toBeGreaterThan(0);
      for (const file of inputs) expect(file.startsWith(inTree(condition) + path.sep), file).toBe(true);
      expect((await bundle(`import '${specifier}';`, condition)).code).toBe("");
    });
  });

  it("strips development messages from production", async () => {
    const shell = "export * from 'axylo/shell';";
    // Only the development stylesheet hint reads --axylo-stylesheet, so the marker is a fair witness.
    expect((await bundle(shell, "development")).code).toContain("--axylo-stylesheet");
    expect((await bundle(shell, "production")).code).not.toContain("--axylo-stylesheet");
    const messages = {
      "axylo/flow": /form a cycle|cannot be negative|must be finite|does not exist|must be square/,
      "axylo/network": /too small to draw|must be unique|does not exist|finite number|than maxElements|The hierarchy has|was skipped/,
      "axylo/parallel": /too small to draw|at least two dimensions|than maxLines|every dimension index|two finite numbers/,
      "axylo/hierarchy": /Give every leaf a finite value|above the largest double/,
    };
    for (const [specifier, message] of Object.entries(messages)) {
      expect((await bundle(`export * from '${specifier}';`, "development")).code, specifier).toMatch(message);
      expect((await bundle(`export * from '${specifier}';`, "production")).code, specifier).not.toMatch(message);
    }
  });

  it("keeps other chart families out of the line chart", async () => {
    const { inputs } = await bundle("export * from 'axylo/charts/line';", "production");
    const others = /radar|polar|gauge|bullet|funnel|sankey|chord|flow|tree|graph|network|parallel/;
    expect(inputs.map((f) => path.basename(f)).filter((f) => others.test(f))).toEqual([]);
  });

  it("shares one runtime between charts", async () => {
    const charts = ["line", "treemap", "sunburst"];
    for (const [condition, witness] of [["production", "axylo/shell: options rejected"], ["development", "function mountChart"]] as const) {
      const providers = await Promise.all(charts.map(async (chart) => {
        const { inputs } = await bundle(`export * from 'axylo/charts/${chart}';`, condition);
        return inputs.filter((file) => fs.readFileSync(file, "utf8").includes(witness));
      }));
      expect(new Set(providers.flat()).size, condition).toBe(1);
      expect(providers[0]![0]!.startsWith(inTree(condition, "chunks")), condition).toBe(true);
      for (const provider of providers) expect(provider).toEqual(providers[0]);
    }
  });

  it("stays within the caps of combined imports", async () => {
    const together = async (specifiers: string[]) => {
      const imports = specifiers.map((s, i) => `import * as m${i} from '${s}';`).join("\n");
      return gzip((await bundle(`${imports}\nexport { ${specifiers.map((_, i) => `m${i}`).join(", ")} };`, "production")).code);
    };
    const features = ["tooltip", "zoom", "stream", "time", "rows"].map((f) => `axylo/features/${f}`);
    expect(await together(["axylo/charts/line", ...features])).toBeLessThanOrEqual(testGzip9Bytes["line+features"]);
    expect(await together(["line", "treemap", "sunburst"].map((c) => `axylo/charts/${c}`)))
      .toBeLessThanOrEqual(testGzip9Bytes["dashboard:line+treemap+sunburst:namespaces"]);
    expect(gzip9Bytes["axylo/charts/line"]).toBeGreaterThan(0);
  });
});
