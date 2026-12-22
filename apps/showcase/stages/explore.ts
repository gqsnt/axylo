import { line } from "axylo";
import { interactive } from "axylo/features/external-css";
import { zoom } from "axylo/features/zoom";
import { options } from "./data";
export function mount(host: HTMLElement) {
  const chart = line(host, options, { features: [...interactive(), zoom()] });
  return () => chart.destroy();
}
