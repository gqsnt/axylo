import { funnel } from "axylo";

funnel(document.getElementById("chart")!, {
  label: "Checkout funnel, March 2026",
  stages: [
    { name: "Visited", value: 48200 },
    { name: "In cart", value: 12900 },
    { name: "Checkout", value: 6400 },
    { name: "Paid", value: 4100 },
  ],
});
