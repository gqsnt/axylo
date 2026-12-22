// Build the public landing and live examples from exactly this source checkout.
// Output is relocatable; deploy apps/showcase/dist at the root of a project Pages site.
import { build } from "esbuild";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { execFileSync } from "node:child_process";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../..");
const out = path.join(here, "dist");
const sourceRoot = path.join(root, "packages/axylo/src");
const define = { __DEV__: "false", __BENCH__: "false" };
const sources = {
  name: "axylo-source",
  setup(builder) {
    builder.onResolve({ filter: /^axylo(?:\/.*)?$/ }, args => {
      const name = args.path === "axylo" ? "index" : args.path.slice(6);
      return { path: path.join(sourceRoot, name + ".ts") };
    });
  },
};
const common = {
  bundle: true, minify: true, format: "esm", target: "es2022", legalComments: "none",
  define, plugins: [sources], logLevel: "warning", absWorkingDir: root,
};
const stageNames = ["lean", "interactive", "explore", "live"];
const sizes = await Promise.all(stageNames.map(async name => {
  const result = await build({ ...common, entryPoints: [path.join(here, "stages", name + ".ts")], write: false });
  return gzipSync(result.outputFiles[0].contents, { level: 9 }).length;
}));
async function evaluateTheme(name) {
  const result = await build({ entryPoints: [path.join(sourceRoot, "theme", name + ".ts")], bundle: true, format: "esm", define, write: false, logLevel: "silent" });
  return import("data:text/javascript;base64," + Buffer.from(result.outputFiles[0].contents).toString("base64"));
}
const [{ AXYLO_CSS }, { feelCss }, { minifyCss }] = await Promise.all(["css", "feel-css", "minify"].map(evaluateTheme));
await fs.rm(out, { recursive: true, force: true });
await fs.mkdir(out, { recursive: true });
await fs.writeFile(path.join(out, "axylo.css"), minifyCss(AXYLO_CSS + feelCss()));
for (const name of ["index.html", "site.css", "icon.svg"]) await fs.copyFile(path.join(here, name), path.join(out, name));
const revision = execFileSync("git", ["rev-parse", "--short", "HEAD"], { cwd: root, encoding: "utf8" }).trim();
const dirty = execFileSync("git", ["status", "--porcelain", "--untracked-files=normal"], { cwd: root, encoding: "utf8" }).trim() !== "";
await build({ ...common, entryPoints: { app: path.join(here, "app.ts") }, outdir: out, splitting: true, chunkNames: "chunks/[name]-[hash]", define: { ...define, __EVOLUTION_SIZES__: JSON.stringify(sizes), __REVISION__: JSON.stringify(`Revision ${revision}${dirty ? " (working tree)" : ""}`) } });
console.log("Axylo showcase built:", path.relative(root, out));
console.log("Independent gzip-9 JS examples:", Object.fromEntries(stageNames.map((name, i) => [name, sizes[i]])));
