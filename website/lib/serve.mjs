// A static file server for `npm run docs:dev` and the browser tests.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { SITE_URL } from './layout.mjs';

const BASE = new URL(SITE_URL).pathname;

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8',
};

/** Serves `root` on the loopback interface, also under the path it has when published. `port: 0` picks a free one. */
export async function serve(root, { port = 0 } = {}) {
  const server = http.createServer((req, res) => {
    const pathname = decodeURIComponent(new URL(req.url ?? '/', 'http://localhost').pathname);
    let file = path.join(root, pathname.startsWith(`${BASE}/`) ? pathname.slice(BASE.length) : pathname);
    if (file.endsWith(path.sep)) file += 'index.html';
    if (!file.startsWith(root + path.sep) || !fs.statSync(file, { throwIfNoEntry: false })?.isFile()) {
      const missing = path.join(root, '404.html');
      res.writeHead(404, { 'content-type': TYPES['.html'] }).end(fs.existsSync(missing) ? fs.readFileSync(missing) : 'Not found');
      return;
    }
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-store' }).end(fs.readFileSync(file));
  });
  await new Promise((resolve, reject) => server.once('error', reject).listen(port, '127.0.0.1', resolve));
  const origin = `http://127.0.0.1:${server.address().port}`;
  return {
    url: relative => `${origin}/${relative.replace(/^\//, '')}`,
    close: () => new Promise(resolve => { server.close(() => resolve()); server.closeAllConnections(); }),
  };
}
