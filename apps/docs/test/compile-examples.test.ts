import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { expect, it } from "vitest";

const require = createRequire(import.meta.url);
const examples = resolve(import.meta.dirname, "../examples");
const read = (file: string) => readFileSync(file, "utf8");

it("type-checks the docs examples against public source entries", () => {
  const project = resolve(examples, "tsconfig.json");
  const { paths } = JSON.parse(read(project)).compilerOptions;
  const manifest = JSON.parse(read(resolve(examples, "../../../packages/axylo/package.json")));
  for (const specifier of Object.keys(paths)) {
    const subpath = specifier.replace(/^axylo/, ".");
    expect(manifest.exports[subpath]?.types, specifier).toBeDefined();
  }

  const typescript = require.resolve("typescript/package.json");
  const compiler = resolve(dirname(typescript), require(typescript).bin.tsc);
  execFileSync(process.execPath, [compiler, "-p", project, "--noEmit"], {
    stdio: ["ignore", "inherit", "inherit"],
  });
});

it("keeps the README quickstarts identical to their compiled examples", () => {
  const lf = (text: string) => text.replace(/\r\n/g, "\n");
  const readme = lf(read(resolve(examples, "../../../README.md")));
  for (const name of ["line-defaults", "line-features"]) {
    expect(readme).toContain("```ts\n" + lf(read(resolve(examples, name + ".ts"))) + "```");
  }
});

it("keeps install examples and the documented smoke versions aligned with the release packages", () => {
  const root = resolve(examples, "../../..");
  const lock = JSON.parse(read(resolve(root, "package-lock.json"))).packages;
  const pages = resolve(examples, "../pages");
  const overview = read(resolve(pages, "frameworks.md"));
  for (const dir of ["axylo", "ssr", "web-components", "framework-core", "react"]) {
    const pkg = JSON.parse(read(resolve(root, "packages", dir, "package.json")));
    const filename = pkg.name.replace("@", "").replace("/", "-") + "-" + pkg.version + ".tgz";
    const docs = dir === "axylo"
      ? [resolve(root, "README.md"), resolve(root, "packages/axylo/README.md"), resolve(pages, "getting-started.md")]
      : [resolve(pages, dir === "ssr" || dir === "web-components" ? "ssr-web-components.md" : "frameworks.md")];
    for (const file of docs) expect(read(file), file).toContain(filename);
  }
  for (const peer of ["react", "react-dom", "vue", "solid-js", "preact", "svelte"]) {
    expect(overview, peer).toContain(lock["node_modules/" + peer].version);
  }
});
