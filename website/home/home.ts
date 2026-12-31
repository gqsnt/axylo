import type { LineOptions } from "axylo/charts/line";
import { chart } from "./hero";

const get = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

/** Runs `draw` once, when `host` comes near the viewport. */
function whenNear(host: HTMLElement, draw: () => Promise<void>) {
  const observer = new IntersectionObserver((entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    observer.disconnect();
    void draw();
  }, { rootMargin: "300px" });
  observer.observe(host);
}

/** Makes `buttons` a set of toggles of which one is pressed. */
function choose(group: HTMLElement, pick: (value: string) => void) {
  const buttons = [...group.querySelectorAll("button")];
  for (const button of buttons) {
    button.disabled = false;
    button.addEventListener("click", () => {
      for (const other of buttons) other.setAttribute("aria-pressed", String(other === button));
      pick(button.value);
    });
  }
}

const tableButton = get("table");
const tableOpen = () => !!get("chart").querySelector(".axylo-table");
const syncTable = () => {
  const open = tableOpen();
  tableButton.textContent = open ? "Hide data" : "View data";
  tableButton.setAttribute("aria-expanded", String(open));
};
tableButton.addEventListener("click", () => tableOpen() ? chart.closeTable() : chart.openTable());
chart.ready.then(() => {
  syncTable();
  new MutationObserver(syncTable).observe(get("chart").querySelector(".axylo-stage")!, { childList: true });
});

for (const button of document.querySelectorAll<HTMLButtonElement>("button.copy")) {
  button.addEventListener("click", async () => {
    await navigator.clipboard.writeText(button.parentElement!.querySelector("code")!.textContent!);
    button.textContent = "Copied";
    setTimeout(() => { button.textContent = "Copy"; }, 1500);
  });
}

const x = Array.from({ length: 60 }, (_, i) => i);
const rate = (i: number) => Math.round(120 + 19 * Math.sin(i / 6) + 6 * Math.sin(i * 1.4));
const options: LineOptions = {
  label: "Requests per second",
  data: { x, series: [{ name: "Requests", values: x.map(rate) }] },
  yFormat: (value) => `${value}/s`,
};

whenNear(get("steps"), async () => {
  const [draw, read, explore, follow] = await Promise.all([
    import("./steps/draw"), import("./steps/read"), import("./steps/explore"), import("./steps/follow"),
  ]);
  const host = get("step-chart");
  let current: { destroy(): void } | undefined;
  let timer: ReturnType<typeof setInterval> | undefined;
  const show = (step: string) => {
    clearInterval(timer);
    current?.destroy();
    for (const panel of document.querySelectorAll<HTMLElement>("[data-step]")) panel.hidden = panel.dataset.step !== step;
    if (step !== "follow") {
      current = { draw, read, explore }[step as "draw" | "read" | "explore"].chart(host, options);
      return;
    }
    const live = follow.chart(host, options);
    live.stream.appendBatch(x, options.data.series.map((series) => series.values));
    let next = x.length;
    timer = setInterval(() => { if (!document.hidden) live.stream.append(next, rate(next++)); }, 1000);
    current = live;
  };
  choose(get("steps"), show);
  show("draw");
});

whenNear(get("live"), async () => {
  const { dense, follow } = await import("./live");
  follow(get("requests"), get("latency"), get("pause"));
  let chart = dense(get("dense"), 1000);
  choose(get("samples"), (count) => {
    chart.destroy();
    chart = dense(get("dense"), Number(count));
  });
});
