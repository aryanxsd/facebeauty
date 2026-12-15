import type { Paise } from "./types";

export function rupeesToPaise(rupees: number): Paise {
  if (!Number.isFinite(rupees) || rupees < 0) {
    throw new RangeError(`Invalid rupee amount: ${rupees}`);
  }
  return Math.round(rupees * 100);
}

/** Formats paise as Indian rupees, e.g. 196100 -> "₹1,961". Paise shown only when non-zero. */
export function formatPaise(paise: Paise): string {
  if (!Number.isInteger(paise)) {
    throw new RangeError(`Paise must be an integer, got ${paise}`);
  }
  const hasFraction = paise % 100 !== 0;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: hasFraction ? 2 : 0,
  }).format(paise / 100);
}
