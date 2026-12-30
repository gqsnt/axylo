import { bar, donut, line } from "axylo";
import "axylo/style.css";
import "./style.css";
import { activeUsers, ranges } from "./data";

const element = (selector: string) => document.querySelector<HTMLElement>(selector)!;

const users = line(element("#users"), activeUsers(26));

bar(element("#revenue"), {
  label: "Revenue by quarter",
  categories: ["Q1", "Q2", "Q3", "Q4"],
  series: [
    { name: "New", values: [120, 135, 110, 150] },
    { name: "Expansion", values: [45, 52, 61, 58] },
  ],
  mode: "stacked",
  yAxis: { label: "k USD" },
});

donut(element("#browsers"), {
  label: "Sessions by browser",
  data: [
    { label: "Chrome", value: 46.2 },
    { label: "Safari", value: 27.5 },
    { label: "Edge", value: 14.1 },
    { label: "Firefox", value: 12.2 },
  ],
});

const buttons = ranges.map((range) => {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = `${range} weeks`;
  button.ariaPressed = String(range === 26);
  button.addEventListener("click", () => {
    users.update(activeUsers(range));
    for (const other of buttons) other.ariaPressed = String(other === button);
  });
  return button;
});
element(".ranges").append(...buttons);
