# Axylo v1 candidate status

**Unpublished.** The current candidate covers `axylo`, `@axylo/ssr` and `@axylo/web-components` at `1.0.0`. Core works independently. The other two use core as a peer. All three are MIT, ESM with declarations, and have no runtime dependency installs beyond that peer. The [quickstart](../README.md#quickstart) uses a local tarball. The [Pages package list](https://gqsnt.github.io/axylo/benchmarks/) follows the deployed revision.

The public boundary is the documented exports, subject to the [stability notes](../apps/docs/pages/stability.md). The low-level `axylo/charts/line-base` entry remains experimental. React, Vue, Svelte, Solid, Preact and `@axylo/framework-core` are experimental local packages at `1.0.0-alpha.1`, outside the v1 publication set.

## Current release evidence

[Candidate CI](../.github/workflows/v1-candidate.yml) runs manually and on `v1.*` tags with Node 24 and system Chrome on Linux. It never publishes. [Ordinary CI](../.github/workflows/ci.yml) covers Linux, macOS and Windows. The table maps the candidate to checks that must run. [The test runner](../scripts/release-tests.mjs) executes whole Vitest configurations and rejects absent, empty, skipped or failing results in its required files.

| Area | Evidence required on the candidate commit |
|---|---|
| Package and API | Build all workspaces, typecheck including `docs/api`, check core distribution closure and the three-package notice inventory. |
| Core behaviour | Unit and property tests including `shell-contracts`, `shell-runtime`, `vnext-line`, `c15-four-charts`, `vnext-k4-delta-stream`, `vnext-sync-export` and `w7-a11y-keyboard` in [core tests](../packages/axylo/test/). |
| Server and element | [Adoption](../packages/ssr/test/adoption.test.ts), [custom element lifecycle](../packages/web-components/test/web-components.test.ts), packed `satellites` in Node and `c3-ecosystem.browser` for hydration, light and shadow DOM. |
| Installation and styles | [Packed tests](../tests/dist/) cover exact contents, MIT and origins, strict types under Bundler and NodeNext, CSS, conditions, tree shaking, real bundlers and first-chart snippets. The [outside-workspace consumer](../tests/release/consumer.mjs) also installs the three packages alone, imports in Node and renders SVG. |
| Browser | Packed `first-chart.browser`, `vnext-all-charts.browser`, `csp.browser`, `export.browser` and `lifecycle.browser` exercise drawing, keyboard readings, tables, axe checks, CSP, export and teardown. See [accessibility limits](../apps/docs/pages/conformance.md). |
| Documentation | Checked site build from tarballs and [docs tests](../apps/docs/test/) for source snippets, SSR examples, rendered examples, diagnostics and site navigation. |
| Size and methodology | `size -- --check` enforces 72 packed gzip-9 budgets. Freshness requires clean HEAD. [Bench v3](../bench/ref/test/) checks the plan, parity and measurement protocol. [Harness tests](../bench/test/) exercise Node and browser instrumentation. |
| Experimental integrations | The [packed smoke test](../tests/release/mount.js) uses real peers in an isolated offline application. It must pass for the versions documented in [framework integrations](../apps/docs/pages/frameworks.md). |

The [bundle receipt](https://gqsnt.github.io/axylo/benchmarks/) identifies the deployed commit. [C100 timings and memory](https://gqsnt.github.io/axylo/performance/) remain historical measurements at their recorded revision. The protocol checks produce no new timing claim.

## Outstanding acceptance and ownership

**Stable sign-off remains blocked.** The [original release plan](03-plan-typescript-release.md) requires the acceptance matrix and independent review. The [legacy diagnostic workflow](../.github/workflows/release-evidence.yml) still fails on pre-vNext paths such as `packages/axylo/test/browser/acceptance/l-legibility.browser.test.ts` and missing diagnostic citations. Its static check alone cannot certify release. The [strict checker](../acceptance/README.md) still needs migrated criterion and journey evidence, current clean provenance, cross-engine results and review of outstanding measurements, gaps and rehearsals. No criterion has been waived by the current checks.

The owner must resolve that migration and review, verify npm name and scope permissions and authorize release actions separately. Registry lookups do not establish control. See the [release procedure](maintainers.md#cutting-the-release) and [historical status](https://github.com/gqsnt/axylo/blob/archive/pre-v1-cleanup-2026-12-22/STATUS.md).
