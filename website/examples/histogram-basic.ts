import { histogram } from "axylo";

histogram(document.getElementById("chart")!, {
  label: "Request latency",
  values: [18, 24, 31, 38, 41, 44, 49, 50, 52, 57, 58, 63, 66, 71, 74, 81, 88, 97, 112, 134, 168],
  bins: 8,
  xAxis: { label: "Response time (ms)" },
});
