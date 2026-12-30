import { legend } from "axylo/features/chrome";
import { interactive } from "axylo/features/interactive";

/** Tooltip, guide and legend. Created once: a new array would mount the chart again. */
export const features = [...interactive(), legend()];
