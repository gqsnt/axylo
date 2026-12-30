import { hydrate } from "@axylo/ssr/client";
import { lineDriver } from "axylo/charts/line";
import { legend } from "axylo/features/chrome";
import { interactive } from "axylo/features/interactive";
import "axylo/style.css";
import "./style.css";
import { options, size } from "./chart.ts";

hydrate(document.getElementById("revenue")!, lineDriver, {
  options,
  size,
  features: [...interactive(), legend()],
});
