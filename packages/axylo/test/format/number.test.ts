import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { barDriver } from '../../src/charts/bar';
import { cartesianDriver } from '../../src/charts/cartesian';
import { lineDriver } from '../../src/charts/line';
import { scatterDriver } from '../../src/charts/scatter';
import { formatReadout } from '../../src/format/fast';
import { FakeDocument, FakeElement } from '../support/fake-dom';

// Intl uses U+00A0 (de-DE "12,5 %", "1,5 Mio.") and, depending on ICU, U+202F in some places. Tests
// normalize both to a plain space; every other character, including grouping separators, is exact.
const norm = (s: string): string => s.replace(/[\u00a0\u202f]/g, ' ');
const readout = (locale: string, v: number) => norm(formatReadout(v, locale));

describe('readout format', () => {
  // Expected strings: CLDR conventions as Intl.NumberFormat applies them, with the full integer part, a short
  // fraction whose leading zeros below one do not count, and trailing zeros removed.
  const cases: Array<[string, number, string, string, string]> = [
    //  what                  value          en-US           de-DE           en-IN
    ['large integer', 1234567, '1,234,567', '1.234.567', '12,34,567'],
    ['small decimal', 0.000123456, '0.0001235', '0,0001235', '0.0001235'],
    ['value with a fraction', 36207.5, '36,207.5', '36.207,5', '36,207.5'],
    ['negative', -1234.5, '-1,234.5', '-1.234,5', '-1,234.5'],
  ];
  for (const [what, v, enUS, deDE, enIN] of cases) {
    it(`writes a ${what} in en-US, de-DE and en-IN`, () => {
      expect(readout('en-US', v)).toBe(enUS);
      expect(readout('de-DE', v)).toBe(deDE);
      expect(readout('en-IN', v)).toBe(enIN);
    });
  }

  it('keeps the full integer part and rounds the fraction cleanly', () => {
    expect(readout('en-US', 123456.789)).toBe('123,456.789');
    expect(readout('en-US', 1234567.891)).toBe('1,234,567.891');
    expect(readout('en-US', 2 / 3)).toBe('0.6667');
    expect(readout('en-US', 0.1 + 0.2)).toBe('0.3');
    expect(readout('en-US', 0.5)).toBe('0.5');
    expect(readout('en-US', 1e21)).toBe('1,000,000,000,000,000,000,000');
  });

  it('never writes "-0"', () => {
    expect(readout('en-US', -0)).toBe('0');
    // A small negative value is not zero, and is written in full.
    expect(readout('en-US', -0.0000001)).toBe('-0.0000001');
  });

  it('writes the integer part in full and at most six significant fraction digits (property)', () => {
    // Expected integer part from the input: the truncated value, or one more where the fraction rounds up.
    fc.assert(
      fc.property(fc.double({ min: -1e12, max: 1e12, noNaN: true }).filter(v => Math.abs(v) >= 1e-90), v => {
        const text = formatReadout(v, 'en-US');
        expect(text.startsWith('-')).toBe(v < 0);
        const [integer = '', fraction = ''] = text.replace('-', '').split('.');
        const whole = BigInt(Math.trunc(Math.abs(v)));
        expect([whole, whole + 1n]).toContain(BigInt(integer.replace(/,/g, '')));
        expect(fraction.endsWith('0')).toBe(false);
        // Leading zeros of the fraction do not count.
        expect(fraction.replace(/^0+/, '').length).toBeLessThanOrEqual(6);
        // Nothing but zero reads as zero.
        expect(/[1-9]/.test(text)).toBe(true);
      }),
      { numRuns: 1000 },
    );
  });
});

class Element extends FakeElement {
  get lastElementChild() { return this.children.at(-1) ?? null; }
}
class Document extends FakeDocument {
  override createElement(tag: string) { return new Element(this, tag); }
  override createElementNS(ns: string, tag: string) { return new Element(this, tag, ns); }
}
type Range = readonly [number, number];
type Draw = (svg: SVGSVGElement, y: Range, locale: string) => void;
const env = (locale: string) => ({ width: 640, height: 300, locale, theme: { values: {}, forcedColors: false } });
const report = { report() {} };
const DRAW: Record<'cartesian' | 'scatter' | 'bar' | 'line', Draw> = {
  cartesian(svg, y, locale) {
    const r = cartesianDriver.prepare({ yDomain: y, layers: [{ kind: 'scatter', x: [0, 1], y }] }, report);
    if (r.ok) cartesianDriver.measureAndRender(r.state, env(locale), svg, 31);
  },
  scatter(svg, y, locale) {
    const r = scatterDriver.prepare({ yDomain: y, series: [{ x: [0, 1], y }] }, report);
    if (r.ok) scatterDriver.measureAndRender(r.state, env(locale), svg, 31);
  },
  bar(svg, y, locale) {
    const r = barDriver.prepare({ yDomain: y, categories: ['p', 'q'], series: [{ values: y }] }, report);
    if (r.ok) barDriver.measureAndRender(r.state, env(locale), svg, 31);
  },
  line(svg, y, locale) {
    const r = lineDriver.prepare({ yDomain: y, data: { x: [0, 1], series: [{ values: y }] } }, report);
    if (r.ok) lineDriver.measureAndRender(r.state, env(locale), svg, 31);
  },
};
/** The y tick labels a chart draws over `y`: the only text set against the left edge of the plot. */
function yTicks(chart: keyof typeof DRAW, y: Range, locale = 'en-US'): string[] {
  const svg = new Document().createElementNS('http://www.w3.org/2000/svg', 'svg');
  DRAW[chart](svg as unknown as SVGSVGElement, y, locale);
  return svg.all(e => e.tagName === 'text' && e.getAttribute('text-anchor') === 'end').map(e => norm(e.textContent));
}

describe('tick labels', () => {
  it('a combined chart shortens large ticks in the page locale and keeps the digits of the step', () => {
    const step = (y: Range, locale?: string) => yTicks('cartesian', y, locale);
    expect(step([10_000, 50_000])).toEqual(expect.arrayContaining(['10K', '20K', '50K']));
    expect(step([1e9, 5e9])).toEqual(expect.arrayContaining(['1B', '3B', '5B']));
    expect(step([0, 2_000_000])).toEqual(expect.arrayContaining(['0', '500K', '1.5M']));
    expect(step([0, 2_000_000], 'de-DE')).toContain('1,5 Mio.');
    expect(step([0, 2_000_000], 'en-IN')).toContain('15L');
    expect(step([10_000_000, 10_400_000])).toEqual(expect.arrayContaining(['10.2M', '10.4M']));
  });

  it.each(['cartesian', 'scatter', 'bar', 'line'] as const)('%s: neighbouring ticks never read the same at an ordinary chart height (property)', chart => {
    fc.assert(
      fc.property(fc.double({ min: 1, max: 10, noNaN: true }), fc.integer({ min: -6, max: 12 }), fc.double({ min: -4, max: 1, noNaN: true }), (mantissa, exponent, span) => {
        const low = mantissa * 10 ** exponent;
        const labels = yTicks(chart, [low, low * (1 + 10 ** span)]);
        expect(labels.length).toBeGreaterThan(0);
        expect(new Set(labels).size).toBe(labels.length);
      }),
      { numRuns: 300 },
    );
  });
});
