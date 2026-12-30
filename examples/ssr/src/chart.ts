import type { LineOptions } from "axylo/charts/line";

// The server and the client draw from the same options and the same size, so the client can adopt the markup.
export const size = { width: 720, height: 320 };

export const options: LineOptions = {
  label: "Quarterly revenue",
  data: {
    x: [1, 2, 3, 4, 5, 6, 7, 8],
    series: [
      { name: "Subscriptions", values: [120, 145, 162, 198, 214, 236, 251, 290] },
      { name: "Services", values: [64, 61, 70, 68, 74, 79, 77, 85] },
    ],
  },
  xFormat: (quarter) => `Q${((quarter - 1) % 4) + 1} ${2025 + Math.floor((quarter - 1) / 4)}`,
  yFormat: (value) => `$${value}k`,
};
