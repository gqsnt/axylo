import { bar } from "axylo";
import { annotations, interactive } from "axylo/features/external-css";

const rows = [
  { team: "Billing", satisfied: 94 },
  { team: "Customer Success & Onboarding", satisfied: 88 },
  { team: "Platform", satisfied: 97 },
  { team: "Mobile", satisfied: 82 },
  { team: "Data", satisfied: 91 },
  { team: "Security", satisfied: 85 },
  { team: "Sales Eng.", satisfied: 90 },
];

const percent = (value: number) => value + "%";
const target = 90;
const host = document.getElementById("chart")!;
host.classList.add("bar-target");

const controls = document.createElement("div");
controls.className = "bar-target-controls";
const key = document.createElement("span");
key.className = "bar-target-key";
key.textContent = `Target ${percent(target)}`;
const tableButton = document.createElement("button");
tableButton.type = "button";
tableButton.textContent = "View data table";
controls.append(key, tableButton);
host.before(controls);

const chart = bar(
  host,
  {
    label: "Customer satisfaction by team",
    categories: rows.map((row) => row.team),
    series: [{ name: "Satisfied (%)", values: rows.map((row) => row.satisfied) }],
    orientation: "horizontal",
    yDomain: [0, 100],
    yAxis: { format: percent },
  },
  {
    features: [
      ...interactive({
        tooltip: {
          text: (index) => {
            const row = rows[index];
            return row ? `${row.team}: ${percent(row.satisfied)}` : null;
          },
        },
      }),
      annotations({ items: [{ kind: "line", axis: "x", value: target }] }),
    ],
  },
);

tableButton.addEventListener("click", () => chart.openTable());
