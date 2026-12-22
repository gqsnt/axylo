# Axylo v1-oriented source preview

Axylo now has a single canonical repository, a freely hosted [public site](https://gqsnt.github.io/axylo/), interactive experiences, [framework integration guides](https://gqsnt.github.io/axylo/docs/frameworks.html), and a [complete performance presentation](https://gqsnt.github.io/axylo/performance/).

## What is available

- The core package, SSR and Web Components have packed-consumer verification. The Pages preview exposes their tarballs; the framework adapters are source previews.
- React, Vue, Svelte, Solid and Preact share a framework-neutral adapter runtime. Their public guides are checked against the actual APIs and peer type fixtures. Peer ranges are declarations, not a fully certified framework runtime matrix.
- The [bundle receipt](https://gqsnt.github.io/axylo/benchmarks/) is rebuilt from the deployed clean commit and checked against the 72 gzip-9 caps.
- The C100 timing comparison is a named historical checkpoint, not a measurement of every subsequent commit. [Original raw results and reports](https://github.com/gqsnt/axylo/releases/tag/evidence/c100-bench-v3) are checksum-verified.

## Release boundary

Workspace versions remain `0.0.0` until a coordinated versioned release is deliberately prepared. This is the cleaned v1-oriented source tree, not a stable v1 npm release. Check the [current CI run](https://github.com/gqsnt/axylo/actions/workflows/ci.yml) and the [separate strict versioned-release evidence audit](https://github.com/gqsnt/axylo/actions/workflows/release-evidence.yml).

The latter still contains legacy pre-vNext acceptance citations that require an honest migration before a stable acceptance claim. Framework real-peer consumer coverage also needs qualification before registry release. The older campaign status is preserved verbatim in the [archive](https://github.com/gqsnt/axylo/blob/archive/pre-v1-cleanup-2026-12-22/STATUS.md).
