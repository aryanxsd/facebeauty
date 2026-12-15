import { describe, expect, it } from "vitest";
import { formDataToQuestionnaire, toProfile } from "./profile-schema";

function fd(entries: [string, string][]) {
  const f = new FormData();
  for (const [k, v] of entries) f.append(k, v);
  return f;
}

const valid: [string, string][] = [
  ["ageConfirmed", "yes"],
  ["skinType", "oily"],
  ["concerns", "oil_control"],
  ["concerns", "acne_prone"],
  ["sensitive", "no"],
  ["dermNone", "yes"],
  ["budgetRupees", "999"],
];

describe("questionnaire validation", () => {
  it("accepts a valid form and keeps concern order", () => {
    const r = formDataToQuestionnaire(fd(valid));
    expect(r.success).toBe(true);
    if (r.success) {
      expect(toProfile(r.data)).toEqual({
        skinType: "oily",
        concerns: ["oil_control", "acne_prone"],
        sensitive: false,
        budgetPaise: 99900,
        dermFlags: [],
      });
    }
  });

  it("requires the 18+ confirmation", () => {
    expect(formDataToQuestionnaire(fd(valid.filter(([k]) => k !== "ageConfirmed"))).success).toBe(
      false,
    );
  });

  it("rejects budgets out of range and unknown values", () => {
    const swap = (k: string, v: string) =>
      formDataToQuestionnaire(fd(valid.map(([a, b]) => [a, a === k ? v : b]))).success;
    expect(swap("budgetRupees", "50")).toBe(false);
    expect(swap("budgetRupees", "99999")).toBe(false);
    expect(swap("budgetRupees", "12.5")).toBe(false);
    expect(swap("skinType", "shiny")).toBe(false);
  });

  it("rejects more than three concerns", () => {
    const four = [...valid, ["concerns", "dryness"], ["concerns", "dullness"]] as [
      string,
      string,
    ][];
    expect(formDataToQuestionnaire(fd(four)).success).toBe(false);
  });

  it("requires either 'none' or at least one dermatologist flag, not both", () => {
    const noAnswer = valid.filter(([k]) => k !== "dermNone");
    expect(formDataToQuestionnaire(fd(noAnswer)).success).toBe(false);
    const both = [...valid, ["dermFlags", "broken_skin"]] as [string, string][];
    expect(formDataToQuestionnaire(fd(both)).success).toBe(false);
    const flagOnly = [...noAnswer, ["dermFlags", "broken_skin"]] as [string, string][];
    expect(formDataToQuestionnaire(fd(flagOnly)).success).toBe(true);
  });
});
