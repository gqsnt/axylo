const SIGNIFICANT_FRACTION_DIGITS = 4;
const MIXED_FRACTION_DIGITS = 3;

/** Fraction digits a readout keeps: a few past the point from one up; below one, counted after the leading zeros. */
export function nonIntegerFractionDigits(value: number): number {
  if (!Number.isFinite(value)) return 0;
  if (Math.abs(value) >= 1) return MIXED_FRACTION_DIGITS;
  // A nonzero normalized mantissa starts with a significant digit. Its exponent
  // gives the leading zeros exactly, including just below powers of ten.
  const exponent = Number(value.toExponential().split("e")[1]);
  return SIGNIFICANT_FRACTION_DIGITS - (exponent + 1);
}
