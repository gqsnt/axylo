/** The gallery: every chart type once, drawn by the example its documentation page explains. */
import path from 'node:path';
import { kinds, nav } from '../data/nav.mjs';
import { examplesDir } from './examples.mjs';
import { layout } from './layout.mjs';
import { escapeHtml } from './markdown.mjs';

const groups = nav.filter(group => group.charts).map(group => ({ ...group, pages: group.pages.filter(p => p.example) }));

/** Entry points for esbuild: the examples, each drawing into its own card instead of `#chart`. */
export function galleryEntries(examples) {
  const names = new Set(groups.flatMap(group => group.pages.map(p => p.example)));
  return {
    entryPoints: [...names].map(name => ({ in: `gallery:${name}`, out: name })),
    plugins: [{
      name: 'gallery',
      setup(build) {
        build.onResolve({ filter: /^gallery:/ }, args => ({ path: args.path.slice(8), namespace: 'gallery' }));
        build.onLoad({ filter: /.*/, namespace: 'gallery' }, ({ path: name }) => {
          const { source } = examples.find(e => e.name === name);
          const contents = source.replace(/getElementById\((['"])chart\1\)/g, `getElementById("${name}")`);
          if (contents === source) throw new Error(`Example ${name} does not draw into #chart`);
          return { contents, loader: 'ts', resolveDir: path.resolve(examplesDir) };
        });
      },
    }],
  };
}

export function galleryPage() {
  const entries = groups.flatMap(group => group.pages);
  const count = entries.length;
  return layout({
    title: 'Gallery · Axylo', description: `${count} chart types drawn live by the same examples the documentation explains.`,
    base: '../', path: 'gallery/index.html', section: 'gallery', strict: true, scripts: ['assets/gallery.js'],
    body: `<main id="main" class="page">
<h1>Gallery</h1>
<p class="lead">Every chart here is live. Hover it, or tab into it and use the arrow keys. Its title leads to the code that draws it.</p>
<div class="filters" id="filters" role="group" aria-label="Show">${[['', 'All'], ...Object.entries(kinds)].map(([kind, label]) =>
  `<button class="chip" type="button" value="${kind}" aria-pressed="${kind === ''}">${label} <span>${kind ? entries.filter(p => p.kinds.split(' ').includes(kind)).length : count}</span></button>`).join('')}</div>
${groups.map(group => `<section class="gallery"><h2>${escapeHtml(group.section)}</h2><div class="cards">
${group.pages.map(p => `<article class="card" data-kinds="${p.kinds}"><h3><a href="../docs/${p.page}.html">${escapeHtml(p.label)}</a></h3><p>${escapeHtml(p.use)}</p><div class="chart" id="${p.example}" data-example="${p.example}"></div></article>`).join('\n')}
</div></section>`).join('\n')}
</main>`,
  });
}
