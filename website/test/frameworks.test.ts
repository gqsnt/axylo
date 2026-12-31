/**
 * The code in the framework tabs is generated, so it is compiled: every variant of every example that has tabs, against
 * the declarations of the built packages. Needs built packages.
 */
import { execFile } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { promisify } from "node:util";
import { beforeAll, expect, it } from "vitest";
import { pages } from "../data/nav.mjs";
import { examplesDir } from "../lib/examples.mjs";
import { frameworkVariants } from "../lib/frameworks.mjs";
import { cacheDir, repoRoot, websiteRoot } from "../lib/repo.mjs";

const root = path.join(cacheDir, "frameworks");
const read = (name: string) => fs.readFileSync(path.join(examplesDir, `${name}.ts`), "utf8");
const tabbed = pages.flatMap(({ page, kinds }) =>
  [...fs.readFileSync(path.join(websiteRoot, "pages", `${page}.md`), "utf8").matchAll(/^\[frameworks: ([\w-]+)\]/gm)].map((m) => ({ page, chart: kinds ? page : "line", example: m[1]! })));

beforeAll(() => {
  fs.rmSync(root, { recursive: true, force: true });
  for (const { page, chart, example } of tabbed) for (const { label, code } of frameworkVariants(read(example), chart)) {
    const directory = path.join(root, label.toLowerCase());
    fs.mkdirSync(directory, { recursive: true });
    const script = /<script[^>]*>([\s\S]*?)<\/script>/.exec(code)?.[1];
    const own = label === "Vue" ? (() => {
      const component = /<(Axylo\w+)/.exec(code)![1]!;
      const driver = /:driver="(\w+)"/.exec(code)?.[1];
      // The generic component infers its types from the driver, as the template compiler has it do.
      return `${script}\n${driver ? `new ${component}({ driver: ${driver}, options, features });` : `const given: InstanceType<typeof ${component}>["$props"] = { options, features };`}`;
    })() : label === "Svelte" ? (() => {
      const [, action, parameters] = /use:(\w+)=\{(\{.*\})\}/.exec(code)!;
      return `${script}\n${action}(document.body, ${parameters});`;
    })() : code;
    fs.writeFileSync(path.join(directory, `${page}.${script === undefined ? "tsx" : "ts"}`), `${own}\nexport {};\n`);
  }
});

it("gives every chart page tabs, and getting started", () => {
  expect(tabbed.map((t) => t.page).sort()).toEqual([...pages.filter((p) => p.kinds && p.page !== "compact").map((p) => p.page), "getting-started"].sort());
});

it.each(["react", "vue", "svelte", "solid"])("the %s code type-checks", { timeout: 60_000 }, async (framework) => {
  const project = path.join(root, `tsconfig.${framework}.json`);
  fs.writeFileSync(project, JSON.stringify({
    compilerOptions: {
      target: "ES2022", module: "ESNext", moduleResolution: "Bundler", lib: ["ES2022", "DOM", "DOM.Iterable"], types: [],
      strict: true, noUncheckedIndexedAccess: true, noUncheckedSideEffectImports: true, isolatedModules: true, noEmit: true, noUnusedLocals: framework === "react" || framework === "solid",
      ...(framework === "solid" ? { jsx: "preserve", jsxImportSource: "solid-js-v1" } : { jsx: "react-jsx" }),
    },
    include: [`${framework}/*`],
  }));
  const compiler = path.join(repoRoot, "node_modules/typescript/bin/tsc");
  expect(await promisify(execFile)(process.execPath, [compiler, "-p", project]).then(() => "", (error) => error.stdout + error.stderr)).toBe("");
});

it("keeps the features the root function adds", () => {
  const react = (example: string, chart: string) => frameworkVariants(read(example), chart)[0]!.code;
  expect(react("line-defaults", "line")).toContain("[...interactive(), legend({ minItems: 2 })]");
  expect(react("pie-basic", "pie")).toContain("[...interactive(), legend()]");
  expect(react("treemap-basic", "treemap")).toContain("const features = interactive();");
  expect(react("slope-basic", "slope")).toContain("const features = interactive();");
});
