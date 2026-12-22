# Axylo maintenance

The canonical repository is [gqsnt/axylo](https://github.com/gqsnt/axylo). The local `axylo` working directory uses that origin. The previous implementations remain private archived repositories: `axylo-legacy-v1`, `axylo_2`, `axylo_3`, and `axylo-fresh-20261030`.

Merged local branch tips are recorded in [the archived refs list](archived-local-refs.txt). Unmerged branches and checked-out worktrees were not removed.

## Public site

GitHub Pages builds from `main` via `.github/workflows/pages.yml`.

- `apps/showcase` is the project presentation and interactive experiences; `apps/showcase/performance` publishes a compact explorer of the original C100 measurements.
- `apps/docs` builds the existing consumer-tested documentation from packed packages.
- `apps/gallery` builds the extended showcase and chart lab.
- `scripts/assemble-pages.mjs` combines these outputs and a measured bundle evidence page.
- The Pages artifact includes the preview tarballs of the three packed-test packages and direct script/CSS assets, checked against the size receipt. A preview is not an npm registry release. The nine workspace packages remain version 0.0.0 until tarball and peer-compatibility gates are complete.

## Evidence and research

The tag [archive/pre-public-cleanup-2026-12-22](https://github.com/gqsnt/axylo/tree/archive/pre-public-cleanup-2026-12-22) preserves the complete research tree at the last pre-presentation commit. Keep architecture decisions, performance methodology, test fixtures and relevant evidence accessible; do not confuse earlier checkpoints with the current code.

`bench/history` now tracks only the historical regression fixture and its two noise bands; 295 other raw sessions are in the archive tag, and their original local files were preserved. See [the archive recovery instructions](../bench/history/README.md). `docs/progress`, `research` and `reviews` remain because some files are referenced by live tests, reports or documentation. A clean public entry point is not a reason to rewrite history or lose verifiable evidence.

## Release gate

Require a fresh lockfile install and type, unit, packed consumer, browser, size, benchmark and accessibility checks. Re-run comparisons and report the revision, environment, lens, sample count and correctness admission. Avoid publishing comparative performance results from a partial preview or a dirty historical checkout. All satellite tarball dry runs include their MIT license. Complete framework real-peer consumer tests and coordinated versioning before registry publication. The legacy acceptance matrix and journeys index still cite the pre-vNext files and removed entrypoints; the separate strict Release evidence audit workflow is intentionally not an assertion that the current preview passes acceptance.

Bench v3 pins Chrome 158. A fresh matched-feature run of the public revision was refused on the local Chrome 159 installation, as intended by the protocol. Requalify the browser profile and measure both arms on the same supported version before publishing new comparative timing. The current packed-size evidence is independent of that timing protocol. All original C100 raw JSONs (compressed), Markdown and HTML reports are stored as checksum-verified [evidence-only release assets](https://github.com/gqsnt/axylo/releases/tag/evidence/c100-bench-v3), not in the Git checkout.
