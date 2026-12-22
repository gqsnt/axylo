const el = id => document.getElementById(id);
const create = (tag, cls, txt) => {
  const item=document.createElement(tag);
  if(cls) item.className=cls;
  if(txt!==undefined) item.textContent=txt;
  return item;
};
const peerNames={axylo:'Axylo',uplot:'uPlot',chartjs:'Chart.js',echarts:'ECharts','svg-floor':'SVG floor',null:'Null control'};
const metricNames={
  mainThreadCpuMs:'Main-thread CPU',firstDataCpuMs:'First-data CPU',totalCpuMs:'Total CPU',otherMainMs:'Other main-thread CPU',
  jsMs:'JavaScript CPU',styleLayoutMs:'Style/layout CPU',paintCompositeMs:'Paint/composite CPU',offMainCpuMs:'Off-main-thread CPU',
  criticalPathMs:'Linked critical-path timing',wallFirstVisibleMs:'Wall checkpoint: first visible',wallSettledMs:'Wall checkpoint: settled',
  syncMountMs:'Synchronous mount',coldSyncMountMs:'Cold synchronous mount',domNodes:'DOM nodes',tracedOverheadRatio:'Trace overhead ratio',
  hoverActivePct:'Hover activity',opWallMs:'Operation wall time',droppedFramePct:'Dropped frames',
  jsHeapRetainedBytes:'Retained JS heap',backingStorageBytes:'JS backing storage',eventListeners:'Event listeners',canvasBackingBytes:'Canvas backing storage',
  rendererPssBytes:'Renderer PSS',gpuPssBytes:'GPU PSS',leakSlopeBytesPerCycle:'Heap growth slope',leakDeltaBytes:'Heap growth delta',
  domNodeDelta:'DOM node change',nullControlSlopeBytesPerCycle:'Null-control heap slope',
};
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
const lensNotes={
  default:'Default recipe · all supported peers · animations disabled in every library.',
  'match-uplot':'Match uPlot · Axylo uses the peer-specific recipe; uPlot uses its default recipe. Other peers are outside this comparison.',
  'match-chartjs':'Match Chart.js · Axylo uses the peer-specific recipe; Chart.js uses its default recipe. Other peers are outside this comparison.',
  'match-echarts':'Match ECharts · Axylo uses the peer-specific recipe; ECharts uses its default recipe. Other peers are outside this comparison.',
  crafted:'Crafted UI/UX · libraries use prescribed visual and interaction design goals, with animation disabled.',
};
const isFiniteValue=v=>typeof v==='number' && Number.isFinite(v);
const digits=(v,n=3)=>v===0?'0':Number(v.toPrecision(n)).toLocaleString('en-US',{maximumFractionDigits:8});
function format(value,unit){
  if(!isFiniteValue(value))return '—';
  if(unit==='ms')return Math.abs(value)>=1000?digits(value/1000)+' s':digits(value)+' ms';
  if(unit==='bytes'||unit==='bytes/cycle'){
    const suffix=unit==='bytes/cycle'?'/cyc':'';
    if(Math.abs(value)>=1048576)return digits(value/1048576)+' MiB'+suffix;
    if(Math.abs(value)>=1024)return digits(value/1024)+' KiB'+suffix;
    return digits(value)+' B'+suffix;
  }
  if(unit==='%')return digits(value)+'%';
  if(unit==='ratio')return digits(value)+'×';
  return digits(value)+' '+(unit??'');
}
const ratioText=v=>isFiniteValue(v)?digits(v,3)+'×':'—';
const isCost=m=>m!=='hoverActivePct'&&m!=='tracedOverheadRatio';
function costAdvantage(d,id,lens,arm,m,r){
  const a=read(d,id,'axylo',m,lens),b=read(d,id,arm,m,lens);
  return isCost(m)&&isFiniteValue(r?.ratio)&&r.ratio>0&&isFiniteValue(a)&&isFiniteValue(b)&&a>0&&b>0?1/r.ratio:null;
}
function advantageLabel(a,m){
  if(a===null)return 'No positive paired cost ratio';
  if(a>=1)return ratioText(a)+' advantage';
  return ratioText(1/a)+(m.endsWith('Ms')?' slower':' higher cost');
}
const intervalText=(ci,formatter)=>Array.isArray(ci)&&ci.length===2&&ci.every(isFiniteValue)?ci.map(formatter).join(' – '):'unavailable';
function primary(id){return id==='memory-24x-line'?'jsHeapRetainedBytes':id==='leak-100x-line-3x120'?'leakSlopeBytesPerCycle':'mainThreadCpuMs';}
let evidence;
let gpuProfile='desktop-gpu';
let selectedWorkload='multi-24x-line';
let selectedMetric='mainThreadCpuMs';
const theme=el('theme');
function setTheme(dark){document.documentElement.dataset.theme=dark?'dark':'light';theme.setAttribute('aria-pressed',String(dark));theme.setAttribute('aria-label','Switch to '+(dark?'light':'dark')+' theme');}
setTheme(window.matchMedia('(prefers-color-scheme: dark)').matches);
theme.addEventListener('click',()=>setTheme(document.documentElement.dataset.theme!=='dark'));

const currentDataset=()=>evidence.datasets[el('profile').value];
const currentLens=()=>el('lens').value;
const activePeers=(d,lens)=>d.name==='svg-floor'?['axylo','svg-floor']:lens.startsWith('match-')?['axylo',lens.slice(6)]:['axylo','uplot','chartjs','echarts'];
const armConfig=(arm,lens)=>arm==='axylo'?lens:lens==='crafted'?'crafted':'default';
const findCase=(d,id,arm,lens='default')=>d.cases[[id,arm,armConfig(arm,lens)].join('|')];
const findRatio=(d,id,lens,arm,metric)=>d.ratios[[id,lens,arm,metric].join('|')];
const read=(d,id,arm,metric,lens='default')=>findCase(d,id,arm,lens)?.metrics[metric]?.median;
function statusLabel(c){
  if(!c) return 'Out of scope';
  return ({ok:'Complete',partial:'Partial',timeout:'Timeout',error:'Error'})[c.status]??c.status;
}
function statusOf(c,m){
  if(!c)return 'out of scope';
  if(c.status==='timeout'||c.status==='error')return c.status;
  if(!m || m.status!=='ok'||!isFiniteValue(m.median))return m?.status??'not recorded';
  return 'measured';
}
function comparison(d,id,metric,peers){
  const values=peers.map(arm=>[arm,read(d,id,arm,metric)]);
  const max=Math.max(0,...values.map(([,v])=>isFiniteValue(v)?v:0));
  const box=create('div','comparison');
  for(const [arm,v] of values){
    const row=create('div','comparison-row '+arm);
    const label=create('span','peer-label',peerNames[arm]);
    const track=create('div','bar-track');track.setAttribute('aria-hidden','true');
    const fill=create('div','bar-fill');fill.style.width=max>0&&isFiniteValue(v)?(Math.max(0,v/max)*100)+'%':'0%';track.append(fill);
    row.append(label,track,create('span','metric-num',format(v,evidence.units[metric])));
    box.append(row);
  }
  return box;
}
function selectWorkload(id,metric,profile=gpuProfile,lens='default'){
  el('profile').value=profile;el('lens').value=lens;el('category').value='all';
  selectedWorkload=id;selectedMetric=metric;renderExplorer();
  el('explorer').scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  el('workload').focus({preventScroll:true});
}
function card(d, item){
  const a=read(d,item.id,'axylo',item.metric);
  const c=create('article','panel metric-card');
  c.append(create('span','source',item.kicker),create('h3','',item.title),create('p','metric-kind',metricNames[item.metric]));
  const v=create('div','hero-metric',format(a,evidence.units[item.metric]));c.append(v);
  c.append(comparison(d,item.id,item.metric,item.peers??['axylo','uplot','chartjs','echarts']));
  c.append(create('p','footnote',item.note(d)));
  const btn=create('button','text-btn','Inspect details ↗');btn.type='button';
  btn.addEventListener('click',()=>selectWorkload(item.id,item.metric,d.name));c.append(btn);
  return c;
}
function renderHighlights(){
  if(!el('highlights'))return;
  const d=evidence.datasets[gpuProfile];
  const cards=[
    {id:'multi-24x-line',metric:'mainThreadCpuMs',kicker:'01 / DASHBOARD',title:'24 charts, one dashboard',note:()=> 'Aggregate renderer main-thread work to mount 24 line charts. Not a frame or paint duration.'},
    {id:'memory-24x-line',metric:'jsHeapRetainedBytes',kicker:'02 / RETAINED HEAP',title:'Memory after mounting',note:()=> 'Mounted-minus-fixture JS heap after GC. Renderer and GPU memory are separate metrics.'},
    {id:'memory-24x-line',metric:'rendererPssBytes',kicker:'03 / PROCESS MEMORY',title:'Beyond the JS heap',note:()=> 'Renderer proportional set size (PSS), distinct from JavaScript heap and GPU PSS.'},
    {id:'line-3x120',metric:'mainThreadCpuMs',kicker:'04 / FIRST CHART',title:'Small, ordinary charts',note:()=> 'Three series × 120 points. A tiny chart should not need a large amount of CPU work.'},
    {id:'line-1x1m',metric:'mainThreadCpuMs',kicker:'05 / DENSE DATA',title:'One million points',peers:['axylo','uplot'],note:d=> 'CPU is lower here, but the first-visible wall checkpoint is '+format(read(d,'line-1x1m','axylo','wallFirstVisibleMs'),'ms')+' for Axylo vs '+format(read(d,'line-1x1m','uplot','wallFirstVisibleMs'),'ms')+' for uPlot. The larger peers’ costs are in the explorer.'},
    {id:'stream-w600',metric:'mainThreadCpuMs',kicker:'06 / A REAL TRADE-OFF',title:'Live streaming',note:()=> 'Sum across 300 updates, not per-update latency. uPlot uses less main-thread CPU in this workload.'},
  ];
  el('highlights').replaceChildren(...cards.map(item=>card(d,item)));
  el('hero-profiles').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.profile===gpuProfile)));
}
function renderFloor(){
  if(!el('floor-cards'))return;
  const d=evidence.datasets['svg-floor'];
  el('floor-cards').replaceChildren(...[
    {id:'line-3x120',metric:'mainThreadCpuMs',kicker:'SINGLE / SMALL',title:'360 line observations',peers:['axylo','svg-floor'],note:()=> 'The bare control wins on a small chart; Axylo implements more responsibilities.'},
    {id:'line-1x100k',metric:'mainThreadCpuMs',kicker:'SINGLE / DENSE',title:'100k-point line',peers:['axylo','svg-floor'],note:()=> 'Compare the dense drawing workload with a specialized mark-only control.'},
    {id:'parallel-1000',metric:'mainThreadCpuMs',kicker:'SPECIALTY / 1000',title:'Parallel coordinates',peers:['axylo','svg-floor'],note:()=> 'Axylo is lower here; this is a control observation, not an equivalent-feature ranking.'},
  ].map(item=>card(d,item)));
}
const options=(control,items,selected)=>{
  control.replaceChildren(...items.map(([v,label])=>{const option=create('option','',label);option.value=v;return option;}));
  if(items.some(([v])=>v===selected))control.value=selected;
  return control.value;
};
function filteredIds(d,lens){
  const category=el('category').value;
  return d.caseIds.filter(id=> (category==='all'||evidence.workloads[id].category===category) && Boolean(findCase(d,id,'axylo',lens)));
}
function detailDescription(id,d,metric){
  const w=evidence.workloads[id];
  let desc=w.category==='interactive'?`${w.steps} measured ${w.operation} steps in the workload. `:w.category==='memory'?(id.startsWith('leak')?'100 lifecycle cycles with checkpoints. ':'Mounted-minus-fixture memory, two GCs per checkpoint. '):w.category==='multi'?`${w.charts.length} separate chart instances (${Array.from(new Set(w.charts)).join(', ')}). `:'Single chart fixture. ';
  if(metric==='criticalPathMs')desc+='Linked presentation critical path was unavailable in this run.';
  else if(metric==='hoverActivePct')desc+='Recorded share of operation samples with hover active; higher is meaningful, unlike time and memory costs.';
  else if(metric==='droppedFramePct')desc+='Unavailable values are not interpreted as zero dropped frames.';
  else if(metric==='mainThreadCpuMs')desc+='Exclusive main-thread CPU across the workload, not wall-clock presentation time.';
  else if(metric.startsWith('wall'))desc+='Render witness / quiet frame checkpoint, not physical presentation.';
  return desc;
}
function renderDetail(d,lens,peers){
  const w=selectedWorkload;
  const metricSet=new Set();
  for(const arm of peers){for(const k of Object.keys(findCase(d,w,arm,lens)?.metrics??{}))metricSet.add(k);}
  const metricChoices=Array.from(metricSet).map(m=>[m,metricNames[m]??m]);
  const defaultMetric=metricSet.has(selectedMetric)?selectedMetric:primary(w);
  selectedMetric=options(el('metric'),metricChoices,defaultMetric);
  const m=selectedMetric;
  el('detail-title').textContent=workloadNames[w]??w;
  el('detail-description').textContent=detailDescription(w,d,m);
  const values=peers.map(arm=>{const c=findCase(d,w,arm,lens);return {arm,c,v:c?.metrics[m]};});
  const max=Math.max(0,...values.map(x=>isFiniteValue(x.v?.median)?x.v.median:0));
  const unit=evidence.units[m];
  const rows=values.map(({arm,c,v})=>{
    const row=create('div','detail-row '+arm); const label=create('div','');
    label.append(create('span','peer-label',peerNames[arm]),create('span','sub',statusLabel(c)));
    if(c?.reason)label.title=c.reason;
    const track=create('div','detail-track');track.setAttribute('aria-hidden','true');const fill=create('div','bar-fill');
    fill.style.width=max>0&&isFiniteValue(v?.median)?Math.max(0,v.median/max)*100+'%':'0%';track.append(fill);
    const value=create('div','value',format(v?.median,unit));const status=statusOf(c,v);
    if(isFiniteValue(v?.median)){value.title=String(v.median)+' '+unit;value.append(create('span','sub',`${v.n} samples · p95 ${format(v.p95,unit)}`));}
    else value.append(create('span','sub',status));
    const details=create('div','ratio-detail');const ratio=findRatio(d,w,lens,arm,m);
    if(arm==='axylo'){
      details.append(create('strong','',status==='measured'?'Observed median':status));
      if(c?.reason)details.append(create('span','sub',c.reason));
    }else if(ratio && isFiniteValue(ratio.ratio)){
      const incl=ratio.ci95?.[0]<=1&&ratio.ci95?.[1]>=1;
      const a=costAdvantage(d,w,lens,arm,m,ratio);
      if(a!==null){
        const ci=ratio.ci95?.every(x=>isFiniteValue(x)&&x>0)?[1/ratio.ci95[1],1/ratio.ci95[0]]:null;
        details.append(create('strong','',`Axylo vs ${peerNames[arm]}: ${advantageLabel(a,m)}`),create('span','sub',`Peer/Axylo 95% interval: ${intervalText(ci,ratioText)} · ${ratio.n} blocks`));
      }else if(m==='hoverActivePct'){
        details.append(create('strong','',`Axylo / ${peerNames[arm]} hover activity: ${ratioText(ratio.ratio)}`),create('span','sub','Hover coverage: higher is better.'));
      }else details.append(create('strong','','No positive paired cost ratio'),create('span','sub','Compare the measured absolute values.'));
      if(incl)details.append(create('span','sub','Reported interval includes 1.'));
    }else details.append(create('strong','',status),create('span','sub',c?.reason??'No paired ratio in this evidence.'));
    row.append(label,track,value,details);return row;
  });
  el('detail-bars').replaceChildren(...rows);
  const cpuNull=d.name!=='svg-floor'&&lens==='default'&&m==='mainThreadCpuMs'?read(d,w,'null',m):undefined;
  const notes=[`Metric: ${metricNames[m]??m}. Measured values are actual arm medians; Axylo advantage is the reciprocal of the report's paired cost ratio, not a quotient of medians.`];
  if(isFiniteValue(cpuNull))notes.push('Null-control median CPU '+format(cpuNull,'ms')+'; Axylo minus null = '+format((read(d,w,'axylo',m)??0)-cpuNull,'ms')+' (difference of medians).');
  if(m==='hoverActivePct')notes.push('For hover activity, higher values indicate more active hover; cost direction does not apply.');
  el('detail-note').textContent=notes.join(' ');
}
function renderTable(d,lens,peers,ids){
  const table=el('workload-table'); const caption=create('caption','sr-only','Primary measurements and paired Axylo-to-peer cost ratios');
  const thead=create('thead'),header=create('tr');for(const col of ['Workload',...peers.map(arm=>peerNames[arm])]){const th=create('th','',col);th.scope='col';header.append(th);}thead.append(header);
  const tbody=create('tbody');
  for(const id of ids){
    const row=create('tr'),th=create('th');th.scope='row'; const btn=create('button','workload-btn',workloadNames[id]??id);btn.type='button';
    btn.addEventListener('click',()=>{selectedWorkload=id;selectedMetric=primary(id);el('workload').value=id;renderDetail(d,lens,peers);el('selection').scrollIntoView({block:'start'});el('workload').focus({preventScroll:true});});
    th.append(btn,create('span','table-meta',metricNames[primary(id)]));row.append(th);
    for(const arm of peers){
      const cell=create('td'),c=findCase(d,id,arm,lens),met=primary(id),v=c?.metrics[met],status=statusOf(c,v);
      const measured=isFiniteValue(v?.median);
      cell.append(create('span','table-value',measured?format(v.median,evidence.units[met]):statusLabel(c)));
      if(measured){
        cell.title=String(v.median)+' '+evidence.units[met];
        const meta=create('span','table-meta',c.status==='partial'?'partial · measured':`${v.n} samples`);
        if(c.reason)meta.title=c.reason;
        const ratio=findRatio(d,id,lens,arm,met);
        if(arm!=='axylo'){
          const a=costAdvantage(d,id,lens,arm,met,ratio);
          if(a!==null){
            const cls=a>1?'good':a<1?'warn':'';
            meta.append(create('span','table-ratio '+cls,advantageLabel(a,met)));
          }
        }
        cell.append(meta);
      }else if(c?.reason)cell.title=c.reason;
      row.append(cell);
    }
    tbody.append(row);
  }
  table.replaceChildren(caption,thead,tbody);el('table-count').textContent=`${ids.length} of ${d.caseIds.length} workloads`;
}
function renderExplorer(){
  const d=currentDataset(),isFloor=d.name==='svg-floor';
  if(isFloor)el('lens').value='default';
  el('lens').disabled=isFloor;
  if(!isFloor){gpuProfile=d.name;renderHighlights();}
  const lens=currentLens(),peers=activePeers(d,lens);
  el('lens-note').textContent=isFloor?'Control-only comparison. SVG floor is not a feature-equivalent chart library; the heatmap control failed the visual oracle.':lensNotes[lens];
  let ids=filteredIds(d,lens);
  if(!ids.length){el('category').value='all';ids=filteredIds(d,lens);}
  selectedWorkload=options(el('workload'),ids.map(id=>[id,workloadNames[id]??id]),selectedWorkload);
  renderDetail(d,lens,peers);renderTable(d,lens,peers,ids);
}
async function start(){
  const response=await fetch(new URL('./evidence.json',import.meta.url));
  if(!response.ok)throw new Error('Evidence fetch failed');
  evidence=await response.json();
  if(evidence.schema!=='axylo.performance-evidence/1')throw new Error('Evidence schema mismatch');
  el('hero-profiles')?.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{
    gpuProfile=b.dataset.profile; el('profile').value=gpuProfile;renderExplorer();
  }));
  for(const id of ['profile','lens','category'])el(id).addEventListener('change',()=>renderExplorer());
  el('workload').addEventListener('change',()=>{selectedWorkload=el('workload').value;selectedMetric=primary(selectedWorkload);renderExplorer();});
  el('metric').addEventListener('change',()=>{selectedMetric=el('metric').value;renderDetail(currentDataset(),currentLens(),activePeers(currentDataset(),currentLens()));});
  el('show-floor')?.addEventListener('click',()=>selectWorkload('line-3x120','mainThreadCpuMs','svg-floor'));
  renderExplorer();renderFloor();
}
start().catch(error=>{
  console.error(error);
  const container=el('highlights')??el('detail-bars');
  container?.append(create('p','status','Could not load interactive benchmark summaries. The complete historical reports remain linked below.'));
});
