import { line } from "axylo";

const x = Array.from({ length: 14 }, (_, day) => Date.UTC(2026, 11, day + 1));
const team = [18, 19.2, 20.1, 21, 20.4, 23.2, 22.1, 24.9, 25.3, 26.4, 29, 28.1, 30.6, 33.2];
const solo = [9, 9.6, 10.1, 9.8, 11.3, 12, 12.1, 11.9, 13.2, 13.6, 13.8, 14.6, 14.8, 15.7];

export const source = `import { line } from "axylo";

const x = Array.from({ length: 14 }, (_, day) => Date.UTC(2026, 11, day + 1));
const team = [18, 19.2, 20.1, 21, 20.4, 23.2, 22.1,
  24.9, 25.3, 26.4, 29, 28.1, 30.6, 33.2];
const solo = [9, 9.6, 10.1, 9.8, 11.3, 12, 12.1,
  11.9, 13.2, 13.6, 13.8, 14.6, 14.8, 15.7];

line(document.getElementById("chart")!, {
  label: "Daily revenue by plan, thousands of euros",
  data: {
    x,
    series: [
      { name: "Team", values: team },
      { name: "Solo", values: solo },
    ],
  },
  time: { timeZone: "UTC" },
  yFormat: value => \`€\${value}k\`,
});`;

export function mountHero(host: HTMLElement) {
  return line(host, {
    label: "Daily revenue by plan, thousands of euros",
    data: { x, series: [{ name: "Team", values: team }, { name: "Solo", values: solo }] },
    time: { timeZone: "UTC" },
    yFormat: value => `€${value}k`,
  });
}
