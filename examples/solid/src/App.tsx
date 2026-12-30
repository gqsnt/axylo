import { createMemo, createSignal, For } from "solid-js";
import { AxyloLine } from "@axylo/solid";
import { activeUsers, ranges, type Range } from "./data";
import { features } from "./features";

export function App() {
  const [range, setRange] = createSignal<Range>(26);
  const options = createMemo(() => activeUsers(range()));

  return (
    <main>
      <header>
        <h1>Weekly active users</h1>
        <div class="ranges" role="group" aria-label="Range">
          <For each={ranges}>
            {(value) => (
              <button type="button" aria-pressed={value === range() ? "true" : "false"} onClick={() => setRange(value)}>
                {value} weeks
              </button>
            )}
          </For>
        </div>
      </header>
      <div class="chart">
        <AxyloLine options={options()} features={features} />
      </div>
    </main>
  );
}
