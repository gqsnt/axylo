import { bar } from "axylo";

bar(document.getElementById("chart")!, {
  label: "Share of support requests by channel",
  orientation: "horizontal",
  mode: "normalized",
  data: {
    categories: ["Billing", "Delivery", "Returns"],
    series: [
      { name: "Chat", values: [60, 180, 90] },
      { name: "Email", values: [40, 90, 90] },
      { name: "Phone", values: [20, 30, 20] },
    ],
  },
});
