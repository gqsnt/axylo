# Examples

Each directory is a complete project with its own `package.json`. Copy one as a starting point.

| Example | What it shows |
| --- | --- |
| [vanilla](vanilla) | A small dashboard in TypeScript: line, bar and donut, updated in place |
| [react](react), [vue](vue), [svelte](svelte), [solid](solid), [preact](preact) | The same line chart in each framework, with a range switch |
| [web-component](web-component) | The same chart as an `<axylo-chart>` element |
| [ssr](ssr) | A Node server that renders the chart, and a client that adopts its markup under a strict Content Security Policy |
| [script-tag](script-tag/index.html) | One HTML file, no build step |

## Running one

```sh
npx degit gqsnt/axylo/examples/react my-chart
cd my-chart
npm install   # or: pnpm install / bun install / yarn install
npm run dev
```

Axylo is not on npm yet, so for now run an example from this repository instead:

```sh
npm ci
npm run build
npm run example react            # or: bun run example react
node examples/run.mjs react --pnpm
```

That installs the example from a local registry serving the packages you just built.
[`npm run test:consumers`](../tests/consumers/run.mjs) installs every example the same way, with npm and with Bun,
and checks it in a browser.
