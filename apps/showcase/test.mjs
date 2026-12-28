// Exercise the actual built page under a non-root GitHub Pages-style URL.
import assert from "node:assert/strict";
import { createServer } from "node:http";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, "dist");
const server = createServer(async (req, res) => {
  const request = new URL(req.url, "http://localhost");
  if (!request.pathname.startsWith("/axylo/")) { res.writeHead(404).end(); return; }
  const rel = request.pathname.slice("/axylo/".length) || "index.html";
  const file = path.resolve(root, rel);
  if (!file.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
  try {
    const data = await fs.readFile(file);
    const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml" };
    res.writeHead(200, { "Content-Type": types[path.extname(file)] ?? "application/octet-stream" }).end(data);
  } catch { res.writeHead(404).end(); }
});
await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
let browser;
try {
  browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--no-sandbox"] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("response", response => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
  await page.goto(`http://127.0.0.1:${server.address().port}/axylo/`);
  await page.locator("#hero-chart figure").waitFor();
  assert.equal(await page.locator("#pulse-count [data-count='24']").isDisabled(), true, "Offscreen lazy controls cannot swallow clicks");
  // Check initial accessibility before any lazy examples are activated.
  assert.equal(await page.locator("#stage-code").innerText(), "", "Evolution source starts lazy");
  await page.addScriptTag({path: require.resolve("axe-core")});
  const audit = async label => {
    const violations = await page.evaluate(async () => (await window.axe.run({ runOnly: {type:"tag",values:["wcag2a","wcag2aa","wcag21a","wcag21aa"]} })).violations.map(v => ({id:v.id, nodes:v.nodes.map(n => ({target:n.target,summary:n.failureSummary}))})));
    console.log("axe " + label + ":", JSON.stringify(violations));
    assert.deepEqual(violations, [], "WCAG A/AA axe violations");
  };
  await audit("initial load");
  if (process.env.AXYLO_SHOWCASE_SCREENSHOT) await page.screenshot({path: path.join(root, "desktop.png")});
  await page.locator("#theme").click();
  assert.equal(await page.locator("html").getAttribute("data-theme"), "dark");
  await page.locator("#theme").click();
  await page.locator("#hero-table").click();
  await page.locator("#hero-chart table").waitFor();
  await page.locator("#hero-chart").getByRole("button", {name: "Close", exact: true}).click();
  await page.locator("#pulse-count [data-count='24']").scrollIntoViewIfNeeded();
  await page.waitForFunction(() => document.querySelectorAll(".pulse-card").length === 4);
  await page.locator("#pulse-count [data-count='24']").click();
  await page.waitForFunction(() => document.querySelectorAll(".pulse-card figure").length === 24);
  await page.locator("#pulse-refresh").click();
  assert.match(await page.locator("#pulse-status").innerText(), /period 2/);
  await page.locator("#pulse-count [data-count='100']").click();
  await page.waitForFunction(() => document.querySelectorAll(".pulse-card figure").length === 100);
  await page.locator("#pulse-count [data-count='4']").click();
  assert.equal(await page.locator(".pulse-card").count(), 4);
  await page.locator("#live-toggle").scrollIntoViewIfNeeded();
  await page.locator("#live-requests figure").waitFor();
  await page.locator("#live-latency figure").waitFor();
  await page.locator("#live-toggle").click();
  assert.match(await page.locator("#live-status").innerText(), /Paused/);
  await page.locator("#dense-count [data-count='100000']").click();
  assert.match(await page.locator("#dense-total").innerText(), /100,000/);
  await page.locator("#dense-count [data-count='1000000']").click();
  assert.match(await page.locator("#dense-total").innerText(), /1,000,000/);
  await page.locator("#stage-buttons [data-stage='0']").scrollIntoViewIfNeeded();
  await page.locator("#stage-chart figure").waitFor();
  for (const stage of [1, 2, 3]) {
    await page.locator(`#stage-buttons [data-stage='${stage}']`).click();
    await page.locator("#stage-chart figure").waitFor();
    assert.match(await page.locator("#stage-size").innerText(), /KiB JS/);
  }
  await page.waitForTimeout(1200);
  await page.locator("#stage-buttons [data-stage='0']").click();
  await page.locator("#stage-chart figure").waitFor();
  assert.deepEqual(errors, [], "No page errors or failed resources");
  for (const width of [1440, 400, 320]) {
    await page.setViewportSize({ width, height: 850 });
    await page.waitForTimeout(200);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
    assert.equal(overflow, false, `Page must fit viewport ${width}px`);
    if (width !== 320) {
      await audit(width + "px");
    }
    if (process.env.AXYLO_SHOWCASE_SCREENSHOT && width === 400) { await page.evaluate(() => window.scrollTo({top: 0, behavior: "instant"})); await page.screenshot({path: path.join(root, "mobile.png")}); }
  }
  console.log("PASS showcase: theme, underlying data, 24 + 100 independent charts + update/dispose, streaming pause, dense 100k and 1m, all Evolution stages, no failed requests or uncaught errors, desktop/400px/320px layout.");
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
}
