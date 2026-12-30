// The promises the default palette makes, measured from the shipped values. The simulations are the full-severity
// matrices of Machado, Oliveira and Fernandes (2009), applied to linear RGB; OKLab follows Ottosson (2020).
import { describe, expect, it } from "vitest";
import { DARK, LIGHT, type SchemeColors } from "../../src/theme/palette";

type Triple = [number, number, number];

const VISION: Record<string, readonly number[]> = {
  "normal vision": [1, 0, 0, 0, 1, 0, 0, 0, 1],
  protanopia: [
    0.152286, 1.052583, -0.204868, 0.114503, 0.786281, 0.099216, -0.003882, -0.048116, 1.051998,
  ],
  deuteranopia: [
    0.367322, 0.860646, -0.227968, 0.280085, 0.672501, 0.047413, -0.01182, 0.04294, 0.968881,
  ],
  tritanopia: [
    1.255528, -0.076749, -0.178779, -0.078411, 0.930809, 0.147602, 0.004733, 0.691367, 0.3039,
  ],
};

const linear = (hex: string): Triple =>
  [1, 3, 5].map((at) => {
    const v = parseInt(hex.slice(at, at + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  }) as Triple;

const apply = (m: readonly number[], v: Triple): Triple =>
  [0, 3, 6].map((r) => m[r]! * v[0] + m[r + 1]! * v[1] + m[r + 2]! * v[2]) as Triple;

const contrast = (a: string, b: string): number => {
  const [low, high] = [a, b]
    .map((hex) => apply([0.2126, 0.7152, 0.0722, 0, 0, 0, 0, 0, 0], linear(hex))[0])
    .sort((x, y) => x - y);
  return (high! + 0.05) / (low! + 0.05);
};

const oklab = (rgb: Triple): Triple =>
  apply(
    [
      0.2104542553, 0.793617785, -0.0040720468, 1.9779984951, -2.428592205, 0.4505937099,
      0.0259040371, 0.7827717662, -0.808675766,
    ],
    apply(
      [
        0.4122214708, 0.5363325363, 0.0514459929, 0.2119034982, 0.6806995451, 0.1073969566,
        0.0883024619, 0.2817188376, 0.6299787005,
      ],
      rgb,
    ).map(Math.cbrt) as Triple,
  );

const seen = (hex: string, vision: string): Triple =>
  oklab(apply(VISION[vision]!, linear(hex)).map((v) => Math.min(1, Math.max(0, v))) as Triple);

const distance = (a: string, b: string, vision: string): number => {
  const p = seen(a, vision),
    q = seen(b, vision);
  return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
};

const closest = (colors: readonly string[], vision: string): number => {
  let min = Infinity;
  colors.forEach((a, i) => {
    for (const b of colors.slice(i + 1)) min = Math.min(min, distance(a, b, vision));
  });
  return min;
};

describe.each<[string, SchemeColors]>([
  ["light", LIGHT],
  ["dark", DARK],
])("the %s palette", (_scheme, colors) => {
  it("reaches 3:1 for every series, the axes and the focus ring", () => {
    for (const color of [...colors.series, colors.axis, colors.focus])
      expect(contrast(color, colors.background), color).toBeGreaterThanOrEqual(3);
  });

  it("reaches 4.5:1 for the colours text uses", () => {
    for (const color of [colors.muted, colors.reference])
      expect(contrast(color, colors.background), color).toBeGreaterThanOrEqual(4.5);
  });

  it.each(Object.keys(VISION))("keeps series apart with %s", (vision) => {
    expect(closest(colors.series, vision)).toBeGreaterThanOrEqual(0.1);
    expect(closest(colors.series.slice(0, 4), vision)).toBeGreaterThanOrEqual(0.14);
  });
});
