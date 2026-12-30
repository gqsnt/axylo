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

const server = createServer(async (request, response) => {
  const { pathname } = new URL(request.url ?? "/", "http://localhost");
  // Charts need no inline styles or scripts, so a strict policy works as it is.
  response.setHeader("content-security-policy", "default-src 'self'");
  if (pathname === "/") {
    response.setHeader("content-type", "text/html; charset=utf-8");
    response.end(page());
  } else if (assets[pathname]) {
    response.setHeader("content-type", assets[pathname]);
    response.end(await readFile(new URL(`./dist${pathname}`, import.meta.url)));
  } else {
    response.writeHead(404).end();
  }
});

server.listen(Number(process.env.PORT ?? 3000), () => {
  const address = server.address();
  console.log(`http://localhost:${typeof address === "object" && address ? address.port : ""}`);
});
