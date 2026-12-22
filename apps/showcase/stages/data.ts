export const x = Array.from({ length: 60 }, (_, i) => i);
export const values = x.map(rate);
export function rate(i: number) {
  return Math.round(120 + i * .12 + 19 * Math.sin(i / 6) + 6 * Math.sin(i * 1.4));
}
export const options = {
  label: "Requests per second",
  data: { x, series: [{ name: "Requests", values }] },
  yFormat: (v: number) => `${v}/s`,
};
