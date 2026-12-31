import { donut } from "axylo";

const rows = [
  { browser: "Chrome", sessions: 46200 },
  { browser: "Safari", sessions: 27500 },
  { browser: "Edge", sessions: 14100 },
  { browser: "Firefox", sessions: 8900 },
  { browser: "Samsung Internet", sessions: 2100 },
  { browser: "Other", sessions: 1200 },
];
const total = rows.reduce((sum, row) => sum + row.sessions, 0);

donut(document.getElementById("chart")!, {
  label: "Sessions by browser",
  centerLabel: { value: total.toLocaleString("en"), subtitle: "sessions" },
  data: rows.map((row) => ({ label: row.browser, value: row.sessions })),
});
