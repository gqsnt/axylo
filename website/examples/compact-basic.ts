import { compact } from "axylo";

const signups = [31, 35, 33, 40, 38, 46, 44, 51, 49, 58, 55, 63, 61, 72];

compact(document.getElementById("chart")!, {
  label: "Sign-ups over 14 days, up from 31 to 72",
  kind: "area",
  height: 64,
  values: signups,
});
