import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {createRequire} from 'node:module';
import {chromium} from 'playwright-core';
const require=createRequire(import.meta.url);
const here=path.dirname(fileURLToPath(import.meta.url)),root=path.join(here,'dist');
const data=JSON.parse(await fs.readFile(path.join(root,'evidence.json'),'utf8'));
assert.deepEqual(Object.values(data.datasets).map(x=>[x.casesCount,Object.keys(x.ratios).length]),[[267,1770],[267,1772],[61,264]]);
const desktop=data.datasets['desktop-gpu'];
assert.equal(desktop.cases['multi-24x-line|axylo|default'].metrics.mainThreadCpuMs.median,4.287);
assert.equal(desktop.cases['memory-24x-line|axylo|default'].metrics.jsHeapRetainedBytes.median,891088);
assert.equal(desktop.ratios['line-3x120|default|uplot|mainThreadCpuMs'].ratio,0.8649959579628135);
assert.equal(desktop.cases['line-3x120|axylo|default'].metrics.criticalPathMs.status,'unavailable');
assert.equal(data.datasets['svg-floor'].cases['heatmap-24x7|svg-floor|default'].status,'error');
const server=createServer(async(req,res)=>{
  const pathname=new URL(req.url,'http://localhost').pathname;
  let file=pathname==='/axylo/icon.svg'?path.join(here,'..','icon.svg'):pathname.startsWith('/axylo/performance/')?path.join(root,(pathname.slice('/axylo/performance/'.length)+(pathname.endsWith('/')?'index.html':''))||'index.html'):'';
  if(!file){res.writeHead(404).end();return;}
  try{const content=await fs.readFile(file);const mime={'.html':'text/html','.css':'text/css','.js':'text/javascript','.json':'application/json','.svg':'image/svg+xml','.md':'text/plain'};res.writeHead(200,{'Content-Type':mime[path.extname(file)]??'application/octet-stream'}).end(content);}
  catch{res.writeHead(404).end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
try{
  browser=await chromium.launch({channel:'chrome',headless:true,args:['--no-sandbox']});
  const page=await browser.newPage({viewport:{width:1440,height:940}});
  const failures=[];page.on('pageerror',error=>failures.push(error.message));page.on('response',response=>{if(response.status()>=400)failures.push(response.url());});
  const base='http://127.0.0.1:'+server.address().port+'/axylo/performance/';
  const requested=[];page.on('request',req=>requested.push(req.url()));
  await page.goto(base);
  assert.match(await page.locator('h1').innerText(),/Specialist speed/);
  assert.equal(await page.locator('.static-workloads tr[data-workload]').count(),30);
  assert.equal(await page.locator('select').count(),0,'Primary page is static, no filter UI');
  assert.equal(requested.some(url=>url.endsWith('evidence.json')),false,'Primary page does not load raw evidence');
  assert.match(await page.locator('.editorial-feature').first().innerText(),/4.29 ms/);
  assert.match(await page.locator('[data-workload="multi-24x-line"]').innerText(),/7.4×/);
  assert.match(await page.locator('[data-workload="stream-w600"]').innerText(),/1.6× slower/);
  await page.addScriptTag({path:require.resolve('axe-core')});
  for(const width of [1440,400,320]){
    await checkLayout(width,'static overview');
    if(width!==320){
      const violations=await page.evaluate(async()=> (await window.axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}})).violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))})));
      console.log('overview axe '+width+'px:',JSON.stringify(violations));assert.deepEqual(violations,[]);
    }
  }
  const staticFallback=await page.addStyleTag({content:'html *{font-family:monospace !important}'});
  for(const width of [400,320])await checkLayout(width,'static overview, monospace');
  await staticFallback.evaluate(node=>node.remove());
  if(process.env.AXYLO_SHOWCASE_SCREENSHOT){await page.setViewportSize({width:1440,height:1000});await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));await page.screenshot({path:path.join(root,'desktop.png')});await page.locator('#workloads').scrollIntoViewIfNeeded();await page.screenshot({path:path.join(root,'matrix.png')});}
  await page.setViewportSize({width:1440,height:940});
  await page.goto(base+'explorer/');
  await page.locator('#workload-table tbody tr').first().waitFor();
  assert.equal(await page.locator('#workload-table tbody tr').count(),30);
  await page.locator('#profile').selectOption('retina-gpu');
  assert.equal(await page.locator('#profile').inputValue(),'retina-gpu');
  assert.match(await page.locator('#detail-bars').innerText(),/4.25 ms/);
  await page.locator('#profile').selectOption('desktop-gpu');
  await page.locator('#lens').selectOption('match-uplot');
  assert.equal(await page.locator('#workload-table tbody tr').count(),10);
  assert.equal(await page.locator('#workload-table thead th').count(),3);
  await page.locator('#lens').selectOption('default');
  await page.locator('#category').selectOption('memory');
  assert.equal(await page.locator('#workload-table tbody tr').count(),2);
  await page.locator('#workload').selectOption('memory-24x-line');
  await page.locator('#metric').selectOption('jsHeapRetainedBytes');
  assert.match(await page.locator('#detail-bars').innerText(),/870 KiB/);
  await page.locator('#metric').selectOption('rendererPssBytes');
  assert.match(await page.locator('#detail-bars').innerText(),/8 MiB/);
  await page.locator('#category').selectOption('interactive');
  await page.locator('#workload').selectOption('hover-1x100k');
  assert.match(await page.locator('#detail-bars').innerText(),/Timeout/i);
  await page.locator('#metric').selectOption('criticalPathMs');
  assert.match(await page.locator('#detail-bars').innerText(),/unavailable/);
  await page.locator('#profile').selectOption('svg-floor');
  assert.equal(await page.locator('#lens').isDisabled(),true);
  assert.equal(await page.locator('#workload-table tbody tr').count(),13);
  await page.locator('#workload').selectOption('heatmap-24x7');
  assert.match(await page.locator('#detail-bars').innerText(),/screenshot oracle failed/);
  await page.locator('#profile').selectOption('desktop-gpu');
  await page.locator('#category').selectOption('all');
  await page.locator('#workload').selectOption('multi-24x-line');
  assert.deepEqual(failures,[]);
  await page.addScriptTag({path:require.resolve('axe-core')});
  async function checkLayout(width, label) {
    await page.setViewportSize({width,height:900});
    const layout = await page.evaluate(async () => {
      await document.fonts.ready;
      window.scrollTo({top:0,behavior:'instant'});
      // Let font/layout and viewport changes complete normally, without waiting for the assertion to become true.
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const viewport = innerWidth, scrollWidth = document.documentElement.scrollWidth;
      const overflow = scrollWidth > viewport;
      const offenders = overflow ? Array.from(document.querySelectorAll('body *')).flatMap(node => {
        if(node.closest('.table-scroll') && !node.classList.contains('table-scroll')) return [];
        const rect = node.getBoundingClientRect();
        if(rect.width === 0 || (rect.left >= -1 && rect.right <= viewport+1)) return [];
        return [{tag:node.tagName, id:node.id, className:String(node.className), left:Math.round(rect.left),right:Math.round(rect.right),width:Math.round(rect.width),text:node.textContent?.trim().slice(0,100)}];
      }).slice(0,20) : [];
      return {viewport,scrollWidth,overflow,offenders};
    });
    assert.equal(layout.overflow,false,`No page overflow at ${width}px (${label}): ${JSON.stringify(layout)}`);
  }
  for(const width of [1440,400,320]){
    await checkLayout(width,'default fonts');
    if(width!==320){
      const violations=await page.evaluate(async()=> (await window.axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}})).violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))})));
      console.log('axe '+width+'px:',JSON.stringify(violations));assert.deepEqual(violations,[]);
    }
  }
  // Exercise a different, deliberately wider fallback font in both narrow viewports.
  const fallback = await page.addStyleTag({content:'html *{font-family:monospace !important}'});
  for(const width of [400,320]) await checkLayout(width,'wide monospace fallback');
  await fallback.evaluate(node=>node.remove());

  console.log('PASS editorial overview: 30 static rows, no evidence fetch or select widgets, positive paired advantages; optional inspector covers both GPU profiles, lenses/metrics, unavailable critical path, timeout and floor error; responsive layout & axe.');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
