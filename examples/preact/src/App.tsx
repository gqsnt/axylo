import { useMemo, useState } from "preact/hooks";
import { AxyloLine } from "@axylo/preact";
import { activeUsers, ranges, type Range } from "./data";
import { features } from "./features";

export function App() {
  const [range, setRange] = useState<Range>(26);
  const options = useMemo(() => activeUsers(range), [range]);

  return (
    <main>
      <header>
        <h1>Weekly active users</h1>
        <div class="ranges" role="group" aria-label="Range">
          {ranges.map((value) => (
            <button key={value} type="button" aria-pressed={value === range} onClick={() => setRange(value)}>
              {value} weeks
            </button>
          ))}
        </div>
      </header>
      <AxyloLine class="chart" options={options} features={features} />
    </main>
  );
}
