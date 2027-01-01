import type { ZoomCapability } from "./zoom.js";
import type { Domain } from "../charts/cartesian-core.js";

// Internal, for axylo/sync: listeners for domain changes this capability actually applied (wheel, pan,
// pinch, keyboard, setDomain, reset). Lazily allocated so a bare import stays 0 B.
export let domainListeners: WeakMap<object, Set<(domain: Domain | null) => void>> | undefined;

/** Internal: subscribe to applied domain changes of one zoom capability; returns the unsubscribe. */
export function onZoomDomain(
  cap: ZoomCapability,
  listener: (domain: Domain | null) => void,
): () => void {
  const map = (domainListeners ??= new WeakMap());
  let set = map.get(cap);
  if (!set) map.set(cap, (set = new Set()));
  set.add(listener);
  return () => {
    set.delete(listener);
  };
}
