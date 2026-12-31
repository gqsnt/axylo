import type { ShellChartBase, ShellEvent } from "axylo/shell";
import type { AxyloFrameworkEvents } from "./index.js";

/** The interaction events every adapter forwards. */
export const SHELL_EVENTS = ["focus", "select", "hover", "view", "diagnostic"] as const satisfies readonly ShellEvent[];

/** Subscribes once and calls whichever listeners `getEvents` returns at that moment. Returns the unsubscribe. */
export function bindFrameworkEvents<Point = unknown>(
  chart: Pick<ShellChartBase<unknown, Point>, "on">,
  getEvents: () => AxyloFrameworkEvents<Point> | undefined,
): () => void {
  const subscriptions = SHELL_EVENTS.map((event) =>
    chart.on(event, (detail: unknown) => (getEvents()?.[event] as ((detail: unknown) => void) | undefined)?.(detail)),
  );

  let subscribed = true;
  return () => {
    if (!subscribed) return;
    subscribed = false;
    for (const unsubscribe of subscriptions) unsubscribe();
  };
}
