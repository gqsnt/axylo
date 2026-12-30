import { line, type LineOptions } from "axylo/charts/line";

export function chart(host: HTMLElement, options: LineOptions) {
  return line(host, options);
}
