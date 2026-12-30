# Examples

Each directory is a complete project with its own `package.json`. Copy one as a starting point.

| Example | What it shows | Try online |
| --- | --- | --- |
| [vanilla](vanilla) | A small dashboard in TypeScript: line, bar and donut, updated in place | [StackBlitz](https://stackblitz.com/github/gqsnt/axylo/tree/main/examples/vanilla) |
| [react](react) | Line chart in React 18/19 with a range switch | [StackBlitz](https://stackblitz.com/github/gqsnt/axylo/tree/main/examples/react) |
| [vue](vue) | Line chart in Vue 3 with a range switch | [StackBlitz](https://stackblitz.com/github/gqsnt/axylo/tree/main/examples/vue) |
| [svelte](svelte) | Line chart in Svelte 5 with a range switch | [StackBlitz](https://stackblitz.com/github/gqsnt/axylo/tree/main/examples/svelte) |
| [solid](solid) | Line chart in Solid with a range switch | [StackBlitz](https://stackblitz.com/github/gqsnt/axylo/tree/main/examples/solid) |
| [preact](preact) | Line chart in Preact with a range switch | [StackBlitz](https://stackblitz.com/github/gqsnt/axylo/tree/main/examples/preact) |
| [web-component](web-component) | The same chart as an `<axylo-chart>` element | [StackBlitz](https://stackblitz.com/github/gqsnt/axylo/tree/main/examples/web-component) |
| [ssr](ssr) | A Node server that renders the chart, and a client that adopts its markup under a strict Content Security Policy | [StackBlitz](https://stackblitz.com/github/gqsnt/axylo/tree/main/examples/ssr) |
| [script-tag](script-tag/index.html) | One HTML file, no build step | — |

## Running one

```sh
npx degit gqsnt/axylo/examples/react my-chart
cd my-chart
npm install   # or: pnpm install / bun install / yarn install
npm run dev
```

To run an example against a local build of this repository instead:

```sh
npm ci
npm run build
npm run example react            # or: bun run example react
node examples/run.mjs react --pnpm
```

That installs the example from a local registry serving the packages you just built.
[`npm run test:consumers`](../tests/consumers/run.mjs) installs every example the same way, with npm and with Bun,
and checks it in a browser.
