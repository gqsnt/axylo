// Structural types shared by the hierarchy helpers.

/** What a diagnostic did to the chart. */
export type DiagnosticEffect = 'none' | 'omitted' | 'changed' | 'series-disabled' | 'chart-error';

/** A helper-level diagnostic before the driver maps it onto the shell's code-first sink. */
export interface DiagnosticInput {
  readonly code: `AX${number}`;
  readonly level: 'error' | 'warning' | 'hint';
  readonly message: string;
  readonly field?: string;
  readonly rows?: readonly number[];
  readonly count?: number;
  readonly effect: DiagnosticEffect;
  readonly origin: 'call' | 'presentation';
}

export interface DiagnosticSink {
  add(d: DiagnosticInput): void;
}

// Fields the chart does not read stay allowed in object literals. The plain half of the union is what a value
// typed by an interface matches: an interface has no implicit index signature.
type WithExtraFields<T> = T | (T & { readonly [field: string]: unknown });

/** A nested node: `children` makes it a branch, worth the sum of its leaves. Other fields are ignored. */
export interface HierarchyNode {
  /** Keeps the node's identity across updates. Defaults to its path of labels. */
  readonly id?: string | number | null;
  /** Defaults to `id`. */
  readonly label?: string | null;
  /** Zero or more, on a leaf. Null reads "No data". The value of a branch is ignored. */
  readonly value?: number | null;
  readonly children?: readonly WithExtraFields<HierarchyNode>[] | null;
}

/** A flat row: `parent` names the id of the row it belongs to. Other fields are ignored. */
export interface HierarchyRow {
  /** Unique in the data. */
  readonly id: string | number;
  /** Null, empty or absent on a top-level row. At least one row needs this field for the list to be read as flat. */
  readonly parent?: string | number | null;
  /** Defaults to `id`. */
  readonly label?: string | null;
  /** Zero or more, on a row without children. Null reads "No data". */
  readonly value?: number | null;
}

/** The data of a treemap, sunburst or tree: one root, a list of top-level nodes, or flat rows. */
export type HierarchyData =
  | WithExtraFields<HierarchyNode>
  | readonly WithExtraFields<HierarchyNode>[]
  | readonly WithExtraFields<HierarchyRow>[];
