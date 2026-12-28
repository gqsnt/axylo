# `@axylo/framework-core`

## Install

For registry installation, once all matching 1.0.0 packages are available:

```sh
npm install axylo@1.0.0 @axylo/ssr@1.0.0 @axylo/framework-core@1.0.0
```

For local testing before registry availability, use [matching local packages and peer versions](https://gqsnt.github.io/axylo/docs/frameworks.html#source-build-and-local-packages).

Load `axylo/style.css` once on the client. If TypeScript checks side-effect imports and your bundler supplies no CSS types, add `declare module "axylo/style.css";` to an application `.d.ts` file or use a stylesheet link.

The compatibility bounds apply to the documented client lifecycle; tested versions and unqualified combinations are listed in the integration guide.

Shared lifecycle, event, and hydration utilities for Axylo framework adapters.
The framework supplies an `HTMLElement`, a chart driver, and the driver's
options.

- `createAxyloController(container, config)` mounts a chart or hydrates an
  existing server frame. The controller exposes `chart`, `update(nextConfig)`,
  `resize(width?, height?)`, and `destroy()`. Replacing the options object
  updates the chart in place. A size change resizes it, and changing the driver,
  features, theme, or focusability remounts it. The optional `onReady` callback
  receives the chart after it becomes ready.
- `bindFrameworkEvents(chart, getEvents)` forwards the events listed in
  `SHELL_EVENTS` to the callbacks returned by `getEvents()`. That list contains
  `focus`, `select`, `hover`, `view`, and `diagnostic`. Call the returned
  function to unsubscribe.
- `mountOrHydrate(container, driver, mountOptions, hydrate?)` returns the chart
  handle. It attempts hydration when a direct child has the `data-axylo-ssr`
  marker, which you can check with `hasSsrFrame(container)`. Pass `false` as the
  fourth argument to mount directly. For the controller, set `hydrate: false`
  in its config.
- `createDriverConfig(driver, configWithoutDriver)` builds a typed
  `AxyloControllerConfig` with types inferred from the driver.

For an adapter, create the controller when its host mounts, pass full config
objects on updates, and call `destroy()` when the host is removed. Use the event
and hydration helpers when managing a chart handle directly.
