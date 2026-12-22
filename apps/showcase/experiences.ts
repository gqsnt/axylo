import { area, bar, line } from "axylo";
import { interactive, sync } from "axylo/features/external-css";
import { zoom } from "axylo/features/zoom";
import { stream } from "axylo/features/stream";

function get(id: string) {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing #${id}`);
  return el;
}
function make<K extends keyof HTMLElementTagNameMap>(tag: K, className = "", text?: string) {
  const el = document.createElement(tag);
  el.className = className;
  if (text) el.textContent = text;
  return el;
}
function countControl(id: string, callback: (n: number) => void) {
  const buttons = get(id).querySelectorAll<HTMLButtonElement>("button[data-count]");
  buttons.forEach(button => button.addEventListener("click", () => {
    const n = Number(button.dataset.count);
    buttons.forEach(b => b.setAttribute("aria-pressed", String(b === button)));
    callback(n);
  }));
}

export function mountPulse() {
  const grid = get("pulse-grid"), status = get("pulse-status");
  const x = Array.from({ length: 24 }, (_, i) => i);
  const categories = ["00–04", "04–08", "08–12", "12–16", "16–20", "20–24"];
  let period = 1;
  let count = 4;
  interface Mounted { update: () => void; destroy: () => void }
  const charts: Mounted[] = [];
  function values(i: number) {
    return x.map(t => Math.round(60 + i * 1.7 + 4 * period + 12 * Math.sin(t / 3 + i * .5 + period) + 5 * Math.sin(t * 1.8 + i)));
  }
  function label(i: number) {
    return `${["API", "Worker", "Edge", "Database", "Cache", "Queue", "Web", "Auth"][i % 8]} ${String(i + 1).padStart(2, "0")}`;
  }
  function makeCard(i: number): Mounted {
    const card = make("article", "pulse-card");
    const title = make("h4", "", label(i)), metric = make("p", "metric");
    const host = make("div", "chart");
    card.append(title, metric, host); grid.append(card);
    function options() {
      const row = values(i);
      metric.textContent = `${row.at(-1)} ${i % 3 === 1 ? "jobs" : "req/s"}`;
      return { label: `${label(i)} · period ${period}`, data: { x, series: [{ name: "Rate", values: row }] } };
    }
    if (i % 3 === 1) {
      const barOptions = () => {
        const opts = options();
        const row = opts.data.series[0]!.values;
        return { label: opts.label, categories, series: [{ name: "Jobs", values: categories.map((_, j) => row[j * 4]!) }] };
      };
      const chart = bar(host, barOptions());
      return { update: () => chart.update(barOptions()), destroy: () => { chart.destroy(); card.remove(); } };
    }
    if (i % 3 === 2) {
      const chart = area(host, options());
      return { update: () => chart.update(options()), destroy: () => { chart.destroy(); card.remove(); } };
    }
    const chart = line(host, options());
    return { update: () => chart.update(options()), destroy: () => { chart.destroy(); card.remove(); } };
  }
  function draw() {
    while (charts.length > count) charts.pop()?.destroy();
    while (charts.length < count) charts.push(makeCard(charts.length));
    status.textContent = `${count} charts mounted · ${count * 24} generated hourly observations · reporting period ${period}`;
  }
  countControl("pulse-count", n => { count = n; draw(); });
  get("pulse-refresh").addEventListener("click", () => { period++; charts.forEach(c => c.update()); draw(); });
  draw();
  return () => { charts.splice(0).forEach(c => c.destroy()); };
}

export function mountObservatory() {
  const start = Date.UTC(2026, 11, 12, 9);
  const xs = Array.from({ length: 60 }, (_, i) => start + i * 1000);
  const req = (i: number) => Math.round(240 + 40 * Math.sin(i / 6) + 15 * Math.sin(i * 1.9));
  const latency = (i: number) => Math.round(120 + 20 * Math.sin(i / 6) + 8 * Math.cos(i * 1.2));
  function options(name: string, ys: number[], unit: string) {
    return {
      label: name, data: { x: xs, series: [{ name, values: ys }] },
      xFormat: (v: number) => new Date(v).toISOString().slice(11, 19),
      yFormat: (v: number) => `${v} ${unit}`,
    };
  }
  const requests = xs.map((_, i) => req(i)), latencies = xs.map((_, i) => latency(i));
  const features = () => [...interactive(), zoom(), stream({ keep: 60 })] as const;
  const a = line(get("live-requests"), options("Requests", requests, "/s"), { features: features() });
  const b = line(get("live-latency"), options("Latency", latencies, "ms"), { features: features() });
  a.stream.appendBatch(xs, [requests]);
  b.stream.appendBatch(xs, [latencies]);
  const group = sync([a, b]);
  let i = xs.length, paused = false;
  const button = get("live-toggle"), badge = get("live-badge");
  button.addEventListener("click", () => {
    paused = !paused;
    button.textContent = paused ? "Resume" : "Pause";
    badge.textContent = paused ? "PAUSED" : "LIVE SIMULATION";
    if (!paused) { a.zoom.reset(); b.zoom.reset(); }
    get("live-status").textContent = paused ? "Paused · explore a linked range" : "Sliding 60-sample window · one observation per second";
  });
  const timer = setInterval(() => {
    if (paused || document.hidden) return;
    a.stream.append(start + i * 1000, req(i));
    b.stream.append(start + i * 1000, latency(i));
    i++;
  }, 1000);
  let dense: { destroy(): void } | undefined;
  function drawDense(n: number) {
    dense?.destroy();
    const x = Float64Array.from({ length: n }, (_, i) => i);
    const y = Float64Array.from(x, i => 40 + 10 * Math.sin(i / (n / 20)) + (i * 7919 % 13) / 2);
    y[Math.floor(n * .61234)] = 97;
    dense = line(get("dense-chart"), {
      label: "Synthetic historical CPU load",
      data: { x, series: [{ name: "Load", values: y }] },
      yFormat: v => `${v}%`,
    }, { features: [...interactive(), zoom()] });
    const total = get("dense-total");
    total.textContent = new Intl.NumberFormat("en-US").format(n) + " ";
    total.append(make("span", "", "samples"));
    get("dense-status").textContent = `SVG line · ${new Intl.NumberFormat("en-US").format(n)} samples · use zoom to inspect`;
  }
  countControl("dense-count", drawDense);
  drawDense(1000);
  return () => { clearInterval(timer); group.destroy(); a.destroy(); b.destroy(); dense?.destroy(); };
}
