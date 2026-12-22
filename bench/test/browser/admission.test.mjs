// Browser tests: the admission check, run against real charts in system Chrome, rejects deliberately broken adapters
// (test/adapters) and the runner then times nothing for them. The artifact is built from the current sources in
// before(), so every Axylo test here runs against a fresh production rebuild.
//   node --test --test-concurrency=1 bench/test/browser/*.test.mjs
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawn } from 'node:child_process';
import { build, readArtifact, removeArtifact, BENCH } from '../../build.mjs';
import { startServer, launchBrowser, runOnce } from '../../lib/driver.mjs';
import { workloadParams } from '../../run.mjs';
import { summarizeRun } from '../../src/stats.js';
import { scratchDir } from '../helpers.mjs';

let browser, server, artifact, scratch, capabilities;
const spec = (adapter, workload, params, extra = {}) => ({ adapter, workload, params, settleMs: 200, timeoutMs: 60000, ...extra });
const probe = (adapter, workload, params, extra = {}) => spec(adapter, workload, params, { probe: 'geometry', ...extra });

before(async () => {
  scratch = scratchDir('browser');
  artifact = readArtifact((await build({ out: path.join(scratch, 'artifact') })).dir);
  capabilities = JSON.parse(fs.readFileSync(path.join(artifact.dir, 'axylo/capabilities.json'), 'utf8'));
  browser = await launchBrowser();
  server = await startServer({ A: artifact });
});
after(async () => {
  await browser?.close();
  await server?.close();
  if (scratch) { removeArtifact(path.join(scratch, 'artifact')); fs.rmSync(scratch, { recursive: true, force: true }); }
});

test('uPlot default is admitted on first 3x120', async () => {
  const r = await runOnce(browser, server, spec('uplot', 'first', { size: '3x120', gaps: false }));
  assert.equal(r.outcome, 'ok', r.reason ?? r.error);
  assert.ok(r.deltas['create:start->create:end'].TaskDuration > 0);
});

test('uPlot with its y range pinned away from the data is not admitted, and its timing is not kept', async () => {
  const r = await runOnce(browser, server, spec('uplot-pinned-y', 'first', { size: '3x120', gaps: false }));
  assert.equal(r.outcome, 'not-admitted');
  assert.match(r.reason, /visible y \[1000000, 2000000\] does not contain/);
  assert.match(r.reason, /injected extreme/);
  assert.equal(r.deltas, undefined);
});

test('a streaming window that is never trimmed is not admitted', async () => {
  // This is a geometry/reliability smoke test, not the 300-update performance workload.
  // Use a short stream so slow or 30 Hz CI rendering can cover every required frame interval.
  const params = { window: 600, samples: 60 };
  const ok = await runOnce(browser, server, spec('uplot', 'stream', params));
  assert.equal(ok.outcome, 'ok', ok.reason ?? ok.error);
  assert.equal(ok.result.stream.visibleCount, params.samples);
  const r = await runOnce(browser, server, spec('uplot-no-trim', 'stream', params));
  assert.equal(r.outcome, 'not-admitted', r.reason ?? r.error);
  assert.match(r.reason, /holds 660 points, fixture 600/);
  assert.equal(r.deltas, undefined);
});

test('a stream whose draw record stops advancing is a failed run (incomplete), not a timing', async () => {
  const r = await runOnce(browser, server, spec('uplot-stalls', 'stream', { window: 600, samples: 300 }));
  assert.equal(r.outcome, 'incomplete');
  assert.match(r.reason, /samples never acknowledged by the chart's draw record/);
  assert.equal(r.deltas, undefined);
});

test('the runner records "not admitted" and times nothing', () => {
  const dir = path.join(scratch, 'hist-not-admitted');
  execFileSync(process.execPath, [path.join(BENCH, 'run.mjs'), '--baseline', 'uplot', '--candidate', 'uplot-pinned-y', '--workload', 'first', '--size', '3x120', '--blocks', '2', '--settle', '200', '--history-dir', dir, '--artifact', artifact.dir, '--quiet']);
  const files = fs.readdirSync(dir).filter(f => f.endsWith('.json'));
  assert.equal(files.length, 1);
  const rec = JSON.parse(fs.readFileSync(path.join(dir, files[0]), 'utf8'));
  assert.equal(rec.status, 'complete');
  assert.equal(rec.admission['A:uplot-pinned-y'].outcome, 'not-admitted');
  assert.equal(rec.admission['A:uplot'].outcome, 'ok');
  assert.equal(rec.runs.filter(r => r.phase === 'timed').length, 0);
  assert.match(rec.analysis.notCompared[0], /uplot-pinned-y: not-admitted/);
  assert.equal(rec.hashes.slots.A.artifact, artifact.id);
  assert.equal(rec.hashes.slots.A.served['adapters/uplot.js'], artifact.files['adapters/uplot.js'].sha256);
});

test('errors, timeouts and crashes are distinct outcomes', async () => {
  const err = await runOnce(browser, server, spec('broken-throws', 'first', { size: '3x120', gaps: false }));
  assert.equal(err.outcome, 'error');
  assert.match(err.error, /deliberate failure in create/);
  const slow = await runOnce(browser, server, { ...spec('broken-never-ready', 'first', { size: '3x120', gaps: false }), timeoutMs: 3000 });
  assert.equal(slow.outcome, 'timeout');
  const crash = await runOnce(browser, server, { ...spec('uplot', 'stream', { window: 600, samples: 300 }), testCrashAfterMs: 2500 });
  assert.equal(crash.outcome, 'crash');
});

test('a runner killed mid-session (as by a restart) leaves its record marked interrupted, with the runs so far', async () => {
  const dir = path.join(scratch, 'hist-killed');
  fs.mkdirSync(dir, { recursive: true });
  const child = spawn(process.execPath, [path.join(BENCH, 'run.mjs'), '--baseline', 'noop', '--candidate', 'uplot', '--workload', 'first', '--size', '3x120', '--blocks', '6', '--settle', '200', '--history-dir', dir, '--artifact', artifact.dir, '--quiet'], { stdio: 'ignore' });
  const read = () => { const f = fs.readdirSync(dir).find(n => n.endsWith('.json')); return f ? JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')) : null; };
  const t0 = Date.now();
  while (Date.now() - t0 < 60000 && !(read()?.runs.some(r => r.phase === 'timed'))) await new Promise(r => setTimeout(r, 100));
  child.kill('SIGKILL'); // no handler runs: the file must already say "interrupted"
  await new Promise(r => child.on('exit', r));
  const rec = read();
  assert.equal(rec.status, 'interrupted');
  assert.ok(rec.runs.some(r => r.phase === 'timed'));
  assert.equal(rec.analysis, null);
});

test('the theme workload does not admit a chart whose marks keep their colors (uPlot has no theme mechanism)', async () => {
  const r = await runOnce(browser, server, probe('uplot', 'theme', { size: '3x120', toggles: 2 }));
  assert.equal(r.outcome, 'not-admitted');
  assert.match(r.reason, /no theme mechanism/);
});

test('theme: one stale mark is caught by the per-mark color check', async () => {
  const ok = await runOnce(browser, server, probe('axylo-svg', 'theme', { size: '3x120', toggles: 2 }));
  assert.equal(ok.outcome, 'ok', ok.reason ?? ok.error);
  const r = await runOnce(browser, server, probe('axylo-stale-mark', 'theme', { size: '3x120', toggles: 2 }));
  assert.equal(r.outcome, 'not-admitted');
  assert.match(r.reason, /theme: after toggle 1: series 1 /);
});

test('Axylo’s production build admits SVG and rejects the old Canvas selector', async () => {
  const setup = spec('axylo', 'first', { size: '3x120', gaps: false });
  const r = await runOnce(browser, server, { ...setup, adapterParams: { renderer: 'svg' } });
  assert.equal(r.outcome, 'ok', r.reason ?? r.error);
  if (capabilities.instrumented) {
    assert.match(r.result.adapter.config, /SVG marks, instrumented production build/);
    assert.equal(r.result.adapter.bundle, 'axylo/axylo.bench.iife.min.js');
  } else {
    assert.match(r.result.adapter.config, /SVG marks, RELEASE build, shipped bytes.*no hook/);
    assert.equal(r.result.adapter.bundle, 'axylo/axylo.iife.min.js');
  }
  const removed = await runOnce(browser, server, { ...setup, adapterParams: { renderer: 'canvas' } });
  assert.notEqual(removed.outcome, 'ok');
  assert.match(removed.reason ?? removed.error, /this artifact draws marks with SVG only/);
});

test('after a production rebuild, both Axylo adapters commit SVG in timed and probe runs', async () => {
  for (const id of ['axylo', 'axylo-svg']) {
    for (const s of [spec(id, 'first', { size: '3x120', gaps: false }), probe(id, 'first', { size: '3x120', gaps: false })]) {
      const r = await runOnce(browser, server, s);
      assert.equal(r.outcome, 'ok', r.reason ?? r.error);
      assert.equal(r.result.describe[0].renderer.kind, 'svg');
      assert.equal(r.result.adapter.expectRenderer, 'svg');
    }
  }
  const wrong = await runOnce(browser, server, spec('axylo-wrong-renderer', 'first', { size: '3x120', gaps: false }));
  assert.equal(wrong.outcome, 'not-admitted');
  assert.equal(wrong.deltas, undefined);
  if (capabilities.vnext) assert.match(wrong.reason, /chart 0: renderer svg, asked for canvas/);
  else assert.match(wrong.reason, /renderer: the committed chart has svg marks .* the adapter was asked for canvas/);
});

test('admission reads what was drawn: tuned Chart.js decimation across gaps is rejected; uPlot and Axylo on the same data are admitted', async () => {
  const params = workloadParams('first', { size: '1x100000', gaps: true });
  const cj = await runOnce(browser, server, probe('chartjs-tuned', 'first', params));
  assert.equal(cj.outcome, 'not-admitted');
  assert.match(cj.reason, /drawn segments join retained neighbours across missing source values/);
  for (const id of ['uplot', 'axylo-svg']) {
    const r = await runOnce(browser, server, probe(id, 'first', params));
    assert.equal(r.outcome, 'ok', `${id}: ${r.reason ?? r.error}`);
  }
  const plain = await runOnce(browser, server, probe('chartjs-tuned', 'first', workloadParams('first', { size: '1x100000' })));
  assert.equal(plain.outcome, 'ok', plain.reason ?? plain.error);
});

test('resize: a chart that never follows its container passes the final check but not the one at the narrowest width', async () => {
  const params = { size: '1x10000', charts: 1 };
  const timed = await runOnce(browser, server, spec('uplot-fixed-width', 'resize', params));
  assert.equal(timed.outcome, 'ok', 'the final geometry alone cannot tell');
  const r = await runOnce(browser, server, probe('uplot-fixed-width', 'resize', params));
  assert.equal(r.outcome, 'not-admitted');
  assert.match(r.reason, /resize: chart 0 at 400 px: widest canvas\/svg is 1200\.0 px in a 400 px container/);
  const ok = await runOnce(browser, server, probe('uplot', 'resize', params));
  assert.equal(ok.outcome, 'ok', ok.reason ?? ok.error);
});

test('new workloads run end to end: hover (P4), zoom, compact (P8), scatter, mem and lifecycle (P7)', async () => {
  const cases = [
    ['uplot', 'hover', { size: '1x10000', gaps: false, moves: 30 }],
    // P4 on the budget path: the public default renderer, exact datum and readout per move.
    ['axylo', 'hover', { size: '1x100000', gaps: false, moves: 30 }],
    ['axylo-svg', 'zoom', { size: '1x10000', gaps: false }],
    ['axylo', 'compact', { fixture: 'trend', charts: 40 }],
    ['axylo-svg', 'scatter', { size: '1x10000', clustered: true }],
    ['axylo', 'scatter', { size: '1x10000', clustered: false }],
    ['axylo', 'mem', { size: '1x100000', gaps: false }],
    ['axylo-svg', 'lifecycle', { fixture: 'trend', cycles: 20 }],
  ];
  for (const [id, workload, params] of cases) {
    const r = await runOnce(browser, server, probe(id, workload, params));
    assert.equal(r.outcome, 'ok', `${id} ${workload}: ${r.reason ?? r.error}`);
  }
  const na = await runOnce(browser, server, spec('uplot', 'compact', { fixture: 'trend', charts: 40 }));
  assert.equal(na.outcome, 'not-available');
  // P7 distinguishes a real library-owned buffer count from process-wide memory. vNext no longer has the hook.
  const mem = await runOnce(browser, server, spec('axylo', 'mem', { size: '1x100000', gaps: false }));
  assert.equal(mem.outcome, 'ok');
  assert.ok(Number.isSafeInteger(mem.result.callerColumnBytes) && mem.result.callerColumnBytes > 0);
  if (capabilities.vnext) {
    assert.equal(mem.result.owned.bytes, undefined);
    assert.match(mem.result.owned.na, /vNext has no owned-buffer count/);
    const summary = summarizeRun('mem', mem);
    assert.match(summary.ownedBytes.na, /vNext has no owned-buffer count/);
    assert.match(summary.ownedRatio.na, /owned bytes not available/);
  } else {
    assert.ok(Number.isSafeInteger(mem.result.owned.bytes) && mem.result.owned.bytes < mem.result.callerColumnBytes);
  }
});

test('P4 counts a stale or wrong readout as a missed deadline (Chart.js tuned commits decimated neighbours)', async () => {
  const r = await runOnce(browser, server, probe('chartjs-tuned', 'hover', { size: '1x10000', gaps: false, moves: 40 }));
  assert.equal(r.outcome, 'not-admitted');
  assert.match(r.reason, /committed a datum other than the one under the pointer/);
});

test('GPU mode refuses a forced software browser and classifies an actual GPU request by the observed renderer', async () => {
  const { rasterInfo, rasterLabel } = await import('../../lib/driver.mjs');
  // Default Chrome is not guaranteed to use SwiftShader (notably on macOS).
  const softwareBrowser = await launchBrowser({ software: true });
  try {
    const info = await rasterInfo(softwareBrowser);
    assert.equal(info.error, undefined, JSON.stringify(info));
    const sw = rasterLabel(info, true);
    assert.equal(sw.mode, 'software', JSON.stringify(info));
    assert.match(sw.refused, /GPU mode requested.*not a GPU run/);
  } finally { await softwareBrowser.close(); }
  const gpuBrowser = await launchBrowser({ gpu: true });
  try {
    const info = await rasterInfo(gpuBrowser);
    assert.equal(info.error, undefined, JSON.stringify(info));
    const g = rasterLabel(info, true);
    // Machine-dependent: on a machine without a usable GPU this is refused, which is the point of the label.
    if (g.refused) {
      assert.equal(g.mode, 'software');
      assert.match(g.refused, /GPU mode requested.*not a GPU run/);
      return;
    }
    assert.equal(g.mode, 'gpu');
    assert.doesNotMatch(g.webglRenderer, /SwiftShader/);
    const r = await runOnce(gpuBrowser, server, probe('axylo-svg', 'first', { fixture: 'trend' }));
    assert.equal(r.outcome, 'ok', r.reason ?? r.error);
    assert.doesNotMatch(r.result.env.webglRenderer, /SwiftShader/);
  } finally { await gpuBrowser.close(); }
});

test('release and default workloads load the declared artifact and disclose unavailable readback', async () => {
  const rel = await runOnce(browser, server, { ...spec('axylo-svg', 'first', { fixture: 'trend' }), adapterParams: { build: 'release' } });
  assert.equal(rel.outcome, 'ok');
  assert.equal(rel.result.adapter.bundle, 'axylo/axylo.iife.min.js');
  const prod = await runOnce(browser, server, spec('axylo-svg', 'first', { fixture: 'trend' }));
  if (capabilities.vnext) {
    assert.equal(prod.outcome, 'ok', prod.reason ?? prod.error);
    assert.equal(prod.result.adapter.bundle, capabilities.instrumented ? 'axylo/axylo.bench.iife.min.js' : 'axylo/axylo.iife.min.js');
    assert.equal(!!artifact.files['axylo/axylo.bench.iife.min.js'], capabilities.instrumented);
    for (const run of [rel, prod]) {
      assert.match(run.admission.limits[0], /vNext scope: .*no committed y-domain or per-series kept-point readback/);
      assert.ok(run.result.describe.every(view => view.vnext && view.renderer.kind === 'svg' && view.hasMarks && view.y === null));
      assert.ok(run.result.describe.every(view => /no __bench hook/.test(view.na)));
      assert.notEqual(run.admission.sanity, true);
    }
  } else {
    assert.match(rel.admission.limits[0], /release build \(shipped bytes, no hook\): a sanity run/);
    assert.equal(rel.admission.sanity, true);
    if (capabilities.instrumented) {
      assert.equal(prod.outcome, 'ok', prod.reason ?? prod.error);
      assert.equal(prod.result.adapter.bundle, 'axylo/axylo.bench.iife.min.js');
    } else {
      assert.equal(prod.outcome, 'not-admitted');
      assert.equal(prod.deltas, undefined);
    }
  }
});
