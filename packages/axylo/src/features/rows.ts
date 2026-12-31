// axylo/features/rows: row objects to borrowed-ready Float64Array columns, for callers whose data is per row.
/** Which fields of a row become columns. */
export interface RowFields<Row> {
  /** Field of the x position. */
  readonly x: keyof Row & string;
  /** Field or fields of the values. Each becomes a series of that name. */
  readonly y: readonly (keyof Row & string)[] | (keyof Row & string);
}
/** Columns ready for `data` of a line or area chart. */
export interface RowColumns {
  /** The x column. */
  readonly x: Float64Array;
  /** One column of values per series. */
  readonly series: readonly { readonly name: string; readonly values: Float64Array }[];
}

/** Finite numbers and Dates (as epoch ms) pass; anything else, including a missing field, becomes NaN (a gap). */
const num = (v: unknown): number => {
  const n = typeof v === "number" ? v : v instanceof Date ? v.getTime() : NaN;
  // ±Infinity cannot be drawn either; normalising it here keeps "non-finite means gap" one rule.
  return Number.isFinite(n) ? n : NaN;
};

/** Turns an array of row objects into the columns charts read. */
export function fromRows<Row extends object>(
  rows: readonly Row[],
  fields: RowFields<Row>,
): RowColumns {
  const ys = typeof fields.y === "string" ? [fields.y] : fields.y;
  const n = rows.length,
    x = new Float64Array(n);
  const series = ys.map((name) => ({ name, values: new Float64Array(n) }));
  for (let i = 0; i < n; i++) {
    const r = rows[i] as Record<string, unknown>;
    x[i] = num(r[fields.x]);
    for (const s of series) s.values[i] = num(r[s.name]);
  }
  return { x, series };
}
