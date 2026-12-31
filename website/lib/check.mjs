import fs from 'node:fs';
import path from 'node:path';
import { SITE_URL } from './layout.mjs';

const BASE = `${new URL(SITE_URL).pathname}/`;

/** Every link of the built site leads to a file and an anchor that exist, and no page repeats an id. */
export function checkSite(outDir) {
  const files = fs.readdirSync(outDir, { recursive: true }).filter(file => file.endsWith('.html')).map(file => path.join(outDir, file));
  const pages = new Map(files.map(file => {
    const html = fs.readFileSync(file, 'utf8');
    return [file, { html, ids: [...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]) }];
  }));
  const problems = [];
  for (const [file, { html, ids }] of pages) {
    const name = path.relative(outDir, file);
    const repeated = new Set(ids.filter((id, i) => ids.indexOf(id) !== i));
    if (repeated.size) problems.push(`${name}: repeated ids ${[...repeated].join(', ')}`);
    for (const [, value] of html.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
      const url = value.replace(/&amp;/g, '&');
      if (/^(https:|mailto:|data:)/i.test(url)) continue;
      const [target, hash] = url.split('#');
      const resolved = target === '' ? file : target.startsWith(BASE) ? path.join(outDir, target.slice(BASE.length)) : path.resolve(path.dirname(file), decodeURIComponent(target));
      if (!resolved.startsWith(outDir + path.sep)) problems.push(`${name} → ${url} (outside the site)`);
      else if (!fs.existsSync(resolved)) problems.push(`${name} → ${url} (no such file)`);
      else if (hash && pages.has(resolved) && !pages.get(resolved).ids.includes(hash)) problems.push(`${name} → ${url} (no such anchor)`);
    }
  }
  return problems;
}
