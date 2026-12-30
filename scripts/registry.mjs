// A throwaway npm registry on localhost that serves this checkout's packages and passes everything else on to the
// public registry. It lets `npm install axylo @axylo/react` and `bun add axylo @axylo/react` run for real before a
// version is published.
//
//   node scripts/registry.mjs    packs packages/*/dist, then serves until interrupted
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { createServer } from 'node:http';
import path from 'node:path';
import { packTarballs } from './pack.mjs';

const UPSTREAM = 'https://registry.npmjs.org';

/**
 * Serves the tarballs in `directory`, described by what `packTarballs` returned.
 *
 * @returns {Promise<{ url: string, close: () => Promise<void> }>}
 */
export async function startRegistry(directory, packages) {
  const root = path.resolve(import.meta.dirname, '..');
  let url = '';
  const document = name => {
    const { version, tarball, directory: source } = packages[name];
    const bytes = fs.readFileSync(path.join(directory, tarball));
    const manifest = JSON.parse(fs.readFileSync(path.join(root, source, 'package.json'), 'utf8'));
    const dist = {
      tarball: `${url}/-/${tarball}`,
      shasum: createHash('sha1').update(bytes).digest('hex'),
      integrity: `sha512-${createHash('sha512').update(bytes).digest('base64')}`,
    };
    return { name, 'dist-tags': { latest: version }, versions: { [version]: { ...manifest, _id: `${name}@${version}`, dist } } };
  };

  const server = createServer((request, response) => {
    const name = decodeURIComponent(new URL(request.url, 'http://localhost').pathname).slice(1);
    if (name in packages) {
      response.setHeader('content-type', 'application/json');
      response.end(JSON.stringify(document(name)));
    } else if (name.startsWith('-/') && fs.existsSync(path.join(directory, path.basename(name)))) {
      response.setHeader('content-type', 'application/octet-stream');
      fs.createReadStream(path.join(directory, path.basename(name))).pipe(response);
    } else if (request.method === 'GET') {
      response.writeHead(302, { location: UPSTREAM + request.url }).end();
    } else {
      response.writeHead(404).end();
    }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  url = `http://127.0.0.1:${server.address().port}`;
  return {
    url,
    close: () => new Promise(resolve => { server.close(resolve); server.closeAllConnections(); }),
  };
}

if (path.resolve(process.argv[1] ?? '') === import.meta.filename) {
  const directory = path.resolve(import.meta.dirname, '../node_modules/.cache/axylo-registry');
  const { url } = await startRegistry(directory, packTarballs(directory));
  console.log(`Serving this checkout's packages at ${url}\n\n  npm install axylo --registry ${url}\n  bun add axylo --registry ${url}\n  pnpm add axylo --registry ${url}\n  yarn add axylo --registry ${url}\n`);
}
