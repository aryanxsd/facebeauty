import { describe, expect, it } from "vitest";
import { formatPaise, rupeesToPaise } from "./money";

describe("money", () => {
  it("converts rupees to integer paise", () => {
    expect(rupeesToPaise(95)).toBe(9500);
    expect(rupeesToPaise(0.1 + 0.2)).toBe(30);
  });

  it("rejects negative or non-finite rupees", () => {
    expect(() => rupeesToPaise(-1)).toThrow(RangeError);
    expect(() => rupeesToPaise(Number.NaN)).toThrow(RangeError);
  });

  it("formats with Indian grouping", () => {
    expect(formatPaise(187600)).toBe("₹1,876");
    expect(formatPaise(46200)).toBe("₹462");
    expect(formatPaise(12345)).toBe("₹123.45");
  });

  it("rejects fractional paise", () => {
    expect(() => formatPaise(1.5)).toThrow(RangeError);
  });
});
