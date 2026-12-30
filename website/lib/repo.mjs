import fs from 'node:fs';
import path from 'node:path';

export const websiteRoot = path.resolve(import.meta.dirname, '..');
export const repoRoot = path.resolve(websiteRoot, '..');
export const distDir = path.join(websiteRoot, 'dist');
/** Generated files that are not part of the site. Ignored by Git. */
export const cacheDir = path.join(websiteRoot, '.cache');

const manifest = JSON.parse(fs.readFileSync(path.join(repoRoot, 'packages/axylo/package.json'), 'utf8'));
export const version = manifest.version;
export const repository = manifest.repository.url.replace(/^git\+/, '').replace(/\.git$/, '');

/** `file` relative to the repository, with forward slashes. */
export const repoPath = file => path.relative(repoRoot, file).split(path.sep).join('/');

/** The address of a file of the repository. The file must exist, so a moved file breaks the build, not the link. */
export function sourceUrl(relative, lines = '') {
  const absolute = path.join(repoRoot, relative);
  if (relative.startsWith('..') || !fs.existsSync(absolute)) throw new Error(`${relative} is not a file of the repository`);
  return `${repository}/${fs.statSync(absolute).isDirectory() ? 'tree' : 'blob'}/main/${relative}${lines ? `#${lines}` : ''}`;
}
