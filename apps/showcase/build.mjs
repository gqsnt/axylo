// Build the public landing and live examples with the built production package and stylesheet.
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
const library = path.join(root, "packages/axylo");
const common = {
  bundle: true, minify: true, format: "esm", target: "es2022", legalComments: "none",
  logLevel: "warning", logOverride: { "ignored-bare-import": "silent" }, absWorkingDir: root, conditions: ["production"],
  // Resolve the workspace package's shipped export map, never the source aliases
  // from the repository tsconfig. These are actual consumer-style bundles.
  tsconfigRaw: { compilerOptions: {} }, metafile: true,
};
function assertDistribution(result) {
  const inputs = Object.keys(result.metafile.inputs);
  if (!inputs.some(file => file.includes("packages/axylo/dist/prod/")) ||
      inputs.some(file => file.includes("packages/axylo/src/"))) {
    throw new Error("Showcase must bundle the built production Axylo distribution; run npm run build first");
  }
}
const stageNames = ["lean", "interactive", "explore", "live"];
const sizes = await Promise.all(stageNames.map(async name => {
  const result = await build({ ...common, entryPoints: [path.join(here, "stages", name + ".ts")], write: false });
  assertDistribution(result);
  return gzipSync(result.outputFiles[0].contents, { level: 9 }).length;
}));
await fs.rm(out, { recursive: true, force: true });
await fs.mkdir(out, { recursive: true });
await fs.copyFile(path.join(library, "dist/style.css"), path.join(out, "axylo.css"));
for (const name of ["index.html", "site.css", "icon.svg"]) await fs.copyFile(path.join(here, name), path.join(out, name));
const revision = execFileSync("git", ["rev-parse", "--short", "HEAD"], { cwd: root, encoding: "utf8" }).trim();
const dirty = execFileSync("git", ["status", "--porcelain", "--untracked-files=normal"], { cwd: root, encoding: "utf8" }).trim() !== "";
const result = await build({ ...common, entryPoints: { app: path.join(here, "app.ts") }, outdir: out, splitting: true, chunkNames: "chunks/[name]-[hash]", define: { __EVOLUTION_SIZES__: JSON.stringify(sizes), __REVISION__: JSON.stringify(`Revision ${revision}${dirty ? " (working tree)" : ""}`) } });
assertDistribution(result);
console.log("Axylo showcase built:", path.relative(root, out));
console.log("Independent gzip-9 JS examples:", Object.fromEntries(stageNames.map((name, i) => [name, sizes[i]])));
