import { area } from "axylo";

area(document.getElementById("chart")!, {
  label: "Share of weekly orders by platform",
  mode: "normalized",
  xAxis: { label: "Week" },
  data: {
    x: [1, 2, 3, 4, 5, 6],
    series: [
      { name: "Mobile", values: [30, 45, 54, 72, 81, 92] },
      { name: "Desktop", values: [70, 80, 66, 78, 69, 68] },
    ],
  },
});
