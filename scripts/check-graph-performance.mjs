// Runs the unit tests whose wall-clock limits are off in `npm test` (AXYLO_GRAPH_PERF=1 turns them on), one file at
// a time. Run on a quiet reference machine rather than a heterogeneous shared CI runner.
import { execFileSync } from "node:child_process";
import { arch, cpus, loadavg, platform } from "node:os";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
console.log(
  `wall-clock reference gate: Node ${process.version}; ${platform()} ${arch()}; ${cpus()[0]?.model ?? "unknown CPU"}; load ${loadavg().map((value) => value.toFixed(2)).join(", ")}`,
);
execFileSync(
  process.execPath,
  [
    path.join(root, "node_modules/vitest/vitest.mjs"),
    "run",
    "--maxWorkers=1",
    "--reporter=default",
    "--silent=false",
    ...[
      "cartesian",
      "compact",
      "dense-clouds",
      "grid-scale",
      "hierarchy-drivers",
      "layout-exactness",
      "parallel",
    ].map((name) => `packages/axylo/test/charts/${name}.test.ts`),
  ],
  {
    cwd: root,
    stdio: "inherit",
    env: { ...process.env, AXYLO_BROWSER: "", AXYLO_GRAPH_PERF: "1" },
  },
);
