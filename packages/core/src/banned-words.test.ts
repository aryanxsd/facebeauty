import { describe, expect, it } from "vitest";
import { collectStrings, findBannedWords } from "./banned-words";

describe("findBannedWords", () => {
  it.each([
    "This will treat acne",
    "Our treatment plan",
    "A cure for dullness",
    "Helps skin heal",
    "We diagnose your skin",
    "Instant diagnosis",
    "No prescription needed",
    "Clinically proven formula",
    "clinically-proven",
  ])("flags %j", (text) => {
    expect(findBannedWords(text).length).toBeGreaterThan(0);
  });

  it.each([
    "A gentle cleanser for oily skin",
    "Healthy-looking skin", // "healthy" is not "heal"
    "Secure checkout", // "secure" is not "cure"
    "Treaty", // whole-word only
    "This app does not diagnose, treat or cure any condition.",
    "We never show prescription-only products.",
  ])("allows %j", (text) => {
    expect(findBannedWords(text)).toEqual([]);
  });

  it("still flags a banned word next to an allowed phrase", () => {
    expect(findBannedWords("It does not diagnose, treat or cure. But we treat acne.")).toHaveLength(
      1,
    );
  });
});

describe("collectStrings", () => {
  it("collects nested strings with paths", () => {
    expect(collectStrings({ a: "x", b: { c: ["y", "z"] } })).toEqual([
      { path: "a", text: "x" },
      { path: "b.c[0]", text: "y" },
      { path: "b.c[1]", text: "z" },
    ]);
  });
});
