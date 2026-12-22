// Recreate the portable evidence subset from the C100 reference-bench raw reports.
// Usage: node apps/showcase/performance/extract.mjs path/to/c100-final-v3
// The deployed build reads the committed summaries, not the bulky private working directory.
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../..');
const source = path.resolve(process.argv[2] ?? path.join(root, 'bench/ref/results/c100-final-v3'));
const checkpoint = 'cd1532469e4e08adddb9d4db259ac517e77be40c';
const profiles = ['desktop-gpu', 'retina-gpu', 'svg-floor'];
const datasets = {};
let workloads = {}, units = {}, protocol = {};

await fs.mkdir(path.join(here, 'reports'), {recursive:true});
for (const name of profiles) {
  const raw = await fs.readFile(path.join(source, name + '.json'));
  const r = JSON.parse(raw);
  if (r.schema !== 'axylo.ref-bench.v3' || r.axylo.commit !== checkpoint) throw new Error('Unexpected report revision: ' + name);
  const selected = new Set(r.selection.caseIds);
  if (selected.size !== (name === 'svg-floor' ? 13 : 30)) throw new Error('Unexpected workload count: ' + name);
  const metrics = {};
  const cases = {};
  for (const c of r.cases) {
    const {caseId, arm, config} = c.key;
    cases[[caseId, arm, config].join('|')] = {
      status:c.status, reason:c.reason, nonRanking:c.nonRanking,
      visual:c.visualCheck?.status ?? null,
      metrics:Object.fromEntries(Object.entries(c.metrics ?? {}).map(([id,m]) => {
        if (!Object.hasOwn(metrics,id)) metrics[id] = m.unit;
        return [id, {status:m.status, ...(m.summary ? {median:m.summary.median,n:m.summary.n,p95:m.summary.p95,ci95:m.summary.ci95} : {})}];
      })),
    };
  }
  for(const w of r.spec.workloads) if (selected.has(w.id)) workloads[w.id] = w;
  Object.assign(units, metrics);
  protocol = r.spec.protocol;
  const ratios = Object.fromEntries(r.ratios.map(x => [
    [x.key.caseId,x.lens,x.peer,x.metric].join('|'),
    {ratio:x.ratio,n:x.n,ci95:x.ci95,peerConfig:x.peerConfig,motionMismatch:x.motionMismatch},
  ]));
  const counts = {};
  for (const c of r.cases) counts[c.status] = (counts[c.status] ?? 0)+1;
  datasets[name] = {
    name, commit:checkpoint, sha256:createHash('sha256').update(raw).digest('hex'),
    specHash:r.specHash, startedAt:r.startedAt, finishedAt:r.finishedAt,
    sampling:r.sampling, profile:r.spec.profiles[r.selection.profiles[0]], casesCount:r.cases.length,
    environment:{cpu:r.env.cpu,os:r.env.os,arch:r.env.arch,chrome:r.env.chrome.version,node:r.env.node,
      packages:Object.fromEntries(['uplot','chart.js','echarts'].map(k => [k,r.env.packages[k]]))},
    caseIds:r.selection.caseIds, lenses:r.selection.lenses, arms:r.selection.arms, counts, cases, ratios,
  };
  await fs.copyFile(path.join(source,name+'.md'),path.join(here,'reports',name+'.md'));
}
const compact = { schema:'axylo.performance-evidence/1',checkpoint,workloads,units,protocol,datasets };
await fs.writeFile(path.join(here,'evidence.json'),JSON.stringify(compact)+'\n');
await fs.copyFile(path.join(root,'docs/progress/post-e2-k-certification-ledger.md'),path.join(here,'reports','k7-certification-ledger.md'));
console.log('Summary', profiles.map(name=>[name,datasets[name].casesCount,Object.keys(datasets[name].ratios).length]));
console.log('Portable JSON bytes', Buffer.byteLength(JSON.stringify(compact)));
