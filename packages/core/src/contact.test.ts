import { describe, expect, it } from "vitest";
import { normalizeAnyContact, normalizeEmail, normalizeIndianMobile } from "./contact";

describe("normalizeEmail", () => {
  it("lowercases and trims", () => {
    expect(normalizeEmail("  Priya@Example.IN ")).toBe("priya@example.in");
  });
  it.each(["", "no-at-sign", "a@b", "a b@c.com", "a@b.c"])("rejects %j", (v) => {
    expect(normalizeEmail(v)).toBeNull();
  });
});

describe("normalizeIndianMobile", () => {
  it.each([
    ["9876543210", "+919876543210"],
    ["+91 98765 43210", "+919876543210"],
    ["91-98765-43210", "+919876543210"],
    ["098765 43210", "+919876543210"],
    ["(+91) 6123456789", "+916123456789"],
  ])("%j → %j", (raw, want) => {
    expect(normalizeIndianMobile(raw)).toBe(want);
  });
  it.each(["12345", "5876543210", "98765432101", "+1 415 555 0100", "98765abcde"])(
    "rejects %j",
    (v) => {
      expect(normalizeIndianMobile(v)).toBeNull();
    },
  );
});

describe("normalizeAnyContact", () => {
  it("handles either kind", () => {
    expect(normalizeAnyContact("A@B.COM")).toBe("a@b.com");
    expect(normalizeAnyContact("98765 43210")).toBe("+919876543210");
    expect(normalizeAnyContact("nonsense")).toBeNull();
  });
});
