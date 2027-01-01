/** Opens an example as a project on StackBlitz, by posting its files to the documented address for new projects. */
import fs from 'node:fs';
import path from 'node:path';
import { examplesDir } from './examples.mjs';
import { escapeHtml } from './markdown.mjs';
import { repoRoot, version } from './repo.mjs';

const vanilla = JSON.parse(fs.readFileSync(path.join(repoRoot, 'examples/vanilla/package.json'), 'utf8'));

/** The files of a Vite project that runs `example`, by path. */
export function projectFiles(example) {
  const files = {
    'index.html': `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width" />
    <title>Axylo: ${example.name}</title>
    <style>
      :root { color-scheme: light dark; font-family: system-ui, sans-serif; }
      body > div { height: 360px; margin-bottom: 2rem; }
    </style>
  </head>
  <body>
${example.targets.map(id => `    <div id="${id}"></div>`).join('\n')}
    <script type="module" src="/index.ts"></script>
  </body>
</html>
`,
    'index.ts': `import "axylo/style.css";\n${example.source}`,
    'package.json': `${JSON.stringify({
      name: `axylo-${example.name}`, private: true, type: 'module', scripts: { dev: 'vite', build: 'vite build' },
      dependencies: { axylo: `^${version}` }, devDependencies: vanilla.devDependencies,
    }, null, 2)}\n`,
  };
  for (const helper of example.helpers) files[helper] = fs.readFileSync(path.join(examplesDir, helper), 'utf8');
  return files;
}

/** A form with one button. Only an example that is a single module can be opened. */
export function stackblitzForm(example) {
  if (example.ext !== 'ts') return '';
  const field = (name, value) => `<input type="hidden" name="project[${escapeHtml(name)}]" value="${escapeHtml(value).replace(/\n/g, '&#10;')}">`;
  return `<form action="https://stackblitz.com/run?file=index.ts" method="post" target="_blank">${field('title', `Axylo: ${example.name}`)}${field('template', 'node')}${
    Object.entries(projectFiles(example)).map(([file, text]) => field(`files][${file}`, text)).join('')}<button type="submit" aria-label="Open example ${example.name} in StackBlitz">StackBlitz</button></form>`;
}
