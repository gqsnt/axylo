/**
 * Default colors. Each scheme has eight series colors in slot order: blue, orange, green, purple, red, cyan,
 * magenta, slate. Slot k is the same hue family in both schemes, so a series keeps its identity when the scheme
 * changes. test/theme/palette.test.ts holds the constraints: 3:1 on the scheme's background, and at least 0.10
 * apart in OKLab under normal vision and simulated protanopia, deuteranopia and tritanopia, 0.14 among the
 * first four.
 *
 * The dark focus token is a near-white rather than a blue, so that the first dark series can be an ordinary
 * blue. The focus ring has two tones: the focus color reaches 3:1 against the background, and the
 * background-colored surround carries the contrast against marks.
 *
 * Axis and focus reach 3:1 on their scheme's background, muted and reference 4.5:1 because text uses them too
 * (hidden legend entries, reference labels). Grid is exempt.
 *
 * Text has no default: the chart inherits the page's `color`.
 */
export interface SchemeColors {
  readonly background: string;
  readonly axis: string;
  readonly grid: string;
  readonly muted: string;
  readonly reference: string;
  readonly focus: string;
  readonly series: readonly string[];
}

export const LIGHT: SchemeColors = {
  background: '#ffffff',
  axis: '#5f6470',
  grid: '#e2e4e9',
  muted: '#62666f',
  reference: '#474b55',
  focus: '#1f5fcc',
  series: ['#2b97ee', '#cf8020', '#0b6c49', '#812cc4', '#be1506', '#0380a8', '#8c1382', '#8e948f'],
};

export const DARK: SchemeColors = {
  background: '#16181d',
  axis: '#8b909c',
  grid: '#30343c',
  muted: '#9da2ad',
  reference: '#bcc0c9',
  focus: '#e3e8f0',
  series: ['#5d9afd', '#dc772f', '#ade4ba', '#9443a9', '#ba4f1f', '#38c7fe', '#d991b8', '#6d736e'],
};

export const SERIES_COUNT = 8;
