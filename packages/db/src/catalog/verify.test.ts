import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { csvRecords, parseCsv } from "./csv";
import { parseOfferCsv } from "./manual-csv";
import {
  cleanRupees,
  findProductTemplate,
  istDate,
  parseCandidates,
  toCsv,
  upsertRow,
  verifiedRow,
} from "./verify";

const read = (p: string) => readFileSync(new URL(`../../../../${p}`, import.meta.url), "utf8");
const SEED = read("data/catalog.seed.csv");
const CANDIDATES = read("data/candidates/offers-to-verify.csv");

describe("catalog verify helpers", () => {
  it("parses the committed candidates file", () => {
    const c = parseCandidates(CANDIDATES);
    expect(c.length).toBeGreaterThan(10);
    expect(c.every((x) => x.url.startsWith("https://"))).toBe(true);
  });

  it("every candidate matches a catalog product, except ones flagged as unknown", () => {
    const rows = csvRecords(SEED).map((r) => r.record);
    const missing = parseCandidates(CANDIDATES).filter((c) => !findProductTemplate(rows, c));
    expect(missing).toEqual([]);
  });

  it("writes a verified row that the catalog importer accepts, replacing the same store", () => {
    const header = parseCsv(SEED)[0] ?? [];
    let rows = csvRecords(SEED).map((r) => r.record);
    const [cand] = parseCandidates(CANDIDATES);
    if (!cand) throw new Error("no candidates");
    const template = findProductTemplate(rows, cand);
    if (!template) throw new Error("no template");
    const v = { priceInr: "460", mrpInr: "599", inStock: true, checkedOn: "2026-12-17" };
    rows = upsertRow(rows, verifiedRow(template, cand, v));
    rows = upsertRow(rows, verifiedRow(template, cand, { ...v, priceInr: "455" }));
    const inputs = parseOfferCsv(toCsv(header, rows));
    const mine = inputs.filter(
      (i) => i.store.domain === cand.store_domain && i.product.name === cand.product_name,
    );
    expect(mine).toHaveLength(1);
    expect(mine[0]?.offer.pricePaise).toBe(45500);
    expect(mine[0]?.offer.checkedAt.toISOString()).toBe("2026-12-16T18:30:00.000Z");
    expect(inputs).toHaveLength(11);
  });

  it("cleans typed prices", () => {
    expect(cleanRupees("₹1,099")).toBe("1099");
    expect(cleanRupees("Rs. 456.50")).toBe("456.50");
    expect(cleanRupees("abc")).toBeNull();
  });

  it("dates in India time", () => {
    expect(istDate(new Date("2026-12-16T20:00:00Z"))).toBe("2026-12-17");
  });
});
