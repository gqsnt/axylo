# Axylo v1 candidate status

**Unpublished.** The current candidate covers all nine packages at `1.0.0`: core, SSR, Web Components, shared framework controller and React, Vue, Svelte, Solid and Preact adapters. Core works independently. The others have only documented peers, not bundled framework runtimes. All are MIT and ESM with declarations. The [quickstart](../README.md#quickstart) uses a local tarball. The [Pages package list](https://gqsnt.github.io/axylo/benchmarks/) follows the deployed revision.

The public boundary is the documented exports, subject to the [stability notes](../apps/docs/pages/stability.md). The low-level `axylo/charts/line-base` entry remains experimental. The ordinary documented adapter lifecycle is in the v1 candidate; native framework SSR/hydration and all compiler/JSX/template combinations remain unqualified. See the [bounded peer ranges and exact tested versions](../apps/docs/pages/frameworks.md).

## Current release evidence

[Candidate CI](../.github/workflows/v1-candidate.yml) runs manually and on `v1.*` tags with Node 24 and system Chrome on Linux. It never publishes. [Ordinary CI](../.github/workflows/ci.yml) covers Linux, macOS and Windows. The table maps the candidate to checks that must run. [The test runner](../scripts/release-tests.mjs) executes whole Vitest configurations and rejects absent, empty, skipped or failing results in its required files.

| Area | Evidence required on the candidate commit |
|---|---|
| Package and API | Build all workspaces, typecheck including `docs/api`, check core distribution closure and the nine-package notice inventory. |
| Core behaviour | Unit and property tests including `shell-contracts`, `shell-runtime`, `vnext-line`, `c15-four-charts`, `vnext-k4-delta-stream`, `vnext-sync-export` and `w7-a11y-keyboard` in [core tests](../packages/axylo/test/). |
| Server and element | [Adoption](../packages/ssr/test/adoption.test.ts), [custom element lifecycle](../packages/web-components/test/web-components.test.ts), packed `satellites` in Node and `c3-ecosystem.browser` for hydration, light and shadow DOM. |
| Installation and styles | [Packed tests](../tests/dist/) cover exact contents, MIT and origins, strict types under Bundler and NodeNext, CSS, conditions, tree shaking, real bundlers and first-chart snippets. The [outside-workspace consumer](../tests/release/consumer.mjs) also installs the three packages alone, imports in Node and renders SVG. |
| Browser | Packed `first-chart.browser`, `vnext-all-charts.browser`, `csp.browser`, `export.browser` and `lifecycle.browser` exercise drawing, keyboard readings, tables, axe checks, CSP, export and teardown. See [accessibility limits](../apps/docs/pages/conformance.md). |
| Documentation | Checked site build from tarballs and [docs tests](../apps/docs/test/) for source snippets, SSR examples, rendered examples, diagnostics (including AX130 strict limits and narrow AX142 fallback), 320px page layout and site navigation. |
| Size and methodology | `size -- --check` enforces 72 packed gzip-9 budgets. Freshness requires clean HEAD. [Bench v3](../bench/ref/test/) checks the plan, parity and measurement protocol. [Harness tests](../bench/test/) exercise Node and browser instrumentation. |
| Framework integrations | The [packed consumer gate](../tests/release/consumer.mjs) installs all nine outside the workspace with real pinned peers, checks actual TypeScript declarations in Bundler and NodeNext mode, source/notice and peer import closure, production and development mount, geometry update in-place and disposal for the five adapters and controller, including React StrictMode and both Solid majors (including late-assigned plain host references). Exact test versions and limits: [framework integrations](../apps/docs/pages/frameworks.md). |

The [bundle receipt](https://gqsnt.github.io/axylo/benchmarks/) identifies the deployed commit. [C100 timings and memory](https://gqsnt.github.io/axylo/performance/) remain historical measurements at their recorded revision. The protocol checks produce no new timing claim.

## Reference-machine graph timing

The unchanged 2,000-node/4,000-edge Barnes–Hut holdout runs five complete prepare + fake-SVG-render samples after one untimed prepare. All five runs must reproduce the warm layout bit for bit. Ordinary hosted unit CI reports every sample and the median; the independent K3 test retains finite positions, monotonic edge-length relaxation, deterministic layout, and its coarse prepare budget. On the reference machine, **`npm run test:graph-perf` is a required release gate**: it runs the same test file with one worker and enforces the original median strictly below 100 ms. Its command, runtime environment and output must be recorded before release; a failing reference measurement blocks release.

On candidate `387352d`, a shared Windows runner measured 105.2639 ms while the full Ubuntu and macOS jobs passed (no graph-source change from the previous main). Wall time from a heterogeneous runner does not establish a regression or substitute for reference-machine evidence. The K7 Chrome ready/script timings and historic benchmark evidence are unchanged and are not this Node fake-SVG check.

The local reference command for this test-policy correction passed on 2026-12-28 (Node 24.21.0, Linux x64, Intel Core i5-13600K; load averages 4.40, 3.59, 3.05): samples **27.32, 23.54, 23.30, 29.32, 28.99 ms**, median **27.32 ms** (<100 ms). The ordinary focused test also passed with a reported median of 26.10 ms. These timings describe this local Node test, not a cross-host speedup or a new Chrome benchmark.

## Numeric and size correction before v1

The exact opposite finite extrema in a full line chart previously produced invalid SVG without diagnostics. The current gate checks drawable X and Y extrema (including constant/singleton cases), finite geometry and shared lookup at known pixel positions, as well as consistent blank labels across the readout, summary, table and SVG for null or omitted JavaScript labels. The ordinary finite projection path and public types are unchanged. Linear tick selection at an overflowing extent may omit ticks; values remain available in chart readouts and the data table. This covers automatic line-domain render and aligned lookup, not arbitrary-precision arithmetic, explicit narrow viewports with off-screen outlier neighbors, or the full extreme-span brush/zoom/annotation/streaming feature matrix.

The correctness change warrants a one-time, explicit exception to the fixed-size caps for exactly five packed artifacts; no new runtime dependency or comparative timing claim is introduced. Packed gzip-9 bytes on the same local build environment, before `b48be4a` and after the numeric/label fix; new ceilings are the first multiple of 64 B above the latter measurement.

| Packed artifact | Before | Old cap | After | New cap |
|---|---:|---:|---:|---:|
| Root line | 25,251 | 25,280 | 25,376 | 25,408 |
| Complete bundle | 119,596 | 119,616 | 119,735 | 119,744 |
| Lean line | 14,139 | 14,144 | 14,259 | 14,272 |
| Bubble | 15,089 | 15,104 | 15,107 | 15,168 |
| Script-tag JS plus CSS | 122,933 | 123,072 | 123,086 | 123,136 |

All other existing caps stay fixed. These are bundle measurements, not historical C100 CPU/memory data; no historical evidence was changed. The prior caps and measurements are retained here and at `b48be4a`. The current receipt and full test results must be produced from the final clean candidate.

## Outstanding acceptance and ownership

**Stable sign-off remains blocked.** The [original release plan](03-plan-typescript-release.md) requires the acceptance matrix and independent review. The [legacy diagnostic workflow](../.github/workflows/release-evidence.yml) still fails on pre-vNext paths such as `packages/axylo/test/browser/acceptance/l-legibility.browser.test.ts` and missing diagnostic citations. Its static check alone cannot certify release. The [strict checker](../acceptance/README.md) still needs migrated criterion and journey evidence, current clean provenance, cross-engine results and review of outstanding measurements, gaps and rehearsals. No criterion has been waived by the current checks. The [criterion-by-criterion migration ledger](evidence/v1-legacy-mapping.md) identifies current direct evidence, explicit changed contracts, unqualified claims and historical-only results for all 98 original criteria and 16 journeys; it is not a legacy strict pass.

The owner must resolve that migration and review, verify npm name and scope permissions and authorize release actions separately. Registry lookups do not establish control. See the [release procedure](maintainers.md#cutting-the-release) and [historical status](https://github.com/gqsnt/axylo/blob/archive/pre-v1-cleanup-2026-12-22/STATUS.md).
