import { line } from "axylo/charts/line";
import { interactive, sync } from "axylo/features/external-css";
import { stream } from "axylo/features/stream";
import { zoom } from "axylo/features/zoom";

const start = Date.UTC(2026, 11, 12, 9);
const window60 = Array.from({ length: 60 }, (_, i) => i);
const at = (i: number) => start + i * 1000;
/** The wheel scrolls the page unless Ctrl or Command is down. */
const zoomable = () => zoom({ requireModifier: true });
const requests = (i: number) => Math.round(240 + 40 * Math.sin(i / 6) + 15 * Math.sin(i * 1.9));
const latency = (i: number) => Math.round(120 + 20 * Math.sin(i / 6) + 8 * Math.cos(i * 1.2));

/** Two charts that follow a source at one sample per second and share their pointer and their range. */
export function follow(requestsHost: HTMLElement, latencyHost: HTMLElement, toggle: HTMLButtonElement, reset: HTMLButtonElement) {
  const live = (host: HTMLElement, name: string, unit: string, read: (i: number) => number) => {
    const values = window60.map(read);
    const chart = line(host, {
      label: `${name} in the last minute`,
      data: { x: window60.map(at), series: [{ name, values }] },
      xFormat: (value) => new Date(value).toISOString().slice(11, 19),
      yFormat: (value) => `${value} ${unit}`,
    }, { features: [...interactive(), zoomable(), stream({ keep: 60 })] });
    chart.stream.appendBatch(window60.map(at), [values]);
    return chart;
  };
  const a = live(requestsHost, "Requests", "/s", requests);
  const b = live(latencyHost, "Latency", "ms", latency);
  sync([a, b]);

  let next = window60.length;
  let running = !matchMedia("(prefers-reduced-motion: reduce)").matches;
  const showAll = () => { a.zoom.reset(); b.zoom.reset(); };
  const show = () => { toggle.textContent = running ? "Pause" : "Resume"; };
  show();
  toggle.disabled = false;
  toggle.addEventListener("click", () => {
    running = !running;
    if (running) showAll();
    show();
  });
  reset.disabled = false;
  reset.addEventListener("click", showAll);
  setInterval(() => {
    if (!running || document.hidden) return;
    a.stream.append(at(next), requests(next));
    b.stream.append(at(next), latency(next));
    next++;
  }, 1000);
}

/** One series of `count` samples with a single spike, which the drawing must not lose. */
export function dense(host: HTMLElement, count: number) {
  const x = Float64Array.from({ length: count }, (_, i) => i);
  const y = Float64Array.from(x, (i) => 40 + 10 * Math.sin((20 * i) / count) + ((i * 7919) % 13) / 2);
  y[Math.floor(count * 0.61234)] = 97;
  return line(host, {
    label: `Processor load, ${count.toLocaleString("en")} samples`,
    data: { x, series: [{ name: "Load", values: y }] },
    yFormat: (value) => `${Number(value.toFixed(1))}%`,
  }, { features: [...interactive(), zoomable()] });
}
