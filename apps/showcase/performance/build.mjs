// Reproducible static performance site, independent of the original 130 MB raw run.
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.join(here, 'dist');
const data = JSON.parse(await fs.readFile(path.join(here,'evidence.json'), 'utf8'));
if (data.schema !== 'axylo.performance-evidence/1' || Object.keys(data.datasets).length !== 3) throw new Error('Invalid portable benchmark evidence');
await fs.rm(out, {recursive:true,force:true});
await fs.mkdir(out,{recursive:true});
for(const f of ['index.html','app.js','performance.css','evidence.json']) await fs.copyFile(path.join(here,f),path.join(out,f));
await fs.copyFile(path.join(here,'..','site.css'),path.join(out,'base.css'));
await fs.cp(path.join(here,'reports'),path.join(out,'reports'),{recursive:true});
console.log('Axylo performance explorer built to apps/showcase/performance/dist');
