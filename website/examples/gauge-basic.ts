import { gauge } from "axylo";

gauge(document.getElementById("chart")!, {
  label: "Service availability this month",
  value: 99.62,
  min: 98,
  max: 100,
  target: 99.5,
  unit: "%",
  zones: [
    { from: 98, to: 99, label: "Breach", color: "#d1495b" },
    { from: 99, to: 99.5, label: "At risk", color: "#c27803" },
    { from: 99.5, to: 100, label: "Healthy", color: "#2a9d58" },
  ],
});
