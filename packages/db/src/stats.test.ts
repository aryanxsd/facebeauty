import { describe, expect, it } from "vitest";
import { parseConversionsCsv } from "./conversions";
import { summarizeEvents } from "./stats";

describe("summarizeEvents", () => {
  it("folds counts per source and in total, with click rate", () => {
    const r = summarizeEvents([
      { src: "alpha", name: "start", n: 10 },
      { src: "alpha", name: "routine_shown", n: 8 },
      { src: "alpha", name: "product_click", n: 2 },
      { src: null, name: "start", n: 2 },
      { src: null, name: "lead_saved", n: 1 },
    ]);
    expect(r.bySrc.map((s) => s.src)).toEqual(["alpha", null]);
    expect(r.bySrc[0]).toMatchObject({
      starts: 10,
      routinesShown: 8,
      productClicks: 2,
      clickRate: 0.25,
    });
    expect(r.bySrc[1]).toMatchObject({ starts: 2, leadsSaved: 1, clickRate: null });
    expect(r.total).toMatchObject({ starts: 12, routinesShown: 8, leadsSaved: 1, clickRate: 0.25 });
  });
});

describe("parseConversionsCsv", () => {
  const H = "network,order_ref,offer_id,amount_inr,commission_inr,reported_at";
  it("parses rupees to paise and dates as India time", () => {
    const [c] = parseConversionsCsv(`${H}\nnetA,ORD-1,3,499.50,40,2026-01-06\n`);
    expect(c).toEqual({
      network: "netA",
      orderRef: "ORD-1",
      offerId: 3,
      amountPaise: 49950,
      commissionPaise: 4000,
      reportedAt: new Date("2026-01-06T00:00:00+05:30"),
    });
  });
  it("allows a blank offer id", () => {
    expect(parseConversionsCsv(`${H}\nnetA,ORD-2,,100,5,2026-01-06\n`)[0]?.offerId).toBeNull();
  });
  it("rejects the whole file on any bad row", () => {
    expect(() =>
      parseConversionsCsv(`${H}\nnetA,ORD-1,3,100,200,2026-01-06\nnetA,,x,1,1,soon\n`),
    ).toThrow(/line 2: commission_inr[\s\S]*line 3/);
  });
});
