# Axylo maintenance

The canonical repository is [gqsnt/axylo](https://github.com/gqsnt/axylo). The local `axylo` working directory uses that origin. The previous implementations remain private archived repositories: `axylo-legacy-v1`, `axylo_2`, `axylo_3`, and `axylo-fresh-20261030`.

## Public site

GitHub Pages builds from `main` via `.github/workflows/pages.yml`.

- `apps/showcase` is the static presentation and interactive chart experiences. `apps/showcase/performance` presents the historical C100 evidence and a separate detailed explorer.
- `apps/docs` builds the consumer-tested documentation, including the framework integration guides.
- `apps/gallery` builds the extended showcase and chart lab.
- `scripts/assemble-pages.mjs` combines these outputs and a current measured bundle receipt.

Pages includes the preview tarballs of the three packed-test packages and direct script/CSS assets, checked against the size receipt. No stable npm registry release has been published. The workspace version remains 0.0.0 until a coordinated release is prepared.

## Current development and release checks

```sh
npm ci
npm --prefix bench ci
npm run build
npm run typecheck
npm test
npm run test:dist
npm run size -- --check
```

See [CI](https://github.com/gqsnt/axylo/actions/workflows/ci.yml) for Linux, Windows and macOS verification including browser and benchmark regression checks. [Benchmark guide](../bench/README.md) documents the current V3 comparison suite and lower-level tests.

The [legacy release-evidence audit](https://github.com/gqsnt/axylo/actions/workflows/release-evidence.yml) remains independent and strict on version tags and manual runs. Its older pre-vNext test citations need a deliberate evidence migration; do not relabel source-preview verification as 1.0 acceptance. Framework real-peer consumer tests and coordinated versioning remain release work.

## Recoverable archive

- [Pre-v1 cleanup tag](https://github.com/gqsnt/axylo/tree/archive/pre-v1-cleanup-2026-12-22): exact original working tree, old reviews, research, rehearsal tooling, campaign ledgers, old benchmark implementations and reports. Current tests retain only the necessary historical fixtures and cited evidence.
- [Research baseline tag](https://github.com/gqsnt/axylo/tree/archive/pre-public-cleanup-2026-12-22): complete pre-presentation benchmark run records, including the 295 large raw JSON files.
- [C100 original evidence release](https://github.com/gqsnt/axylo/releases/tag/evidence/c100-bench-v3): original compressed raw JSON, Markdown and HTML reports, SHA-256 checksums. This is evidence, not a software release.
- [Archived local refs](archived-local-refs.txt): names and hashes of merged local branches previously pruned. Unmerged worktrees were not removed.

For historical replay, use a detached worktree of the relevant archive tag. The original local directories and ignored generated output were moved intact into `.prism-cache/axylo-v1-archive-20261222/` rather than deleted. The path map there identifies retained fixtures. Old generated acceptance results and the old size receipt were preserved there too; a clean checkout regenerates the receipt from its own packed build. The current C100 raw output remains in the local reference results directory for reproducibility.

The current tree should contain functioning source, tests, current documentation, maintained benchmark implementations, and compact evidence; old campaign outputs are not parallel versions of Axylo.
