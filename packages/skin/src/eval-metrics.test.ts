import { describe, expect, it } from "vitest";
import { bandsToSwitchOff, cohensKappa, evaluate, type EvalRow } from "./eval-metrics";

const row = (
  band: number,
  hint: boolean,
  label: "yes" | "no" | "unsure",
  passed = true,
): EvalRow => ({
  group: `monk-${band}`,
  passedQuality: passed,
  hints: hint ? ["dark_circles"] : [],
  labels: { dark_circles: label },
});

describe("cohensKappa", () => {
  it("is 1 for perfect agreement and 0 for chance", () => {
    expect(cohensKappa({ tp: 5, fp: 0, tn: 5, fn: 0 })).toBe(1);
    expect(cohensKappa({ tp: 5, fp: 5, tn: 5, fn: 5 })).toBeCloseTo(0);
    expect(cohensKappa({ tp: 10, fp: 0, tn: 0, fn: 0 })).toBeNull();
    expect(cohensKappa({ tp: 0, fp: 0, tn: 0, fn: 0 })).toBeNull();
  });
});

describe("evaluate", () => {
  const rows: EvalRow[] = [
    ...Array.from({ length: 6 }, () => row(2, true, "yes")),
    ...Array.from({ length: 6 }, () => row(2, false, "no")),
    ...Array.from({ length: 6 }, () => row(9, true, "no")),
    ...Array.from({ length: 6 }, () => row(9, false, "yes")),
    row(9, true, "unsure"),
    row(9, false, "yes", false),
  ];
  const report = evaluate(rows, ["dark_circles"]);

  it("computes agreement per band and skips 'unsure' and failed photos", () => {
    expect(report.hints.dark_circles?.["monk-2"]).toMatchObject({ n: 12, agreement: 1, kappa: 1 });
    expect(report.hints.dark_circles?.["monk-9"]).toMatchObject({
      n: 12,
      agreement: 0,
      tp: 0,
      fp: 6,
    });
  });

  it("reports the quality-gate pass rate per band", () => {
    expect(report.qualityPassRate["monk-2"]).toEqual({ n: 12, passed: 12, rate: 1 });
    expect(report.qualityPassRate["monk-9"]).toEqual({ n: 14, passed: 13, rate: 13 / 14 });
  });

  it("switches a hint off where it disagrees or lacks data", () => {
    const off = bandsToSwitchOff(report, ["dark_circles"], ["monk-2", "monk-5", "monk-9"]);
    expect(off.dark_circles).toEqual(["monk-5", "monk-9"]);
  });
});
