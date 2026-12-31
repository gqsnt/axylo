import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const source = (path: string) => fileURLToPath(new URL(`./packages/${path}`, import.meta.url));

/**
 * `vitest run` runs the unit and property tests in Node. `vitest run --mode browser` (or AXYLO_BROWSER=1) runs the
 * *.browser.test.ts files instead, which drive an installed Chrome against the built packages: build first.
 */
export default defineConfig(({ mode }) => {
  const browser = mode === "browser" || !!process.env.AXYLO_BROWSER;
  return {
    define: { __DEV__: "true" },
    resolve: {
      // Unit tests read the sources, so they need no build.
      alias: [
        { find: "@axylo/ssr/client", replacement: source("ssr/src/client.ts") },
        { find: /^@axylo\/([\w-]+)$/, replacement: source("$1/src/index.ts") },
        { find: "axylo/shell/adopt", replacement: source("axylo/src/shell/adopt.ts") },
        { find: "axylo/shell", replacement: source("axylo/src/shell/index.ts") },
        { find: /^axylo\/([\w-]+(?:\/[\w-]+)?)$/, replacement: source("axylo/src/$1.ts") },
        { find: /^axylo$/, replacement: source("axylo/src/index.ts") },
      ],
    },
    test: {
      env: browser ? { AXYLO_BROWSER: "1" } : {},
      include: ["packages", "website"].map((dir) => `${dir}/**/*.${browser ? "browser.test" : "test"}.ts`),
      exclude: ["**/node_modules/**", "**/dist/**", ...(browser ? [] : ["**/*.browser.test.ts"])],
      // Forked processes with --expose-gc: some tests force a collection to check that dropped rows are released.
      pool: "forks",
      execArgv: ["--expose-gc"],
      setupFiles: ["packages/axylo/test/support/fast-check.ts"],
      testTimeout: browser ? 60_000 : 10_000,
      hookTimeout: browser ? 120_000 : 10_000,
      // Each file drives a Chrome of its own.
      ...(browser && { maxWorkers: process.env.CI ? 2 : 4 }),
    },
  };
});
