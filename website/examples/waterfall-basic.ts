import { waterfall } from "axylo";

const gain = "#2a9d58";
const loss = "#d1495b";
const total = "#7a8794";

waterfall(document.getElementById("chart")!, {
  label: "Operating profit bridge, 2026",
  orientation: "horizontal",
  yAxis: { label: "k USD" },
  steps: [
    { label: "Revenue", value: 840, color: gain },
    { label: "Cost of sales", value: -310, color: loss },
    { label: "Gross profit", kind: "subtotal", color: total },
    { label: "Marketing", value: -120, color: loss },
    { label: "Payroll", value: -260, color: loss },
    { label: "Grant", value: 40, color: gain },
    { label: "Profit", kind: "total", color: total },
  ],
});
