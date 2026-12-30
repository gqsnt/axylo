import { line, stream } from "axylo";
import { interactive } from "axylo/features/interactive";

const read = (t: number) => 100 + 10 * Math.sin(t / 20) + 3 * Math.sin(t * 1.7);
const x = Array.from({ length: 200 }, (_, i) => i);
const values = x.map(read);

const chart = line(
  document.getElementById("chart")!,
  { label: "Sensor reading", data: { x, series: [{ name: "Reading", values }] } },
  { features: [...interactive(), stream({ keep: 200 })] },
);
// The window starts empty, so give it the points already drawn.
chart.stream.appendBatch(x, [values]);

let next = x.length;
const timer = setInterval(() => chart.stream.append(next, read(next++)), 250);
addEventListener("pagehide", () => {
  clearInterval(timer);
  chart.destroy();
}, { once: true });
