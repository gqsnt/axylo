# Raw benchmark sessions

New runs write their raw JSON records here; those records are ignored by Git by default. Keep a small, explicit fixture when a regression test needs the recorded bytes.

The 295 historical records formerly tracked on main are preserved, unchanged, in [archive/pre-public-cleanup-2026-12-22](https://github.com/gqsnt/axylo/tree/archive/pre-public-cleanup-2026-12-22/bench/history). The M1 replay regression and its two noise bands remain tracked here.

For full historical replay, use a checkout of the archive tag or restore the raw files into an existing checkout:

```sh
git archive archive/pre-public-cleanup-2026-12-22 bench/history | tar -xf -
```

The harness and comparison methodology remain in [bench/README.md](../README.md).
