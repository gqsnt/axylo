// Reproducible static performance site, independent of the original 130 MB raw run.
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.join(here, 'dist');
const data = JSON.parse(await fs.readFile(path.join(here,'evidence.json'), 'utf8'));
if (data.schema !== 'axylo.performance-evidence/1' || Object.keys(data.datasets).length !== 3) throw new Error('Invalid portable benchmark evidence');

const desktop=data.datasets['desktop-gpu'],retina=data.datasets['retina-gpu'],floor=data.datasets['svg-floor'];
const peers=['axylo','uplot','chartjs','echarts'];
const peerNames={axylo:'Axylo',uplot:'uPlot',chartjs:'Chart.js',echarts:'ECharts','svg-floor':'SVG floor'};
const workloadNames={
  'line-3x120':'Line · 3 × 120','line-1x100k':'Line · 100k points','line-1x1m':'Line · 1 million points','area-3x120':'Area · 3 × 120',
  'bar-3x24':'Bar · 3 × 24','donut-1x8':'Donut · 8 slices','pie-1x8':'Pie · 8 slices','scatter-1x10k':'Scatter · 10k points',
  'bubble-1x1k':'Bubble · 1k points','candlestick-200':'Candlestick · 200','heatmap-24x7':'Heatmap · 24 × 7','radar-3x6':'Radar · 3 × 6',
  'treemap-40':'Treemap · 40','sunburst-40':'Sunburst · 40','tree-40':'Tree · 40','sankey-20':'Sankey · 20','gauge-1':'Gauge · 1',
  'funnel-6':'Funnel · 6','graph-40':'Graph · 40','parallel-1000':'Parallel coordinates · 1k','multi-24x-line':'Dashboard · 24 line charts',
  'multi-12x-mixed':'Dashboard · 12 mixed charts','multi-8x-niche':'Dashboard · 8 specialty charts','hover-1x100k':'Hover · 100k line',
  'hover-3x120-multi':'Hover · 3 × 120 line','zoom-1x100k':'Zoom · 100k line','stream-w600':'Stream · 600-point window',
  'resize-12x-mixed':'Resize · 12 mixed charts','memory-24x-line':'Memory · 24 line charts','leak-100x-line-3x120':'Lifecycle · 100 cycles',
};
const h=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const finite=v=>typeof v==='number'&&Number.isFinite(v);
const digits=(v,n=3)=>v===0?'0':Number(v.toPrecision(n)).toLocaleString('en-US',{maximumFractionDigits:8});
const multiple=v=>v<1.1?digits(v,3):v<10?v.toFixed(1):digits(v,3);
function format(value,unit){
  if(!finite(value))return '—';
  if(unit==='ms')return Math.abs(value)>=1000?digits(value/1000)+' s':digits(value)+' ms';
  if(unit==='bytes'||unit==='bytes/cycle'){
    const suffix=unit==='bytes/cycle'?'/cyc':'';
    if(Math.abs(value)>=1048576)return digits(value/1048576)+' MiB'+suffix;
    if(Math.abs(value)>=1024)return digits(value/1024)+' KiB'+suffix;
    return digits(value)+' B'+suffix;
  }
  return digits(value)+' '+(unit??'');
}
const findCase=(d,id,arm)=>d.cases[[id,arm,'default'].join('|')];
const read=(d,id,arm,m)=>findCase(d,id,arm)?.metrics[m]?.median;
const ratio=(d,id,arm,m)=>d.ratios[[id,'default',arm,m].join('|')];
const advantage=(d,id,arm,m)=>{
  const raw=ratio(d,id,arm,m)?.ratio,a=read(d,id,'axylo',m),b=read(d,id,arm,m);
  return finite(raw)&&raw>0&&finite(a)&&finite(b)&&a>0&&b>0?1/raw:null;
};
const val=(d,id,arm,m)=>format(read(d,id,arm,m),data.units[m]);
const adv=(d,id,arm,m)=>multiple(advantage(d,id,arm,m))+'×';
const cpu='mainThreadCpuMs',heap='jsHeapRetainedBytes',pss='rendererPssBytes',wall='wallFirstVisibleMs';
const classes=[];
function bars(d,id,m,arms=peers){
  const max=Math.max(...arms.map(a=>read(d,id,a,m)??0));
  return '<div class="bars">'+arms.map(arm=>{
    const v=read(d,id,arm,m),i=classes.length;
    classes.push('.data-bar .bar-'+i+'{width:'+(max>0&&finite(v)?Math.max(0,v/max)*100:0)+'%}');
    return '<div class="data-bar '+arm+'"><span class="bar-label">'+h(peerNames[arm])+'</span><span class="bar-track" aria-hidden="true"><span class="bar-fill bar-'+i+'"></span></span><strong class="bar-value" title="'+h(v+' '+data.units[m])+'">'+h(format(v,data.units[m]))+'</strong></div>';
  }).join('')+'</div>';
}
const primary=id=>id==='memory-24x-line'?heap:id==='leak-100x-line-3x120'?'leakSlopeBytesPerCycle':cpu;
function cell(d,id,arm,m){
  const c=findCase(d,id,arm),v=read(d,id,arm,m);
  if(!c||!finite(v)){
    const status=c?.status==='timeout'?'Timeout':c?.status==='error'?'Error':c?'Unavailable':'Out of scope';
    return '<td><span class="matrix-unscored"'+(c?.reason?' title="'+h(c.reason)+'"':'')+'>'+status+'</span></td>';
  }
  if(arm==='axylo')return '<td><span class="matrix-value" title="'+h(v+' '+data.units[m])+'">'+h(format(v,data.units[m]))+'</span></td>';
  const a=advantage(d,id,arm,m),r=ratio(d,id,arm,m);
  const mark=r?.ci95?.[0]<=1&&r?.ci95?.[1]>=1?'*':'';
  const caveat=(id==='line-1x1m'&&arm!=='uplot')||(id.startsWith('hover-')&&arm==='echarts')?'†':'';
  const word=m===cpu?' slower':' more';
  let text='—',cls='neutral';
  if(a!==null && a>=1){text=multiple(a)+'×';cls='advantage';}
  else if(a!==null){text=multiple(1/a)+'×'+word;cls='loss';}
  const title=a!==null?`Paired peer/Axylo cost advantage: ${a}; reciprocal 95% interval: ${r?.ci95?.every(x=>finite(x)&&x>0)?1/r.ci95[1]+' – '+1/r.ci95[0]:'unavailable'}`:'No positive paired cost ratio';
  return '<td><span class="matrix-peer '+cls+'" title="'+h(title)+'">'+h(text)+(mark||caveat?'<sup>'+h(mark+caveat)+'</sup>':'')+'</span><span class="matrix-absolute" title="'+h(v+' '+data.units[m])+'">'+h(format(v,data.units[m]))+'</span></td>';
}
const groups=[
  ['Single charts · main-thread CPU','single'],['Dashboards · main-thread CPU','multi'],
  ['Hover, zoom, stream & resize · aggregate main-thread CPU','interactive'],['Memory & lifecycle · retained JS heap / growth slope','memory'],
];
function matrix(){
  let body='';
  for(const [label,category] of groups){
    body+='<tr class="matrix-group"><th colspan="5" scope="rowgroup">'+h(label)+'</th></tr>';
    for(const id of desktop.caseIds.filter(id=>data.workloads[id].category===category)){
      const m=primary(id),note=m===heap?'Retained JS heap':m==='leakSlopeBytesPerCycle'?'Heap growth slope':null;
      body+='<tr data-workload="'+h(id)+'"><th scope="row"><span class="matrix-workload">'+h(workloadNames[id]??id)+'</span>'+(note?'<span class="matrix-absolute">'+note+'</span>':'')+'</th>'+peers.map(arm=>cell(desktop,id,arm,m)).join('')+'</tr>';
    }
  }
  return '<table class="static-workloads"><caption class="sr-only">Axylo absolute cost and paired advantage over each peer, with peer absolute cost underneath</caption><colgroup><col><col><col><col><col></colgroup><thead><tr><th scope="col">Workload</th><th scope="col">Axylo<small>cost observed</small></th><th scope="col">vs uPlot<small>Axylo advantage</small></th><th scope="col">vs Chart.js<small>Axylo advantage</small></th><th scope="col">vs ECharts<small>Axylo advantage</small></th></tr></thead><tbody>'+body+'</tbody></table>';
}
const slots={
  DASHBOARD:bars(desktop,'multi-24x-line',cpu),
  DASHBOARD_ADVANTAGE:'<strong>'+adv(desktop,'multi-24x-line','uplot',cpu)+' vs uPlot · '+adv(desktop,'multi-24x-line','chartjs',cpu)+' vs Chart.js</strong>'+adv(desktop,'multi-24x-line','echarts',cpu)+' CPU advantage against ECharts on this workload.',
  FIRST_CHART:bars(desktop,'line-3x120',cpu),
  FIRST_ADVANTAGE:'Similar to uPlot in this small-chart fixture (the paired interval includes parity), with <strong>'+adv(desktop,'line-3x120','chartjs',cpu)+' CPU advantage</strong> over Chart.js.',
  HEAP:bars(desktop,'memory-24x-line',heap),
  HEAP_ADVANTAGE:'<strong>'+adv(desktop,'memory-24x-line','chartjs',heap)+' less retained JS heap</strong> than Chart.js by the paired cost comparison.',
  PSS:bars(desktop,'memory-24x-line',pss),
  PSS_ADVANTAGE:'<strong>'+adv(desktop,'memory-24x-line','echarts',pss)+' renderer PSS advantage</strong> against ECharts in the measured fixture.',
  DENSE_CPU:bars(desktop,'line-1x1m',cpu,['axylo','uplot']),
  DENSE_WALL:bars(desktop,'line-1x1m',wall,['axylo','uplot']),
  DENSE_NOTE:'<strong>'+adv(desktop,'line-1x1m','uplot',cpu)+' CPU advantage</strong> against uPlot, but Axylo’s first-visible wall checkpoint is '+val(desktop,'line-1x1m','axylo',wall)+' vs '+val(desktop,'line-1x1m','uplot',wall)+'. Lower CPU does not mean a faster first-visible frame here.',
  STREAM:bars(desktop,'stream-w600',cpu),
  STREAM_NOTE:'<strong>Axylo is '+multiple(1/advantage(desktop,'stream-w600','uplot',cpu))+'× higher in main-thread CPU cost than uPlot</strong> by paired blocks, while remaining lower than Chart.js and ECharts on this workload.',
  MATRIX:matrix(),
  RETINA:bars(retina,'multi-24x-line',cpu),
  RETINA_ADVANTAGE:'<strong>'+adv(retina,'multi-24x-line','uplot',cpu)+' CPU advantage</strong> against uPlot at DPR 2, compared with '+adv(desktop,'multi-24x-line','uplot',cpu)+' at DPR 1 in the paired comparison.',
  FLOOR:bars(floor,'line-1x100k',cpu,['axylo','svg-floor']),
  FLOOR_NOTE:'Axylo uses '+multiple(1/advantage(floor,'line-1x100k','svg-floor',cpu))+'× the bare SVG control’s CPU by the paired comparison in this dense case, a useful lower-bound reference rather than a competitor.',
};

await fs.rm(out, {recursive:true,force:true});
await fs.mkdir(out,{recursive:true});
await fs.mkdir(path.join(out,'explorer'),{recursive:true});
let html=await fs.readFile(path.join(here,'editorial.html'),'utf8');
html=html.replace(/\{\{([A-Z_]+)\}\}/g,(_,name)=>{if(!Object.hasOwn(slots,name))throw new Error('Missing editorial slot: '+name);return slots[name];});
if(/\{\{/.test(html))throw new Error('Unrendered editorial slot');
await fs.writeFile(path.join(out,'index.html'),html);
await fs.writeFile(path.join(out,'data-bars.css'),classes.join('\n')+'\n');
for(const f of ['app.js','theme.js','performance.css','editorial.css','evidence.json']) await fs.copyFile(path.join(here,f),path.join(out,f));
await fs.copyFile(path.join(here,'..','site.css'),path.join(out,'base.css'));
await fs.cp(path.join(here,'reports'),path.join(out,'reports'),{recursive:true});

// Retain the fully interactive inspector as a secondary route, not a second marketing page.
// It continues to load the same portable evidence and expose all lenses and metrics.
const old=await fs.readFile(path.join(here,'index.html'),'utf8');
const start=old.indexOf('    <section class="section shaded" aria-labelledby="explorer-heading" id="explorer">');
const end=old.indexOf('    <section class="section wrap" id="floor">');
if(start<0||end<0)throw new Error('Explorer source markup changed');
const excerpt=old.slice(start,end).replace('02 / WORKLOAD EXPLORER','FULL BENCHMARK EXPLORER').replace('Look beyond one chart.','Inspect the measured evidence.').replace('<p id="ratio-explanation" class="footnote">Ratio = median of paired Axylo / peer block costs, not a quotient of the displayed arm medians. A ratio below 1 means lower measured cost for Axylo; above 1 means higher. A confidence interval including 1 does not establish a clear difference.</p>','<p id="ratio-explanation" class="footnote">Axylo advantage = peer cost / Axylo cost (reciprocal of the paired-block median ratio, not a quotient of the displayed medians). A higher multiple means lower cost; higher-cost results explicitly say slower or more. Intervals including 1 do not establish a clear difference.</p>');
const explorer=old.slice(0,old.indexOf('  <main id="main">')).replaceAll('href="../','href="../../').replace('src="../icon.svg"','src="../../icon.svg"').replace('href="./base.css"','href="../base.css"').replace('href="./performance.css"','href="../performance.css"').replace('src="./app.js"','src="../app.js"').replace('<a href="#explorer">Explorer</a>','<a href="../">Performance overview</a>').replace(' / performance',' / evidence').replace('<title>Performance — Axylo</title>','<title>Benchmark explorer — Axylo</title>')
 + '<main id="main"><section class="wrap explorer-preface"><a class="text-btn" href="../">← Back to the performance overview</a><p class="footnote">Historical C100 evidence · Dec 6, 2026 · Chrome 158.0.8127.107. Speed rows are partial because critical-path timing was unavailable; actual CPU, wall checkpoints and memory metrics are preserved separately.</p></section>'+excerpt+'<section class="wrap section"><a href="../evidence.json">Compact evidence JSON ↗</a> · <a href="../reports/desktop-gpu.md">Original Desktop report ↗</a> · <a href="../reports/retina-gpu.md">Original Retina report ↗</a> · <a href="../reports/svg-floor.md">Original SVG-floor report ↗</a></section></main></body></html>';
await fs.writeFile(path.join(out,'explorer/index.html'),explorer);
console.log('Axylo performance overview and evidence explorer built to apps/showcase/performance/dist');
