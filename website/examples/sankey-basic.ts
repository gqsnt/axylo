import { sankey } from "axylo";

sankey(document.getElementById("chart")!, {
  label: "Visitor flow from source to outcome",
  links: [
    { source: "Search", target: "Shop", value: 5200 },
    { source: "Social", target: "Shop", value: 1800 },
    { source: "Email", target: "Cart", value: 900 },
    { source: "Shop", target: "Cart", value: 3100 },
    { source: "Shop", target: "Left", value: 3900 },
    { source: "Cart", target: "Paid", value: 1600 },
    { source: "Cart", target: "Left", value: 2400 },
  ],
});
