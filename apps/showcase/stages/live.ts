import { line } from "axylo";
import { interactive } from "axylo/features/external-css";
import { zoom } from "axylo/features/zoom";
import { stream } from "axylo/features/stream";
import { options, x, values, rate } from "./data";
export function mount(host: HTMLElement) {
  const chart = line(host, options, { features: [...interactive(), zoom(), stream({ keep: 60 })] });
  chart.stream.appendBatch(x, [values]);
  let i = x.length;
  const timer = setInterval(() => {
    if (!document.hidden) {
      chart.stream.append(i, rate(i));
      i++;
    }
  }, 1000);
  return () => { clearInterval(timer); chart.destroy(); };
}
