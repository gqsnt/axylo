# Axylo maintenance

The canonical repository is [gqsnt/axylo](https://github.com/gqsnt/axylo). The local `axylo` working directory uses that origin. The previous implementations remain private archived repositories: `axylo-legacy-v1`, `axylo_2`, `axylo_3`, and `axylo-fresh-20261030`.

## Public site

GitHub Pages builds from `main` via `.github/workflows/pages.yml`.

- `apps/showcase` is the static presentation and interactive chart experiences. `apps/showcase/performance` presents the historical C100 evidence and a separate detailed explorer.
- `apps/docs` builds the consumer-tested documentation, including the framework integration guides.
- `apps/gallery` builds the extended showcase and chart lab.
- `scripts/assemble-pages.mjs` combines these outputs and a current measured bundle receipt.

Pages serves the three candidate tarballs and direct script/CSS assets from the clean deployed commit. Its manifest records each version, file list and SHA-512 integrity. These URLs can change.

## Current development and release checks

Start with Node 24, `npm ci`, `npm --prefix bench ci` and `npm run build`. Build before typechecking because the adapters use generated declarations. [Cross-platform CI](../.github/workflows/ci.yml) covers routine changes. The [candidate workflow](../.github/workflows/v1-candidate.yml) is the complete command list for a clean Linux runner with Chrome. See the [evidence map](status.md#current-release-evidence).

For a focused check after building, `node scripts/release-tests.mjs` accepts one of `unit`, `browser`, `dist`, `dist-browser` or `protocol`. It checks fresh Vitest results in a temporary directory. The workflow also runs the external consumer, size, documentation, and [benchmark harness](../bench/README.md) checks. A dirty checkout cannot produce a release receipt.

## Framework qualification

Run `npm run test:consumer` with a writable npm cache populated by the locked install. It packs the built packages, installs outside the workspace with scripts and network disabled, checks peer resolution and uses the installed Svelte compiler and real browser runtimes. Chrome is the default. `AXYLO_ENGINE=firefox` selects an already installed Playwright Firefox for an additional check.

The smoke scope is one production line chart per adapter and a standalone controller. It checks an SVG, accessible label change, preserved figure and removal from the retained host. The [peer list](../apps/docs/pages/frameworks.md) identifies exact versions. Source snippet tests still use peer declaration fixtures. Before graduating bindings, run separate clean packed apps at the minimum and current versions of each intended major, compile real consumer types and templates, and exercise framework-specific lifecycle replay, SSR and hydration where supported. Narrow unsupported peer declarations or fix failures, then review the evidence and version each binding separately.

## Cutting the release

1. Have the coordinator commit the reviewed candidate. Verify version alignment and internal peers in manifests, the lockfile, both dist fixtures and install examples. Keep `1.0.0-alpha.1` bindings out of the three-package cut.
2. Run the manual candidate workflow and cross-platform CI on that exact commit. Review the packed file lists, MIT licences, notices, size receipt, docs, and benchmark protocol results. Record the commit and tarball integrity for each package. Rebuild and requalify after any change.
3. Resolve the [legacy evidence blocker](status.md#outstanding-acceptance-and-ownership) with the owner. Follow the [strict acceptance procedure](../acceptance/README.md) and obtain independent review before a stable tag. A green candidate run alone cannot authorize release.
4. Confirm control of `axylo` and the `@axylo` scope, public access, registry destination and publishing identity. Get explicit owner approval for tagging, pushing and publishing. Tagging `v1.0.0` triggers both evidence workflows. Check both outcomes before publishing.
5. For an approved release, use only the verified tarballs, core first and then SSR and Web Components. Compare registry integrity with the reviewed files, install from the registry in a clean application and smoke-test the documented imports. Update registry instructions and release notes only after that succeeds.

## Recoverable archive

- [Pre-v1 cleanup tag](https://github.com/gqsnt/axylo/tree/archive/pre-v1-cleanup-2026-12-22): exact original working tree, old reviews, research, rehearsal tooling, campaign ledgers, old benchmark implementations and reports. Current tests retain only the necessary historical fixtures and cited evidence.
- [Research baseline tag](https://github.com/gqsnt/axylo/tree/archive/pre-public-cleanup-2026-12-22): complete pre-presentation benchmark run records, including the 295 large raw JSON files.
- [C100 original evidence release](https://github.com/gqsnt/axylo/releases/tag/evidence/c100-bench-v3): original compressed raw JSON, Markdown and HTML reports, SHA-256 checksums. This is evidence, not a software release.
- [Archived local refs](archived-local-refs.txt): names and hashes of merged local branches previously pruned. Unmerged worktrees were not removed.

For historical replay, use a detached worktree of the relevant archive tag. The original local directories and ignored generated output were moved intact into `.prism-cache/axylo-v1-archive-20261222/` rather than deleted. The path map there identifies retained fixtures. Old generated acceptance results and the old size receipt were preserved there too; a clean checkout regenerates the receipt from its own packed build. The current C100 raw output remains in the local reference results directory for reproducibility.

The current tree should contain functioning source, tests, current documentation, maintained benchmark implementations, and compact evidence; old campaign outputs are not parallel versions of Axylo.
