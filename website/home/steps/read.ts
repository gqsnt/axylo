import { line, type LineOptions } from "axylo/charts/line";
import { interactive } from "axylo/features/interactive";

export function chart(host: HTMLElement, options: LineOptions) {
  return line(host, options, { features: [...interactive()] });
}
