import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";
import { buildSite } from "../lib/site.mjs";
import { cacheDir } from "../lib/repo.mjs";
import { serve } from "../lib/serve.mjs";

/** Builds the website into a directory of its own, serves it and starts the installed Chrome. */
export async function startSite() {
  const { outDir } = await buildSite({ outDir: path.join(cacheDir, `site-${process.pid}`) });
  const [server, browser] = await Promise.all([serve(outDir), chromium.launch({ channel: "chrome" })]);
  return {
    outDir,
    browser,
    url: server.url,
    async close() {
      await browser.close();
      await server.close();
      fs.rmSync(outDir, { recursive: true, force: true });
    },
  };
}
