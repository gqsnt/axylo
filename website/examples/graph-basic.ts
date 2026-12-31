import { graph } from "axylo";

graph(document.getElementById("chart")!, {
  label: "Service dependencies",
  directed: true,
  // Without x and y, leave `layout` out and the nodes settle by themselves.
  layout: "fixed",
  nodes: [
    { id: "web", label: "Web", group: "edge", x: 1, y: 0 },
    { id: "api", label: "API", group: "core", x: 1, y: 1 },
    { id: "auth", label: "Auth", group: "core", x: 0, y: 2 },
    { id: "db", label: "Database", group: "storage", x: 1, y: 3 },
    { id: "queue", label: "Queue", group: "storage", x: 2, y: 2 },
  ],
  edges: [
    { source: "web", target: "api" },
    { source: "api", target: "auth" },
    { source: "api", target: "db", weight: 3 },
    { source: "api", target: "queue" },
    { source: "auth", target: "db" },
  ],
});
