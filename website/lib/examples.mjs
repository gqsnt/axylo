/**
 * The runnable examples of the documentation, in website/examples:
 *
 * - `name.ts` is a module that draws into elements it finds by id. Its page has one empty <div> per id.
 * - `name.html` is the body of a page: markup, styles and scripts.
 * - `_name.ts` is a module shared by examples, not an example.
 *
 * Two phrases in an example's comments are promises the tests hold it to:
 * - "Raises AX102 and AX103 on purpose" lists the diagnostics it demonstrates.
 * - "Draws no marks on purpose" says its charts show a loading, empty or error state instead.
 */
import fs from 'node:fs';
import path from 'node:path';
import { repoPath, websiteRoot } from './repo.mjs';

export const examplesDir = path.join(websiteRoot, 'examples');

const HOST = /\bgetElementById\(\s*(['"])([\w-]+)\1\s*\)|\bquerySelector(?:<HTMLElement>)?\(\s*(['"])#([\w-]+)\3\s*\)/g;
const RAISES = /Raises ((?:AX\d{3})(?:(?:, | and )AX\d{3})*) on purpose/;
const MODULE_SCRIPT = /<script type="module">([\s\S]*?)<\/script>/g;

export function listExamples() {
  return fs.readdirSync(examplesDir).filter(file => /^[^_].*\.(ts|html)$/.test(file)).sort().map(readExample);
}

function readExample(file) {
  const ext = path.extname(file).slice(1);
  const name = path.basename(file, `.${ext}`);
  const source = fs.readFileSync(path.join(examplesDir, file), 'utf8');
  const targets = ext === 'ts' ? [...new Set([...source.matchAll(HOST)].map(m => m[2] ?? m[4]))] : [];
  if (ext === 'ts' && targets.length === 0) throw new Error(`${file}: finds no element by id to draw into`);
  return {
    name, file, ext, source, targets,
    repoFile: repoPath(path.join(examplesDir, file)),
    raises: RAISES.exec(source)?.[1].split(/, | and /) ?? [],
    noMarks: source.includes('Draws no marks on purpose'),
    helpers: [...new Set([...source.matchAll(/from ['"]\.\/(_[\w-]+)['"]/g)].map(m => `${m[1]}.ts`))],
    scripts: ext === 'html' ? [...source.matchAll(MODULE_SCRIPT)].map((m, i) => ({ file: `${name}.${i + 1}.js`, code: m[1], match: m[0] })) : [],
  };
}

/** Writes the module scripts of the .html examples into `directory`, as files a bundler or compiler can read. */
export function extractScripts(directory, examples = listExamples()) {
  fs.rmSync(directory, { recursive: true, force: true });
  fs.mkdirSync(directory, { recursive: true });
  for (const script of examples.flatMap(example => example.scripts)) fs.writeFileSync(path.join(directory, script.file), script.code);
}
