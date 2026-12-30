// The CSS custom properties of the theming page. `default` names the private property of the library's stylesheet
// that supplies the value when the public one is unset, `fallback` is the whole fallback the library writes after
// the public name in `var(--axylo-x, <fallback>)`, and `unset` says what happens when there is no colour default.
// test/theming.test.ts checks this list against packages/axylo/src, and test/theme.browser.test.ts the painted
// colours in both schemes.

const series = Array.from({ length: 8 }, (_, i) => ({
  name: `--axylo-series-${i + 1}`,
  default: `--axylo-default-series-${i + 1}`,
  fallback: `var(--axylo-default-series-${i + 1})`,
  affects: `The colour of the ${['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth'][i]} series or slice: its marks, legend entry and tooltip swatch.`,
}));

export const tokens = [
  ...series,
  {
    name: '--axylo-background', default: '--axylo-default-background', fallback: 'var(--axylo-backdrop, var(--axylo-default-background))',
    affects: 'The surface of the tooltip and the data table, and the outline that keeps labels and points legible over marks. Set it when the chart sits on a background the chart cannot see, such as an image. The plot itself stays transparent.',
  },
  {
    name: '--axylo-text', fallback: 'currentColor', unset: 'Not set: the chart uses the inherited `color`.',
    affects: 'Text over the plot, the tooltip and the data table.',
  },
  { name: '--axylo-axis', default: '--axylo-default-axis', fallback: 'var(--axylo-default-axis)', affects: 'Tick labels, and the rule under the table header.' },
  { name: '--axylo-axis-size', fallback: '12px', unset: 'Not set: `12px`.', affects: 'The font size of tick labels.' },
  { name: '--axylo-grid', default: '--axylo-default-grid', fallback: 'var(--axylo-default-grid)', affects: 'Gridlines and the rules of the data table.' },
  { name: '--axylo-muted', default: '--axylo-default-muted', fallback: 'var(--axylo-default-muted)', affects: 'Notes inside the chart, legend entries that are switched off, and disabled controls.' },
  { name: '--axylo-reference', default: '--axylo-default-reference', fallback: 'var(--axylo-default-reference)', affects: 'Reference lines and bands from `annotations()`.' },
  { name: '--axylo-focus', default: '--axylo-default-focus', fallback: 'var(--axylo-default-focus)', affects: 'Focus outlines and the active point.' },
  { name: '--axylo-font-family', fallback: 'inherit', unset: 'Not set: inherited from the page.', affects: 'The font of all chart text. Layout measures text in it.' },
  { name: '--axylo-font-size', fallback: 'max(12px, 1em)', unset: 'Not set: `max(12px, 1em)`.', affects: 'The base size of chart text.' },
  { name: '--axylo-font-weight', fallback: 'inherit', unset: 'Not set: inherited from the page.', affects: 'The weight of chart text.' },
  { name: '--axylo-line-height', fallback: 'inherit', unset: 'Not set: inherited from the page.', affects: 'The line height of chart text.' },
  { name: '--axylo-letter-spacing', fallback: 'inherit', unset: 'Not set: inherited from the page.', affects: 'The letter spacing of chart text.' },
];

// Properties the stylesheet uses for itself. They are not documented and may change in any release.
export const internalTokens = [
  '--axylo-stylesheet',
  '--axylo-backdrop',
  '--axylo-forced-series',
  '--axylo-dash-contrast',
];
