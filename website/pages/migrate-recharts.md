# From Recharts

Recharts describes a chart as a tree of React components over an array of rows. With [`@axylo/react`](react.md) a chart is one component, and its options are plain data that also work outside React.

| Recharts | Axylo |
|---|---|
| `<ResponsiveContainer>` | Not needed: charts follow the size of their element |
| `<LineChart data={rows}>` with a `<Line dataKey>` each | `<AxyloLine options={options}>` with a column per series |
| `<XAxis dataKey="t" type="number" scale="time">` | `data.x`, with `timeAxis()` from `axylo/features/time` |
| `tickFormatter`, `labelFormatter` | `xFormat` and `yFormat` on a line, `xAxis.format` and `yAxis.format` elsewhere |
| `<Tooltip>`, `<Legend>` | `interactive()` and `legend()` in `features` |
| `<ReferenceLine y={90}>` | `annotations({ items: [{ kind: "line", axis: "y", value: 90 }] })` |
| A new `data` array | A new `options` object |

[Your data](data.md) shows how to turn rows into columns.

## A line over time

```tsx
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

[example: migrate-trend](../examples/migrate-trend.ts)

## Bars with a target

```tsx
<BarChart data={rows}>
  <XAxis dataKey="team" />
  <YAxis domain={[0, 100]} unit="%" />
  <Tooltip />
  <Bar dataKey="satisfied" name="Satisfied" />
  <ReferenceLine y={90} label="Target" />
</BarChart>
```

[example: migrate-target](../examples/migrate-target.ts)

## A live series

```tsx
setRows((rows) => [...rows.slice(1), { x, y }]);
```

`stream()` appends to a window without passing through React.

[example: migrate-stream](../examples/migrate-stream.ts)
