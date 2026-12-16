import { describe, expect, it } from "vitest";
import {
  STATS_SESSION_MS,
  makeStatsToken,
  passwordMatches,
  statsRange,
  verifyStatsToken,
} from "./stats-auth";

const SECRET = "a-long-test-secret-value";

describe("stats auth", () => {
  it("checks the password", () => {
    expect(passwordMatches(SECRET, SECRET)).toBe(true);
    expect(passwordMatches("wrong", SECRET)).toBe(false);
    expect(passwordMatches("", SECRET)).toBe(false);
  });

  it("accepts a fresh token and rejects expired, tampered or foreign ones", () => {
    const t = makeStatsToken(SECRET, 1000);
    expect(verifyStatsToken(t, SECRET, 2000)).toBe(true);
    expect(verifyStatsToken(t, SECRET, 1000 + STATS_SESSION_MS)).toBe(false);
    expect(verifyStatsToken(t, "another-secret-entirely", 2000)).toBe(false);
    const [exp, sig] = t.split(".");
    expect(verifyStatsToken(`${Number(exp) + 999999}.${sig}`, SECRET, 2000)).toBe(false);
    expect(verifyStatsToken(undefined, SECRET, 2000)).toBe(false);
    expect(verifyStatsToken("garbage", SECRET, 2000)).toBe(false);
  });
});

describe("statsRange", () => {
  const now = new Date("2026-12-16T20:00:00Z"); // 17 Dec in India
  it("defaults to the last 14 India-time days", () => {
    const r = statsRange(undefined, undefined, now);
    expect(r.toStr).toBe("2026-12-17");
    expect(r.fromStr).toBe("2026-12-04");
    expect(r.to.toISOString()).toBe("2026-12-17T18:30:00.000Z");
  });
  it("uses given dates, end inclusive, and swaps them if reversed", () => {
    const r = statsRange("2026-01-05", "2026-01-10", now);
    expect(r.from.toISOString()).toBe("2026-01-04T18:30:00.000Z");
    expect(r.to.toISOString()).toBe("2026-01-10T18:30:00.000Z");
    const s = statsRange("2026-01-10", "2026-01-05", now);
    expect([s.fromStr, s.toStr]).toEqual(["2026-01-05", "2026-01-10"]);
  });
  it("ignores junk", () => {
    expect(statsRange("nope", "2026-13-40", now).toStr).toBe("2026-12-17");
  });
});
