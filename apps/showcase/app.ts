import { mountHero, source } from "./hero";

declare const __EVOLUTION_SIZES__: readonly number[];
declare const __REVISION__: string;

function get(id: string) {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing #${id}`);
  return el;
}
const root = document.documentElement;
const theme = get("theme");
function setTheme(dark: boolean) {
  root.dataset.theme = dark ? "dark" : "light";
  theme.setAttribute("aria-pressed", String(dark));
  theme.setAttribute("aria-label", `Switch to ${dark ? "light" : "dark"} theme`);
}
setTheme(window.matchMedia("(prefers-color-scheme: dark)").matches);
theme.addEventListener("click", () => setTheme(root.dataset.theme !== "dark"));

get("revision").textContent = __REVISION__;
get("hero-source").textContent = source;
const hero = mountHero(get("hero-chart"));
get("hero-table").addEventListener("click", () => hero.openTable());
get("copy-code").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(source);
    get("copy-code").textContent = "Copied";
  } catch {
    get("copy-code").textContent = "Select the code to copy";
  }
});

const stages = [
  { title: "A minimal line", label: "Lean", description: "Use the experimental feature-free line: axes, keyboard readings and a data table, without the feature system.", code: 'import { line } from "axylo/charts/line-base";\n\nline(host, options);', load: () => import("./stages/lean") },
  { title: "Interactive by default", label: "Interactive", description: "Use the root entry to get familiar interaction without separately choosing capabilities.", code: 'import { line } from "axylo";\n\nline(host, options);', load: () => import("./stages/interactive") },
  { title: "An exploration tool", label: "Explore", description: "Explicitly compose the hover and zoom features. Select a region or use the keyboard to explore.", code: 'import { line } from "axylo";\nimport { interactive } from "axylo/features/external-css";\nimport { zoom } from "axylo/features/zoom";\n\nline(host, options, {\n  features: [...interactive(), zoom()],\n});', load: () => import("./stages/explore") },
  { title: "A live chart", label: "Live", description: "Add the stream capability to keep a bounded, continuously updated window.", code: 'import { line } from "axylo";\nimport { interactive } from "axylo/features/external-css";\nimport { zoom } from "axylo/features/zoom";\nimport { stream } from "axylo/features/stream";\n\nconst chart = line(host, options, {\n  features: [...interactive(), zoom(), stream({ keep: 60 })],\n});\nchart.stream.appendBatch(x, [values]);\n// As new observations arrive:\nchart.stream.append(timestamp, value);', load: () => import("./stages/live") },
];
const buttons = get("stage-buttons").querySelectorAll<HTMLButtonElement>("button");
const kib = (bytes: number) => `${(bytes / 1024).toFixed(1)} KiB`;
const max = Math.max(...__EVOLUTION_SIZES__);
stages.forEach((stage, i) => {
  const row = document.createElement("div"); row.className = "size-row";
  const label = document.createElement("span"); label.textContent = stage.label;
  const track = document.createElement("div"); track.className = "size-track";
  const fill = document.createElement("div"); fill.className = "size-fill";
  fill.style.width = `${100 * (__EVOLUTION_SIZES__[i] ?? 0) / max}%`;
  track.append(fill); track.setAttribute("aria-hidden", "true");
  const value = document.createElement("strong"); value.textContent = kib(__EVOLUTION_SIZES__[i] ?? 0);
  row.append(label, track, value); get("stage-bars").append(row);
});

let stageToken = 0, stageCleanup: (() => void) | undefined;
async function showStage(i: number) {
  const stage = stages[i];
  if (!stage) return;
  const token = ++stageToken;
  buttons.forEach(button => button.setAttribute("aria-pressed", String(Number(button.dataset.stage) === i)));
  get("stage-title").textContent = stage.title;
  get("stage-description").textContent = stage.description;
  get("stage-size").textContent = kib(__EVOLUTION_SIZES__[i] ?? 0) + " JS";
  get("stage-code").textContent = stage.code;
  stageCleanup?.(); stageCleanup = undefined;
  const mod = await stage.load();
  if (token !== stageToken) return;
  stageCleanup = mod.mount(get("stage-chart"));
}
buttons.forEach(button => button.addEventListener("click", () => { void showStage(Number(button.dataset.stage)); }));

// Defer the expensive examples until a reader approaches them.
const cleanups: (() => void)[] = [];
function whenNear(id: string, callback: () => Promise<void>) {
  const el = get(id);
  const observer = new IntersectionObserver(entries => {
    if (entries.some(entry => entry.isIntersecting)) {
      observer.disconnect();
      // A slow connection must not accept controls before their handlers are bound.
      void callback().then(() => {
        el.querySelectorAll<HTMLButtonElement>("button[disabled]").forEach(button => { button.disabled = false; });
      }).catch(error => {
        console.error(error);
        const note = document.createElement("p");
        note.textContent = "This example could not be loaded.";
        note.setAttribute("role", "alert");
        el.prepend(note);
      });
    }
  }, { rootMargin: "200px" });
  observer.observe(el);
  cleanups.push(() => observer.disconnect());
}
whenNear("pulse", async () => { const { mountPulse } = await import("./experiences"); cleanups.push(mountPulse()); });
whenNear("observatory", async () => { const { mountObservatory } = await import("./experiences"); cleanups.push(mountObservatory()); });
whenNear("evolution", async () => { await showStage(0); });
window.addEventListener("pagehide", event => {
  if (event.persisted) return;
  hero.destroy(); stageCleanup?.(); cleanups.forEach(cleanup => cleanup());
}, { once: true });
