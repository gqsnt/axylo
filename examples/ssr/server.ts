import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { renderToString } from "@axylo/ssr";
import { lineDriver } from "axylo/charts/line";
import { options, size } from "./src/chart.ts";

const page = () => `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width">
    <title>Axylo on the server</title>
    <link rel="stylesheet" href="/style.css">
    <script type="module" src="/client.js"></script>
  </head>
  <body>
    <main>
      <h1>Quarterly revenue</h1>
      <div id="revenue">${renderToString(lineDriver, options, { ...size, idPrefix: "revenue" }).html}</div>
    </main>
  </body>
</html>`;

const assets: Record<string, string> = {
  "/client.js": "text/javascript; charset=utf-8",
  "/style.css": "text/css; charset=utf-8",
};

/** A built file, or null when it is missing: the server also starts before `npm run build` has run. */
const asset = (name: string) => readFile(new URL(`./dist${name}`, import.meta.url)).catch(() => null);

const server = createServer(async (request, response) => {
  // The address comes from the visitor, and a malformed one must not stop the server.
  const pathname = URL.parse(request.url ?? "/", "http://localhost")?.pathname ?? "";
  // Charts need no inline styles or scripts, so a strict policy works as it is.
  response.setHeader("content-security-policy", "default-src 'self'");
  if (pathname === "/") {
    response.setHeader("content-type", "text/html; charset=utf-8");
    response.end(page());
    return;
  }
  // Only the two names above are ever read from the disk.
  const type = Object.hasOwn(assets, pathname) ? assets[pathname] : undefined;
  const body = type && (await asset(pathname));
  if (type && body) response.setHeader("content-type", type).end(body);
  else response.writeHead(404, { "content-type": "text/plain; charset=utf-8" }).end("Not found");
});

server.listen(Number(process.env.PORT ?? 3000), () => {
  const address = server.address();
  console.log(`http://localhost:${typeof address === "object" && address ? address.port : ""}`);
});
