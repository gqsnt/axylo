import { slope } from "axylo";
import { interactive } from "axylo/features/interactive";

slope(
  document.getElementById("chart")!,
  {
    label: "Net promoter score by region, 2025 to 2026",
    columns: ["2025", "2026"],
    series: [
      { name: "Europe", values: [31, 42] },
      { name: "Americas", values: [38, 35] },
      { name: "Asia", values: [25, 33] },
    ],
  },
  // The names at the end of the lines do the work of a legend.
  { features: interactive() },
);
