import { line, type LineOptions } from "axylo/charts/line";
import { interactive } from "axylo/features/interactive";
import { stream } from "axylo/features/stream";
import { zoom } from "axylo/features/zoom";

export function chart(host: HTMLElement, options: LineOptions) {
  return line(host, options, {
    features: [...interactive(), zoom(), stream({ keep: 60 })],
  });
}
