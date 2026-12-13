import { execFileSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { build, type BuildOptions } from "esbuild";
import { describe, expect, test } from "vitest";

const packages = ["framework-core", "react", "vue", "svelte", "solid", "preact"];
const adapters = packages.slice(1);
const workspace = fileURLToPath(new URL("../../../", import.meta.url));
const frameworkPeers = ["react", "vue", "solid-js", "preact", "preact/hooks"];
const bundleOptions = {
  write: false,
  bundle: true,
  format: "esm",
  minify: true,
  external: [...frameworkPeers, "axylo", "axylo/*", "@axylo/*"],
  logLevel: "silent",
} satisfies BuildOptions;

describe.each(packages)("@axylo/%s", (name) => {
  const packageDir = new URL(`../../${name}/`, import.meta.url);
  const entry = "./src/index.ts";

  test("bundles the source entry as minified ESM under 8 KB", async () => {
    const result = await build({
      ...bundleOptions,
      entryPoints: [fileURLToPath(new URL(entry, packageDir))],
    });

    expect(result.errors).toEqual([]);
    expect(result.outputFiles).toHaveLength(1);
    expect(result.outputFiles[0]!.contents.byteLength).toBeLessThan(8 * 1024);
  });

  test("declares sideEffects: false and tree-shakes a bare import to zero bytes", async () => {
    const manifest = JSON.parse(await readFile(new URL("package.json", packageDir), "utf8"));
    expect(manifest.sideEffects).toBe(false);

    // Resolve the entry locally so the @axylo/* external rule cannot skip it.
    const result = await build({
      ...bundleOptions,
      stdin: {
        contents: `import "${entry}";`,
        resolveDir: fileURLToPath(packageDir),
      },
    });

    expect(result.errors).toEqual([]);
    expect(result.outputFiles).toHaveLength(1);
    expect(result.outputFiles[0]!.contents.byteLength).toBe(0);
  });
});

describe.each(adapters)("@axylo/%s built entry", (name) => {
  test.each([
    { flavour: "prod", conditions: ["production"] },
    { flavour: "dev", conditions: ["development"] },
  ])("keeps only the line driver in $flavour", async ({ flavour, conditions }) => {
    const line = name === "svelte" ? "axyloLine" : "AxyloLine";
    const result = await build({
      ...bundleOptions,
      absWorkingDir: workspace,
      external: frameworkPeers,
      tsconfigRaw: {},
      conditions,
      metafile: true,
      stdin: { contents: `export { ${line} } from "@axylo/${name}";`, resolveDir: workspace },
    });

    expect(Object.keys(result.metafile.inputs)).toContain(`packages/${name}/dist/${flavour}/index.js`);
    const output = result.outputFiles[0]!.text;
    expect(output).toContain('kind:"line"');
    expect(output).not.toMatch(/\bkind:"(?:area|bar|donut|gauge|histogram|pie|radar|scatter|waterfall)"/);
  });
});

test("type-checks the built adapter declarations with strict bundler resolution", () => {
  // Use the test peers already shipped in the source tree to isolate the published Axylo types.
  execFileSync(process.execPath, [
    "node_modules/typescript/bin/tsc",
    "--noEmit", "--strict", "--module", "esnext", "--moduleResolution", "bundler", "--target", "es2022",
    "--types", "node",
    ...adapters.map(name => `packages/${name}/dist/index.d.ts`),
    "packages/react/src/peer-react.d.ts",
    "packages/vue/src/peer-vue.d.ts",
    "packages/solid/src/peer-solid.d.ts",
    "packages/preact/src/peer-preact.d.ts",
  ], { cwd: workspace, stdio: "pipe" });
});
