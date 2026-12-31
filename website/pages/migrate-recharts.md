# From Recharts

Recharts describes a chart as a tree of React components over an array of rows. With [`@axylo/react`](react.md) a chart is one component, and its options are plain data that also work outside React.

```sh
npm install axylo @axylo/react
```

| Recharts | Axylo |
|---|---|
| `<ResponsiveContainer>` | Not needed: charts follow the size of their element |
| `<LineChart data={rows}>` with a `<Line dataKey>` each | `<AxyloLine options={options}>` with a column per series |
| `<XAxis dataKey="t" type="number" scale="time">` | `data.x`, with `timeAxis()` from `axylo/features/time` as `xAxis` |
| `tickFormatter`, `labelFormatter` | `xFormat` and `yFormat` on a line, `xAxis.format` and `yAxis.format` elsewhere |
| `<Tooltip>`, `<Legend>` | `interactive()` and `legend()` in `features` |
| `<Tooltip content={…}>` | `renderTooltip` |
| `onClick`, `activeDot={{ onClick }}` | `onSelect`, also for Enter, Space and a tap |
| `<ReferenceLine y={90}>` | `annotations({ items: [{ kind: "line", axis: "y", value: 90 }] })` |
| `<PieChart>`, `<ScatterChart>`, `<RadarChart>` | `AxyloPie`, `AxyloScatter`, `AxyloRadar`. [Any other chart](frameworks.md#named-charts-and-drivers) is `AxyloChart` with a driver |
| A new `data` array | A new `options` object |

[Your data](data.md) shows how to turn rows into columns.

## A line over time

In Recharts:

```jsx
<ResponsiveContainer width="100%" height={280}>
  <LineChart data={rows}>
    <XAxis dataKey="t" type="number" scale="time" domain={["dataMin", "dataMax"]} tickFormatter={day} />
    <YAxis />
    <Tooltip labelFormatter={day} />
    <Legend />
    <Line dataKey="direct" name="Direct" />
    <Line dataKey="search" name="Organic search" />
  </LineChart>
</ResponsiveContainer>
```

In Axylo:

```tsx
import { useMemo } from "react";
import { AxyloLine } from "@axylo/react";
import type { LineOptions } from "axylo/charts/line";
import { legend } from "axylo/features/chrome";
import { interactive } from "axylo/features/interactive";
import { timeAxis } from "axylo/features/time";
import "axylo/style.css";

type Row = { t: number; direct: number; search: number };

const features = [...interactive(), legend()];
const xAxis = timeAxis({ timeZone: "UTC" });

export function Sessions({ rows }: { rows: Row[] }) {
  const options = useMemo<LineOptions>(() => ({
    label: "Daily sessions by channel",
    data: {
      x: rows.map((row) => row.t),
      series: [
        { name: "Direct", values: rows.map((row) => row.direct) },
        { name: "Organic search", values: rows.map((row) => row.search) },
      ],
    },
    xAxis,
  }), [rows]);

  return <AxyloLine options={options} features={features} style={{ height: 280 }} />;
}
```

`useMemo` gives the chart new options only when the rows change. `features` stays outside the component, because a new list [mounts the chart again](frameworks.md#features).

## Click to drill down

`onSelect` receives a typed reading, so there is no payload to pick apart. It follows a click, a tap, Enter and Space, which makes the drill-down work from the keyboard too.

```tsx
import { useState } from "react";
import { AxyloBar } from "@axylo/react";
import type { BarOptions } from "axylo/charts/bar";
import { interactive } from "axylo/features/interactive";

const teams = ["Billing", "Platform", "Mobile"];
const features = interactive();
const options: BarOptions = {
  label: "Open tickets by team",
  categories: teams,
  series: [{ name: "Tickets", values: [42, 28, 35] }],
};

export function Tickets() {
  const [team, setTeam] = useState<string>();

  return (
    <>
      <AxyloBar
        options={options}
        features={features}
        onSelect={(reading) => {
          if (reading) setTeam(teams[reading.point.pointIndex]);
        }}
        style={{ height: 280 }}
      />
      {team && <p>Tickets of {team}</p>}
    </>
  );
}
```

## Your own tooltip

`renderTooltip` takes the place of `<Tooltip content>`. It is part of your tree, so context and state work in it. Axylo places it, and keeps it on the screen.

```tsx
import { AxyloLine } from "@axylo/react";
import type { LineOptions } from "axylo/charts/line";
import { interactive } from "axylo/features/interactive";

const features = interactive();

export function Latency({ options }: { options: LineOptions }) {
  return (
    <AxyloLine
      options={options}
      features={features}
      renderTooltip={(hover) => (
        <>
          <strong>{hover.header}</strong>
          {hover.rows.map((row) => (
            <div key={row.name}>{row.name}: {row.value}</div>
          ))}
        </>
      )}
      style={{ height: 280 }}
    />
  );
}
```

## Bars with a target

In Recharts:

```jsx
<BarChart data={rows}>
  <XAxis dataKey="team" />
  <YAxis domain={[0, 100]} unit="%" />
  <Tooltip />
  <Bar dataKey="satisfied" name="Satisfied" />
  <ReferenceLine y={90} label="Target" />
</BarChart>
```

In Axylo:

```tsx
import { AxyloBar } from "@axylo/react";
import type { BarOptions } from "axylo/charts/bar";
import { annotations } from "axylo/features/chrome";
import { interactive } from "axylo/features/interactive";

const features = [
  ...interactive(),
  annotations({ items: [{ kind: "line", axis: "y", value: 90, label: "Target" }] }),
];
const options: BarOptions = {
  label: "Customer satisfaction by team",
  categories: ["Billing", "Platform", "Mobile", "Data", "Security"],
  series: [{ name: "Satisfied", values: [94, 97, 82, 91, 85] }],
  yDomain: [0, 100],
  yAxis: { format: (value) => value + "%" },
};

export const Satisfaction = () => <AxyloBar options={options} features={features} style={{ height: 280 }} />;
```

## A live series

In Recharts, every sample goes through state, and React renders the whole chart again:

```jsx
setRows((rows) => [...rows.slice(1), { x, y }]);
```

In Axylo, `stream()` appends to a window without passing through React. `defineFeatures` keeps the exact type of the list, so the chart in `onReady` is known to have `chart.stream`.

```tsx
import { useCallback, useEffect, useState } from "react";
import { AxyloLine } from "@axylo/react";
import { defineFeatures } from "axylo";
import type { LineOptions } from "axylo/charts/line";
import { interactive } from "axylo/features/interactive";
import { stream, type StreamCapability } from "axylo/features/stream";

const features = defineFeatures([...interactive(), stream({ keep: 200 })]);
const options: LineOptions = {
  label: "Sensor reading",
  data: { x: [0], series: [{ name: "Reading", values: [100] }] },
};

export function Sensor({ subscribe }: { subscribe: (push: (x: number, y: number) => void) => () => void }) {
  const [live, setLive] = useState<StreamCapability>();
  const ready = useCallback((chart: { stream: StreamCapability }) => setLive(chart.stream), []);

  useEffect(() => live && subscribe((x, y) => live.append(x, y)), [live, subscribe]);

  return <AxyloLine options={options} features={features} onReady={ready} style={{ height: 280 }} />;
}
```

The charts of these sections are drawn live, without a framework, on the page about [Chart.js](migrate-chartjs.md).
