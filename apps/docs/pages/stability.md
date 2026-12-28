# Stability and releases

The unpublished `1.0.0` candidates are `axylo`, `@axylo/ssr` and `@axylo/web-components`. Use documented package exports and the public declarations. ESM has production and development conditions. Core also ships script-tag builds, the full `axylo/style.css` stylesheet (alias `axylo/axylo.css`) and `axylo/base.css`. Internal files and generated chunk names can change. There is no CommonJS build.

## Experimental features

`axylo/charts/line-base` is experimental. The five framework adapters and shared controller are unpublished `1.0.0-alpha.1` packages. Their APIs can change. See [integration coverage](frameworks.md) for the runtime checks and declared peer ranges, and [project status](../../../docs/status.md) for the outstanding release review.

## Size and memory

The table shows production consumer bundle measurements when the recorded package integrity matches the package used for this build.

[table: sizes](../../../bench/size-latest.json)

## Licence

The package manifest declares the MIT licence. [Package metadata](../../../packages/axylo/package.json)
