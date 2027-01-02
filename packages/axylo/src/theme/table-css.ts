/** Table controls and pager styles shared by the combined sheet and styles(). */
export const AXYLO_TABLE_CSS = `@layer axylo {
  /* Toggled by shell/table.ts while the data table is open, so a tall table scrolls inside the figure. */
  .axylo-figure.axylo-table-open { overflow: auto; }
  .axylo-stage > [inert] { visibility: hidden; }
  .axylo {
    /* Keep a committed data window readable without wrapping its description inside a 1px box. */
    p.axylo-sr { white-space: nowrap !important; }
    .axylo-cartesian-table-button { position: absolute; right: 0; bottom: 0; z-index: 1; }
    :is(.axylo-table-scroll, .axylo-pager button):focus-visible {
      outline: 2px solid var(--axylo-focus, var(--axylo-default-focus)); outline-offset: -2px;
    }
    .axylo-stage > .axylo-table {
      --_bg: var(--axylo-background, var(--axylo-backdrop, var(--axylo-default-background)));
      --_bd: var(--axylo-grid, var(--axylo-default-grid));
      display: flex; flex-direction: column; gap: 8px; overflow: auto; position: absolute; inset: 0; z-index: 4; box-sizing: border-box; min-height: 180px;
      background: var(--_bg); color: var(--axylo-text, currentColor);
      > .axylo-table-scroll { flex: auto; }
    }
    .axylo-table-scroll { overflow: auto; box-sizing: border-box; min-height: 4.5em; border-radius: 8px; scrollbar-width: thin; border: 1px solid var(--_bd); }
    .axylo-table {
      table { border-collapse: separate; border-spacing: 0; width: max-content; min-width: 100%; font-size: 12.5px; line-height: 1.45; font-variant-numeric: tabular-nums; }
      caption { caption-side: top; padding: 8px 12px; text-align: start; font-size: 12px; font-weight: 600; border-bottom: 1px solid var(--_bd); background: color-mix(in srgb, currentColor 2.5%, var(--_bg)); }
      th, td { padding: 6px 12px; border-bottom: 1px solid var(--_bd); text-align: end; white-space: nowrap; }
      :is(thead th:first-child, tbody th) { text-align: start; }
      tbody th { font-weight: 500; }
      thead th { position: sticky; top: 0; z-index: 1; font-size: 11px; font-weight: 600; color: var(--axylo-muted, var(--axylo-default-muted)); border-bottom-color: var(--axylo-axis, var(--axylo-default-axis)); background: color-mix(in srgb, currentColor 4.5%, var(--_bg)); }
      tbody tr:nth-child(even) > * { background: color-mix(in srgb, currentColor 1.8%, var(--_bg)); }
      tbody tr:hover > * { background: color-mix(in srgb, var(--axylo-focus, var(--axylo-default-focus)) 8%, var(--_bg)); }
      tbody tr:last-child > * { border-bottom: 0; }
    }
    .axylo-pager {
      display: flex; flex-wrap: wrap; align-items: center; gap: 6px; font-size: 12px; font-variant-numeric: tabular-nums; color: var(--axylo-muted, var(--axylo-default-muted));
      > button:last-of-type { margin-inline-start: auto; }
    }
    :is(.axylo-pager button, .axylo-cartesian-table-button) {
      min-height: 28px; font: inherit; font-size: 12px; font-weight: 500; color: var(--axylo-text, currentColor);
      background: var(--_bg, var(--axylo-background, var(--axylo-backdrop, var(--axylo-default-background)))); cursor: pointer;
      border: 1px solid var(--_bd, var(--axylo-axis, var(--axylo-default-axis))); border-radius: 6px; padding: 4px 10px;
      &:hover:not(:disabled) { background: var(--_bd, var(--axylo-grid, var(--axylo-default-grid))); }
      &:disabled { opacity: .45; cursor: default; }
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .axylo :is(.axylo-table-scroll, .axylo-pager button) { transition: none !important; animation: none !important; scroll-behavior: auto !important; }
  }
}`;
