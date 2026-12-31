import { line } from "axylo";
import "axylo/style.css";

const team = [
  18000, 19200, 21000, 20400, 22100,
  23200, 25100, 26400, 28100, 33200,
];
const solo = [
  9000, 9600, 9800, 10400, 11300,
  12000, 12400, 13200, 14600, 15700,
];
const x = team.map((_, i) => Date.UTC(2026, 11, i + 2));

export const chart = line(document.getElementById("chart")!, {
  label: "Daily revenue by plan",
  time: true,
  unit: "€",
  data: {
    x,
    series: [
      { name: "Team", values: team },
      { name: "Solo", values: solo },
    ],
  },
});
