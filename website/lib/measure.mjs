/** What a page downloads for one module: minified and gzipped, everything it imports included, stylesheets not. */
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import { build } from 'esbuild';
import { websiteRoot } from './repo.mjs';

/** `file` is relative to website/. */
export async function downloadSize(file) {
  const { outputFiles } = await build({
    entryPoints: [path.join(websiteRoot, file)], absWorkingDir: websiteRoot, bundle: true, minify: true, format: 'esm',
    target: 'es2022', conditions: ['production'], tsconfigRaw: {}, write: false, logLevel: 'error',
  });
  return gzipSync(outputFiles[0].contents, { level: 9 }).length;
}

export const kib = bytes => `${(bytes / 1024).toFixed(1)} KiB`;
