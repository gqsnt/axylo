import { timeAxis } from "axylo/features/time";
import type { LineOptions } from "axylo/charts/line";

const WEEK = 7 * 24 * 60 * 60 * 1000;
const weeks = Array.from({ length: 52 }, (_, i) => Date.UTC(2026, 0, 5) + i * WEEK);
const wave = (base: number, growth: number, phase: number) =>
  weeks.map((_, i) => Math.round(base + growth * i + base * 0.08 * Math.sin(i / 3 + phase)));
const day = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" });
const web = wave(4200, 55, 0);
const mobile = wave(2600, 90, 2);

export const ranges = [8, 26, 52] as const;
export type Range = (typeof ranges)[number];

/** Chart options for the last `range` weeks. A new object each time: that is what updates a chart. */
export function activeUsers(range: Range): LineOptions {
  return {
    label: "Weekly active users",
    data: {
      x: weeks.slice(-range),
      series: [
        { name: "Web", values: web.slice(-range) },
        { name: "Mobile", values: mobile.slice(-range) },
      ],
    },
    xAxis: timeAxis({ timeZone: "UTC" }),
    xFormat: (week) => day.format(week),
  };
}
