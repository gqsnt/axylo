import { line } from "axylo/charts/line-base";
import { options } from "./data";
export function mount(host: HTMLElement) {
  const chart = line(host, options);
  return () => chart.destroy();
}
