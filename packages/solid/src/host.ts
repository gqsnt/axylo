import * as solid from "solid-js";

/** Attributes the chart components pass on to their `<div>`. */
export interface HostAttributes {
  readonly class?: string;
  /** CSS text, or an object with CSS property names (`"max-width"`). */
  readonly style?: string | Readonly<Record<string, string | number | null | undefined>>;
  readonly id?: string;
  readonly dir?: string;
  readonly role?: string;
  readonly [attribute: `aria-${string}`]: string | number | boolean | null | undefined;
  readonly [attribute: `data-${string}`]: string | number | boolean | null | undefined;
}

// What both Solid majors share between a server render and its hydration. Their public types differ.
interface Shared {
  readonly context?: { readonly noHydrate?: boolean };
  readonly hydrating?: boolean;
  readonly done?: boolean;
  readonly registry?: Map<string, HTMLElement>;
  getNextContextId?(): string | undefined;
}

const isSolid2 = () => "createTrackedEffect" in solid;
const shared = () => (solid as { readonly sharedConfig?: Shared }).sharedConfig;

const nextKey = (config: Shared | undefined) =>
  config?.context && !config.context.noHydrate ? config.getNextContextId?.() : undefined;

/** The host attributes among `props`, as text. Call it in a tracked scope to follow them. */
export function readAttributes(props: object): Map<string, string> {
  const found = new Map<string, string>();
  for (const name of Object.keys(props)) {
    if (!/^((aria|data)-.*|class|id|dir|role|style)$/.test(name)) continue;
    const value: unknown = (props as Record<string, unknown>)[name];
    if (value == null || (value === false && !name.startsWith("aria-"))) continue;
    found.set(name, name === "style" && typeof value === "object" ? styleText(value) : String(value));
  }
  // The chart fills its host, so without a size of its own the host fills the element around it.
  const style = found.get("style") ?? "";
  if (!found.has("class") && !/(^|[;\s])(min-|max-)?(height|block-size|aspect-ratio)\s*:/.test(style))
    found.set("style", `height:100%;${style}`);
  return found;
}

const styleText = (style: object) =>
  Object.entries(style).map(([name, value]) => (value == null ? "" : `${name}:${value};`)).join("");

const escape = (value: string) => value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

/** The host in server output: empty, with its attributes, and marked for the browser to claim. */
export function serverHost(props: object): HTMLDivElement {
  const key = nextKey(shared());
  let html = "<div";
  if (key) html += isSolid2() ? ` _hk=${key}` : ` data-hk="${key}"`;
  for (const [name, value] of readAttributes(props)) html += ` ${name}="${escape(value)}"`;
  // The object Solid's own compiled templates return on the server. Solid 2 also looks for the symbol.
  return { t: `${html}></div>`, $: Symbol.for("solid.ssrNode") } as unknown as HTMLDivElement;
}

/** The host in the browser: the one the server sent while Solid hydrates, otherwise a new one. */
export function browserHost(): HTMLDivElement {
  const config = shared();
  if (config && (isSolid2() ? config.hydrating : config.context && !config.done)) {
    const key = isSolid2() ? config.getNextContextId?.() : nextKey(config);
    const node = key && config.registry?.get(key);
    if (node) {
      config.registry!.delete(key);
      return node as HTMLDivElement;
    }
  }
  return document.createElement("div");
}

/** Writes `next` to the host and removes what `previous` had set. */
export function applyAttributes(host: HTMLElement, next: Map<string, string>, previous?: Map<string, string>) {
  for (const name of previous?.keys() ?? []) if (!next.has(name)) host.removeAttribute(name);
  for (const [name, value] of next) {
    if (previous?.get(name) === value) continue;
    // A style attribute is refused under a strict Content Security Policy; the style object is not.
    if (name === "style") host.style.cssText = value;
    else host.setAttribute(name, value);
  }
}
