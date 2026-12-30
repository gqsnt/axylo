import { line } from "axylo";

const day = 86_400_000;
const x = Array.from({ length: 120 }, (_, i) => Date.UTC(2026, 0, 1) + i * day);
const sessions = (base: number, growth: number) =>
  x.map((_, i) => Math.round(base + growth * i + 0.1 * base * Math.sin((2 * Math.PI * i) / 7)));

line(document.getElementById("chart")!, {
  label: "Daily sessions by channel",
  time: { timeZone: "UTC" },
  data: {
    x,
    series: [
      { name: "Direct", values: sessions(31_000, 120) },
      { name: "Organic search", values: sessions(18_000, 60) },
    ],
  },
});
