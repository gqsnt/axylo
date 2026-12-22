# Axylo benchmarks

There are two complementary tools, with one current public comparison protocol.

## Reference benchmark (v3)

`ref/` is the current comparison suite. It defines 30 workloads, five comparison lenses, two GPU densities and other profiles, and a bare-SVG reference. It records exact revision, browser and package versions, metric availability, paired costs, and visual evidence. The [manifest](ref/spec/v3/manifest.mjs) is hashed; changes to its inputs define a different protocol identity.

```sh
npm ci
npm --prefix bench ci
npx vitest run --config bench/ref/vitest.config.ts
node bench/ref/run.mjs --help
```

Use a new output path and a supported machine profile for a new run:

```sh
node bench/ref/run.mjs --profiles desktop-gpu --lenses match-uplot   --arms axylo,uplot --only line-1x100k,multi-24x-line   --runs 7 --warmup 2 --trace-runs 3 --gallery none   --out bench/ref/results/current-comparison.json
```

The current v3 protocol pins Chrome 158. Requalify the protocol before comparing another browser version. Do not equate total CPU, first-visible wall checkpoints and physical presentation latency, or use timeouts and unavailable measurements as zero-valued wins.

- [Public performance summary](https://gqsnt.github.io/axylo/performance/)
- [Full interactive evidence](https://gqsnt.github.io/axylo/performance/explorer/)
- [Checksummed original C100 reports and raw data](https://github.com/gqsnt/axylo/releases/tag/evidence/c100-bench-v3)

## Lower-level regression and measurement harness

`build.mjs`, `run.mjs`, `analyze.mjs`, `src/`, `lib/` and `test/` support sealed-build byte parity, deterministic input fixtures, renderer/correctness admission, randomized paired comparison, noise controls and regression verification. These remain active, not an alternate Axylo library.

```sh
node --test bench/test/*.test.mjs
node --test --test-concurrency=1 bench/test/browser/*.test.mjs
node bench/run.mjs --baseline uplot --candidate axylo --workload first --size 1x100000
```

Use explicit historical checkouts for obsolete renderer experiments and V2 reference comparisons. The small [regression fixtures](test/fixtures/) preserve historical bytes required by current tests. New run histories, generated reports and sealed artifacts are ignored locally.

## Bundle sizes

From the repository root, run `npm run build && npm run size -- --check`. The generated `size-latest.json` receipt is ignored locally and produced from actual packed consumer bundles. The public Pages build regenerates it from a clean revision.

## Historical tools and runs

The [pre-v1 archive](https://github.com/gqsnt/axylo/tree/archive/pre-v1-cleanup-2026-12-22/bench) retains the original benchmark code and reports, including the V2 reference suite, C6 report generator, renderer decision CLI and prior sessions. The earlier [research baseline](https://github.com/gqsnt/axylo/tree/archive/pre-public-cleanup-2026-12-22/bench/history) holds the full raw November benchmark records. Use a disposable checkout of an archive tag to replay those historical experiments; do not copy all of their output into current Git.
