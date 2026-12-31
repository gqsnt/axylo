/**
 * The same chart in each framework, generated from an example that draws one chart into #chart. The components start
 * without features, so the ones the root function adds are listed. website/test/frameworks.test.ts compiles the result.
 */
import { parse } from '@babel/parser';
import { chartApi } from './api.mjs';

/** Charts the framework packages export by name. Any other is given to the generic component as a driver. */
const NAMED = new Set(['line', 'area', 'bar', 'scatter', 'histogram', 'waterfall', 'pie', 'donut', 'gauge', 'radar']);
const HEIGHT = 320;
const indent = (code, by) => code.replace(/^(?=.)/gm, by);

/** The parts of an example: its other imports, what it computes, the chart's options and its features. */
function read(source) {
  const { program } = parse(source, { sourceType: 'module', plugins: ['typescript'] });
  const text = node => source.slice(node.start, node.end);
  const imports = program.body.filter(n => n.type === 'ImportDeclaration');
  const last = program.body.at(-1);
  const call = last.type === 'VariableDeclaration' ? last.declarations[0].init : last.expression;
  const chart = call?.type === 'CallExpression' && call.callee.name;
  if (!chart || !/^document\.getElementById\("chart"\)!$/.test(text(call.arguments[0]))) throw new Error('The example does not end with one chart in #chart');
  const [, options, settings] = call.arguments;
  if (options.type !== 'ObjectExpression') throw new Error('The options of the example are not written in the call');
  // A line reads these only from the root, which the components do not use.
  if (chart === 'line' && options.properties.some(p => ['title', 'subtitle', 'source', 'time', 'unit'].includes(p.key.name))) throw new Error('The example uses options of the root line');
  const features = settings?.properties.find(p => p.key.name === 'features');
  if (settings && (settings.properties.length !== 1 || !features)) throw new Error('The example has settings other than features');
  const dedent = node => {
    const column = source.slice(source.lastIndexOf('\n', node.start) + 1, node.start).match(/^ */)[0];
    return text(node).replaceAll(`\n${column}`, '\n');
  };
  const own = imports.find(n => n.specifiers.some(s => s.local.name === chart));
  const others = own.specifiers.filter(s => s.local.name !== chart).map(text);
  return {
    chart,
    imports: [...(others.length ? [`import { ${others.join(', ')} } from ${text(own.source)};`] : []), ...imports.filter(n => n !== own && !text(n).includes('.css')).map(text)],
    prelude: source.slice(imports.at(-1).end, last.start).trim(),
    options: dedent(options),
    features: features && dedent(features.value),
  };
}

/** The features the root function of a chart adds, from what its description promises. */
function defaults(chart, doc) {
  const legend = /from two series, a legend/.test(doc) ? 'legend({ minItems: 2 })' : /a legend/.test(doc) ? 'legend()' : null;
  return {
    imports: [...(legend ? ['import { legend } from "axylo/features/chrome";'] : []), 'import { interactive } from "axylo/features/interactive";'],
    code: legend ? `[...interactive(), ${legend}]` : 'interactive()',
  };
}

/** `[{ label, language, code }]` for React, Vue, Svelte and Solid. `page` names the chart's entry in `axylo/charts`. */
export function frameworkVariants(source, page) {
  const example = read(source);
  const { chart } = example;
  const api = chartApi(page);
  const type = page === 'line' ? 'LineOptions' : api.tables[0].name;
  const added = example.features ? { imports: [], code: example.features } : defaults(chart, api.functions.find(f => f.name === chart).doc);
  const named = NAMED.has(chart);
  const component = named ? `Axylo${chart.replace(/(?:^|-)(\w)/g, (_, c) => c.toUpperCase())}` : 'AxyloChart';
  const action = named ? component.replace('Axylo', 'axylo') : 'axylo';
  const driver = `${chart}Driver`;
  const from = `import ${named ? `type { ${type} }` : `{ ${driver}, type ${type} }`} from "${api.specifier}";`;
  const setup = [
    from, ...[...example.imports, ...added.imports].sort((a, b) => (/from (.*)/.exec(a)[1] < /from (.*)/.exec(b)[1] ? -1 : 1)), 'import "axylo/style.css";', '',
    ...(example.prelude ? [example.prelude, ''] : []),
    `const options: ${type} = ${example.options};`, `const features = ${added.code};`,
  ].join('\n');
  const jsx = named ? '' : ` driver={${driver}}`;
  const tsx = (pkg, style) => `import { ${component} } from "${pkg}";\n${setup}\n\nexport function Chart() {\n  return <${component}${jsx} options={options} features={features} style={{ height: ${style} }} />;\n}`;
  return [
    { label: 'React', language: 'tsx', code: tsx('@axylo/react', HEIGHT) },
    { label: 'Vue', language: 'vue', code: `<script setup lang="ts">\nimport { ${component} } from "@axylo/vue";\n${setup}\n</script>\n\n<template>\n  <${component}${named ? '' : ` :driver="${driver}"`} :options="options" :features="features" style="height: ${HEIGHT}px" />\n</template>` },
    { label: 'Svelte', language: 'svelte', code: `<script lang="ts">\n${indent(`import { ${action} } from "@axylo/svelte";\n${setup}`, '  ')}\n</script>\n\n<div style="height: ${HEIGHT}px" use:${action}={{ ${named ? '' : `driver: ${driver}, `}options, features }}></div>` },
    { label: 'Solid', language: 'tsx', code: tsx('@axylo/solid', `"${HEIGHT}px"`) },
  ];
}
