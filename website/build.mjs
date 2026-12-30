// Builds the website into website/dist: home page, documentation, gallery and benchmarks.
// Needs the packages built first (`npm run build`).
import { buildSite } from './lib/site.mjs';

const started = performance.now();
const { pages, examples, outDir } = await buildSite();
console.log(`${pages} pages and ${examples} live examples in ${Math.round(performance.now() - started)} ms → ${outDir}`);
