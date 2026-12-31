/**
 * The packed declarations type-check in a server project that leaves out TypeScript's DOM library
 * (`"lib": ["ES2022"]`, skipLibCheck off). Every entry is its own program: the DOM names a declaration needs must
 * be reachable from that entry, not from another one that happens to be imported beside it.
 */
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { fixture, packedJson, repo, tsc } from './paths';

const dir = fixture('npm', 'example', 'node-types');
const publicEntries = (['axylo', '@axylo/ssr'] as const).flatMap(name =>
  Object.entries(packedJson(name).exports ?? {})
    .filter(([subpath, value]) => typeof value === 'object' && 'types' in value && !subpath.endsWith('.css'))
    .map(([subpath]) => name + subpath.slice(1)));

/** The compiler's errors for one file of the fixture, in a project without the DOM library. */
function errorsIn(file: string, source: string, ...options: string[]): Promise<string[]> {
  fs.writeFileSync(path.join(dir, file), source);
  const args = [
    tsc, '--ignoreConfig', '--noEmit', '--strict', '--skipLibCheck', 'false', '--target', 'ES2022', '--lib', 'ES2022',
    '--module', 'NodeNext', '--moduleResolution', 'NodeNext', '--preserveSymlinks', ...options, path.join(dir, file),
  ];
  return new Promise(resolve => {
    execFile(process.execPath, args, { cwd: dir, encoding: 'utf8' }, (error, stdout, stderr) => {
      const lines = `${stdout}${stderr}`.split('\n').filter(line => /error TS\d+/.test(line));
      resolve(error && !lines.length ? [String(error)] : lines);
    });
  });
}

beforeAll(() => { fs.mkdirSync(dir, { recursive: true }); });
afterAll(() => { fs.rmSync(dir, { recursive: true, force: true }); });

describe('declarations without the DOM library', () => {
  it('covers the server renderer and the charts', () => {
    expect(publicEntries).toEqual(expect.arrayContaining(['@axylo/ssr', 'axylo/shell', 'axylo/charts/line', 'axylo/charts/compact']));
  });

  it('every public entry type-checks on its own', async () => {
    const queue = publicEntries.map((entry, i) => [entry, i] as const);
    const failures: Record<string, string[]> = {};
    await Promise.all(Array.from({ length: 6 }, async () => {
      for (let next; (next = queue.shift());) {
        const [entry, i] = next;
        const errors = await errorsIn(`entry-${i}.ts`, `import * as entry from ${JSON.stringify(entry)};\nvoid entry;\n`, '--types', '');
        if (errors.length) failures[entry] = errors;
      }
    }));
    expect(failures).toEqual({});
  });

  it('a Node server renders a chart with checked options', async () => {
    const source = `
      import { createServer } from 'node:http';
      import { lineDriver, type LineOptions } from 'axylo/charts/line';
      import { renderTableHtml, renderToString, type SsrResult } from '@axylo/ssr';
      const options: LineOptions = { label: 'Orders', data: { x: [1, 2], series: [{ name: 'Orders', values: [4, 7] }] } };
      const result: SsrResult = renderToString(lineDriver, options, { width: 640, height: 360, includeTable: true });
      createServer((_request, response) => response.end(result.html + renderTableHtml(lineDriver, options)));
      // @ts-expect-error the driver still checks its options
      renderToString(lineDriver, { data: 1 });
      // @ts-expect-error the DOM library is absent
      document.title;
    `;
    expect(await errorsIn('server.ts', source, '--types', 'node', '--typeRoots', path.join(repo, 'node_modules/@types'))).toEqual([]);
  });
});
