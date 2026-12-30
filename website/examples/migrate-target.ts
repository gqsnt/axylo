import { bar } from "axylo";
import { annotations } from "axylo/features/chrome";
import { interactive } from "axylo/features/interactive";

bar(
  document.getElementById("chart")!,
  {
    label: "Customer satisfaction by team",
    categories: ["Billing", "Platform", "Mobile", "Data", "Security"],
    series: [{ name: "Satisfied", values: [94, 97, 82, 91, 85] }],
    yDomain: [0, 100],
    yAxis: { format: (value) => value + "%" },
  },
  {
    features: [
      ...interactive(),
      annotations({ items: [{ kind: "line", axis: "y", value: 90, label: "Target" }] }),
    ],
  },
);
