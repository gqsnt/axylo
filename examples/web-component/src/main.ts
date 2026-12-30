import { registerAxyloChart, type AxyloChartElement } from "@axylo/web-components";
import { lineDriver } from "axylo/charts/line";
import "axylo/style.css";
import "./style.css";
import { activeUsers, ranges } from "./data";
import { features } from "./features";

registerAxyloChart();

const chart = document.querySelector("axylo-chart") as AxyloChartElement;
chart.driver = lineDriver;
chart.features = features;
chart.options = activeUsers(26);

const buttons = ranges.map((range) => {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = `${range} weeks`;
  button.ariaPressed = String(range === 26);
  button.addEventListener("click", () => {
    chart.options = activeUsers(range);
    for (const other of buttons) other.ariaPressed = String(other === button);
  });
  return button;
});
document.querySelector(".ranges")!.append(...buttons);
