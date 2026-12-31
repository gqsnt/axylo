/**
 * Every piece of code the website shows type-checks against the declarations of the built packages, as it would in
 * a strict application. Needs built packages.
 */
import { execFile } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { promisify } from "node:util";
import { gzipSync } from "node:zlib";
import { beforeAll, describe, expect, it } from "vitest";
import { extractScripts } from "../lib/examples.mjs";
import { downloadSize, kib } from "../lib/measure.mjs";
import { cacheDir, repoRoot, websiteRoot } from "../lib/repo.mjs";

const read = (...file: string[]) => fs.readFileSync(path.join(websiteRoot, ...file), "utf8").replace(/\r\n/g, "\n");
const frameworks = ["react", "vue", "svelte", "solid", "preact"];

/** The errors of `include` compiled together, or an empty string. */
async function check(name: string, include: string[], options: Record<string, unknown> = {}) {
  const project = path.join(cacheDir, `tsconfig.${name}.json`);
  fs.writeFileSync(project, JSON.stringify({
    compilerOptions: {
      target: "ES2022", module: "ESNext", moduleResolution: "Bundler", lib: ["ES2022", "DOM", "DOM.Iterable"], types: [],
      strict: true, noUncheckedIndexedAccess: true, noUncheckedSideEffectImports: true, isolatedModules: true, noEmit: true,
      ...options,
    },
    include,
  }));
  const compiler = path.join(repoRoot, "node_modules/typescript/bin/tsc");
  return promisify(execFile)(process.execPath, [compiler, "-p", project]).then(() => "", (error) => error.stdout + error.stderr);
}

beforeAll(() => fs.mkdirSync(cacheDir, { recursive: true }));

describe("code on the website type-checks", { timeout: 60_000 }, () => {
  it("examples", async () => {
    expect(await check("examples", ["../examples/*.ts"])).toBe("");
  });

  it("scripts of the HTML examples", async () => {
    extractScripts(path.join(cacheDir, "scripts"));
    expect(await check("scripts", ["scripts/*.js"], { allowJs: true, checkJs: true })).toBe("");
  });

  it("Node examples", async () => {
    expect(await check("node", ["../examples/node/*.ts", "../examples/node/*.mjs"], { allowJs: true, checkJs: true, skipLibCheck: true })).toBe("");
  });

  it("the home page", async () => {
    expect(await check("home", ["../home/**/*.ts"])).toBe("");
  });

  // Of a Vue or Svelte component, the script and the configuration its template gives the chart. The example apps
  // compile whole templates.
  it.each(["getting-started", "frameworks", "ssr-web-components", "options", "api-features", "api-stats", "api-sync", "api-export", "migrate-recharts", ...frameworks])("snippets of %s.md", async (page) => {
    const directory = path.join(cacheDir, "snippets", page);
    fs.rmSync(directory, { recursive: true, force: true });
    fs.mkdirSync(directory, { recursive: true });
    const snippets = [...read("pages", `${page}.md`).matchAll(/```(ts|tsx|vue|svelte)\n([\s\S]*?)```/g)];
    expect(snippets.length).toBeGreaterThan(0);
    snippets.forEach(([, language, code], i) => {
      if (language === "ts" || language === "tsx") return fs.writeFileSync(path.join(directory, `${i}.${language}`), `${code}\nexport {};\n`);
      let script = /<script[^>]*>([\s\S]*?)<\/script>/.exec(code!)![1]!;
      if (language === "vue") {
        script = `declare function defineProps<T>(): Readonly<T>;\n${script}`;
        if (code!.includes("<AxyloLine")) script += '\nconst given: InstanceType<typeof AxyloLine>["$props"] = { options: props.options, features };';
      } else {
        const params = /use:axyloLine=\{(\{ options, features(?:, tooltip)? \})\}/.exec(code!)?.[1];
        expect(params, "the action's parameters").toBeDefined();
        if (code!.includes("{#snippet tooltip(hover)}"))
          script += '\ndeclare const tooltip: import("svelte").Snippet<[import("@axylo/svelte").HoverReading<import("axylo/charts/line").LinePoint>]>;';
        script = `declare function $props<T>(): T;\n${script}\nconst action = axyloLine(document.body, ${params});\naction.update(${params});\naction.destroy();`;
      }
      fs.writeFileSync(path.join(directory, `${i}.ts`), `${script}\nexport {};\n`);
    });
    const jsx = page === "solid" ? { jsx: "preserve", jsxImportSource: "solid-js-v1" }
      : { jsx: "react-jsx", ...(page === "preact" && { jsxImportSource: "preact" }) };
    expect(await check(page, [`snippets/${page}/*`], jsx)).toBe("");
  });
});

it("lists exactly the named charts each framework package exports", () => {
  const overview = read("pages/frameworks.md");
  for (const name of frameworks) {
    const source = fs.readFileSync(path.join(repoRoot, "packages", name, "src/index.ts"), "utf8");
    const barrel = /export \{([^}]*)\} from "\.\/charts\.js"/.exec(source)![1]!;
    const prefix = name === "svelte" ? "axylo" : "Axylo";
    const exported = [...barrel.matchAll(new RegExp(`^  (${prefix}[A-Z]\\w+),$`, "gm"))].map((m) => m[1]!).sort();
    const charts = overview.slice(overview.indexOf("## Named charts"));
    const documented = [...charts.matchAll(new RegExp(`\`(${prefix}(?!Chart)[A-Z]\\w+)\``, "g"))].map((m) => m[1]!).sort();
    expect(documented, name).toEqual(exported);
  }
});

it("shows the examples of the repository's README as they are", () => {
  const readme = fs.readFileSync(path.join(repoRoot, "README.md"), "utf8").replace(/\r\n/g, "\n");
  for (const name of ["line-defaults", "line-features"]) expect(readme).toContain("```ts\n" + read("examples", `${name}.ts`) + "```");
});

it("gives the measured sizes of those examples in the README", async () => {
  const readme = fs.readFileSync(path.join(repoRoot, "README.md"), "utf8");
  const size = async (file: string) => kib(await downloadSize(file));
  const css = kib(gzipSync(fs.readFileSync(path.join(repoRoot, "packages/axylo/dist/style.css")), { level: 9 }).length);
  expect(readme).toContain(`The page downloads ${await size("examples/line-defaults.ts")} of JavaScript, minified and gzipped, and a ${css} stylesheet.`);
  expect(readme).toContain(`the page downloads ${await size("examples/line-features.ts")} of JavaScript. Without any, it is ${await size("home/steps/draw.ts")}, and with a tooltip, zoom and streaming ${await size("home/steps/follow.ts")}.`);
});
