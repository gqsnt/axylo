import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { expect, it } from "vitest";

const require = createRequire(import.meta.url);
const docs = path.resolve(import.meta.dirname, "..");
const root = path.resolve(docs, "../..");
const read = (file: string) => fs.readFileSync(path.join(docs, file), "utf8");
const packages = ["react", "vue", "svelte", "solid", "preact"] as const;

it("documents only named wrappers actually exported by each source-preview barrel", () => {
  const overview = read("pages/frameworks.md");
  for (const name of packages) {
    const source = fs.readFileSync(path.join(root, "packages", name, "src/index.ts"), "utf8");
    const manifest = JSON.parse(fs.readFileSync(path.join(root, "packages", name, "package.json"), "utf8"));
    for (const chart of ["Line", "Area", "Bar", "Donut", "Histogram", "Pie", "Scatter", "Waterfall"]) {
      const symbol = (name === "svelte" ? "axylo" : "Axylo") + chart;
      expect(source).toContain(symbol);
      expect(overview).toContain(symbol);
    }
    for (const chart of ["Gauge", "Radar"]) {
      expect(source.includes("Axylo" + chart) || source.includes("axylo" + chart)).toBe(name === "react" || name === "vue");
    }
    const framework = name === "solid" ? "solid-js" : name;
    expect(overview).toContain(manifest.peerDependencies[framework].replace(">=", "≥ "));
    expect(read("pages/" + name + ".md")).toContain("@axylo/" + name);
  }
  expect(overview).toContain("not published to npm or included in those tarballs");
});

it("checks the framework documentation scripts and component props against the public adapter types", () => {
  // The workspace supplies peer type fixtures, not the complete framework runtimes or SFC compilers.
  // Compile the actual TS/TSX snippets. For Vue and Svelte, compile the script and check the wrapper
  // config used by the template; full framework template compilation/runtime remains a separate test.
  const cache = path.join(docs, ".cache");
  fs.mkdirSync(cache, { recursive: true });
  const dir = fs.mkdtempSync(path.join(cache, "framework-docs-"));
  const files: string[] = [];
  function write(name: string, text: string) {
    const file = path.join(dir, name);
    fs.writeFileSync(file, text);
    files.push(file);
  }
  try {
    expect(JSON.parse(fs.readFileSync(path.join(root, 'packages/axylo/package.json'), 'utf8')).exports['./style.css']).toBeDefined();
    write("jsx.d.ts", 'declare module "axylo/style.css" {} declare namespace JSX { interface Element {} type ElementType = string | ((props: never) => unknown); interface IntrinsicElements { div: { ref?: unknown; className?: string; class?: string; children?: unknown } } }');
    for (const page of ["frameworks", ...packages, "ssr-web-components"]) {
      const source = read("pages/" + page + ".md");
      let i = 0;
      for (const match of source.matchAll(/```(ts|tsx|vue|svelte)\n([\s\S]*?)```/g)) {
        const lang = match[1]!, code = match[2]!;
        if (lang === "ts" || lang === "tsx") {
          write(page + "-" + i++ + "." + lang, code);
        } else {
          const script = /<script[^>]*>([\s\S]*?)<\/script>/.exec(code)?.[1];
          expect(script, "script in " + page).toBeDefined();
          let check = script!;
          if (lang === "vue") {
            check = 'declare function defineProps<T>(): Readonly<T>;\n' + check;
            if (code.includes("<AxyloLine")) {
              check += '\nconst _chartProps: InstanceType<typeof AxyloLine>["$props"] = { options: props.options, features };';
            }
          } else {
            expect(code).toContain("use:axyloLine={{ options, features }}");
            check += '\nfunction verifyAction(host: HTMLElement) { const action = axyloLine(host, { options, features }); action.update({ options, features }); action.destroy(); }';
          }
          write(page + "-" + i++ + ".ts", check);
        }
      }
    }
    const src = (name: string, file = "index.ts") => path.join(root, "packages", name, "src", file);
    const paths = {
      axylo: [src("axylo")],
      "axylo/*": [src("axylo", "*.ts")],
      "@axylo/ssr": [src("ssr")],
      "@axylo/ssr/client": [src("ssr", "client.ts")],
      "@axylo/web-components": [src("web-components")],
      "@axylo/framework-core": [src("framework-core")],
      ...Object.fromEntries(packages.map(name => ["@axylo/" + name, [src(name)]])),
    };
    const peerDeclarations = ["react", "vue", "solid", "preact"].map(name => src(name, "peer-" + name + ".d.ts"));
    const project = path.join(dir, "tsconfig.json");
    fs.writeFileSync(project, JSON.stringify({
      compilerOptions: {
        target: "ES2022", module: "ESNext", moduleResolution: "Bundler",
        jsx: "preserve", lib: ["ES2022", "DOM", "DOM.Iterable"], types: [],
        strict: true, noUncheckedIndexedAccess: true, skipLibCheck: true, noEmit: true, paths,
      },
      files: [...files, src("axylo", "core/globals.d.ts"), ...peerDeclarations],
      include: [],
    }));
    expect(files.length).toBeGreaterThanOrEqual(10);
    const typescript = require.resolve("typescript/package.json");
    const compiler = path.resolve(path.dirname(typescript), require(typescript).bin.tsc);
    execFileSync(process.execPath, [compiler, "-p", project, "--noEmit"], { stdio: ["ignore", "inherit", "inherit"] });
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
