import { line } from "axylo";
import { options } from "./data";
export function mount(host: HTMLElement) {
  const chart = line(host, options);
  return () => chart.destroy();
}
