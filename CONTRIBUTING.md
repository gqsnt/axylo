# Contributing

Bug reports, questions and pull requests are welcome. For a larger change, open an issue first, so we can agree on the shape before you spend time on it.

## Set up

You need [Node](https://nodejs.org) 22.18 or later and Google Chrome.

```sh
npm ci
npm run build
npm test
```

Build once before anything else: the framework packages, the website and some tests use the built core. npm owns the lockfile. If you prefer Bun, `bun install` and `bun run <script>` work too; leave `bun.lock` out of your commit.

## Find your way

| Directory | Contents |
|---|---|
| `packages/axylo` | The library. `charts` holds a driver per chart type, `features` the opt-in features, `shell` the lifecycle and accessibility they share, `theme` the colours and stylesheet |
| `packages/*` | The framework packages, server rendering and the custom element |
| `examples` | Complete apps to copy, one per framework |
| `website` | The home page, documentation, gallery and benchmark page |
| `benchmarks` | The comparison with other libraries |
| `tests` | Tests of what npm would publish: `packed` inspects the tarballs, `consumers` installs them |
| `scripts` | Build, packing, type checks and size limits |

[docs/design.md](docs/design.md) explains the decisions behind the code.

## Everyday commands

| Command | |
|---|---|
| `npm run build` | Build every package |
| `npm run typecheck` | Check the types of every package |
| `npm test` | Unit tests. `npx vitest packages/axylo/test/charts/line.test.ts` watches one file |
| `npm run docs:dev` | Serve the website and rebuild it as you edit |
| `npm run example react` | Run an example app on your build (or `bun run example react` with Bun) |
| `npm run size` | Measure what users download. `-- --check` compares with the limits |
| `npm run check` | Everything below, in order. Run it before a pull request |

These need a build and Chrome:

| Command | |
|---|---|
| `npm run test:browser` | The website, its examples and its accessibility |
| `npm run test:packed` | The published files: contents, types, bundlers, tree shaking |
| `npm run test:packed:browser` | The published files in a browser: interaction, export, Content Security Policy |
| `npm run test:consumers` | The example apps, installed with npm and with Bun on the oldest and newest supported frameworks. Needs a network connection and Bun |

## What we look for

- **A test that fails without your change.** Expected values come from the input or a specification, not from the output of the code.
- **The keyboard and the table.** A new chart or feature can be read without a pointer, and works in dark mode and forced colours.
- **Bytes.** Every export has a limit in `scripts/size-caps.json`. Raise one only when the change is worth it, and say why.
- **An example.** Documentation examples in `website/examples` run in the tests. A change to the API updates them.
- **A line in [CHANGELOG.md](CHANGELOG.md)** when users will notice.

## Releasing

The nine packages share a version.

1. Run `node scripts/version.mjs 1.1.0 && npm install`, which also moves the examples to that version, and date the entry in the changelog.
2. Merge that once CI passes.
3. Run the **Release** workflow by hand on `main` and choose its **mode**. Every mode first runs all the checks and keeps the tested tarballs as an artifact.

   | Mode | |
   |---|---|
   | `dry-run` (default) | Stops there. Nothing reaches npm |
   | `stage` | Stages the tarballs on npm with provenance. Each package goes live once a maintainer approves it with two-factor authentication |
   | `publish` | Publishes the tarballs with provenance straight away |

   On a branch other than `main`, `stage` and `publish` also stop after the checks. A run that stops halfway can be repeated: versions already on npm are skipped.
4. Tag the commit.

The job that stages or publishes runs in the `npm` environment of the repository settings, which holds the `NPM_TOKEN` secret. Give that environment a required reviewer: without one, publishing does not wait for approval.
