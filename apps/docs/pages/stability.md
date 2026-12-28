# Stability and releases

The nine workspace packages are unpublished `1.0.0` candidates. The documented exports and compatibility ranges define their intended stable boundary. Use documented package exports and the public declarations. ESM has production and development conditions. Core also ships script-tag builds, the full `axylo/style.css` stylesheet (alias `axylo/axylo.css`) and `axylo/base.css`. Internal files and generated chunk names can change. There is no CommonJS build.

## Experimental features

`axylo/charts/line-base` remains experimental and excluded from the stable API promise. The five framework adapters and shared controller use the documented client lifecycle and bounded peer ranges; framework-native SSR/hydration and every compiler or wrapper combination are not certified. See [integration coverage](frameworks.md) and [project status](../../../docs/status.md) for the outstanding release review.

## Size and memory

The table shows production consumer bundle measurements when the recorded package integrity matches the package used for this build.

[table: sizes](../../../bench/size-latest.json)

## Licence

The package manifest declares the MIT licence. [Package metadata](../../../packages/axylo/package.json)
