import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { SAMPLE_PROFILES, buildRoutine, type CatalogOffer } from "@routinefit/core";
import { parseCsv } from "./csv";
import { CatalogValidationError, parseOfferCsv } from "./manual-csv";
import { offerInputsToCatalog } from "./offer-input";
import { FeedSourceStub } from "./feed-source.stub";
import { TermsNotCheckedError, runSource } from "./source";

const SEED = readFileSync(new URL("../../../../data/catalog.seed.csv", import.meta.url), "utf8");
// Header without the optional image columns: also proves older CSVs still import.
const HEADER = (SEED.split(/\r?\n/)[0] ?? "").replace(",image,image_credit", "");

describe("parseCsv", () => {
  it("handles quotes, escaped quotes, commas and CRLF", () => {
    expect(parseCsv('a,b\r\n"x, y","say ""hi"""\r\n')).toEqual([
      ["a", "b"],
      ["x, y", 'say "hi"'],
    ]);
  });
  it("rejects an unterminated quote", () => {
    expect(() => parseCsv('a\n"oops')).toThrow(/unterminated/);
  });
});

describe("parseOfferCsv", () => {
  it("parses the seed catalog: 10 offers, prices in paise", () => {
    const inputs = parseOfferCsv(SEED);
    expect(inputs).toHaveLength(10);
    const cetaphil = inputs.find((i) => i.product.name === "Gentle Skin Cleanser");
    expect(cetaphil?.offer.pricePaise).toBe(34900);
    expect(cetaphil?.offer.mrpPaise).toBe(45900);
    expect(cetaphil?.offer.checkedAt.toISOString()).toBe("2026-12-12T18:30:00.000Z");
    expect(inputs.every((i) => i.offer.source === "manual")).toBe(true);
    expect(inputs.every((i) => i.offer.affiliateUrl === null)).toBe(true);
  });

  it("reports every bad row with its line number and imports nothing", () => {
    const bad = [
      HEADER,
      "S,s.in,B,P,cleanser,50,ml,oily,,,,false,,false,-5,,https://s.in/,,true,2026-12-13,me,",
      "S,s.in,B,P2,sunscreen,50,ml,oily,,,,false,,false,100,,http://s.in/,,true,2026-12-13,me,",
      "S,s.in,B,P3,toner,50,ml,oily,,,,false,,false,100,,https://s.in/,,true,2026-12-13,me,",
      "S,s.in,B,P4,cleanser,50,ml,oily,,,,false,,false,100,80,https://s.in/,,true,2026-12-13,me,",
    ].join("\n");
    try {
      parseOfferCsv(bad);
      expect.unreachable();
    } catch (e) {
      expect(e).toBeInstanceOf(CatalogValidationError);
      const msg = (e as CatalogValidationError).problems.join("\n");
      expect(msg).toMatch(/line 2: price_inr/);
      expect(msg).toMatch(/line 3: url/);
      expect(msg).toMatch(/line 3: spf/);
      expect(msg).toMatch(/line 4: step/);
      expect(msg).toMatch(/line 5: mrp_inr/);
    }
  });
});

describe("product images", () => {
  const HEAD = `${HEADER},image,image_credit`;
  const row = (image: string, credit: string) =>
    `S,s.in,B,P,cleanser,50,ml,oily,,,,false,,false,100,,https://s.in/p,,true,2026-12-13,me,,${image},${credit}`;

  it("accepts a local /products image with a credit", () => {
    const [i] = parseOfferCsv(`${HEAD}\n${row("/products/b-p-50.webp", "Own photo")}`);
    expect(i?.product.imagePath).toBe("/products/b-p-50.webp");
    expect(i?.product.imageCredit).toBe("Own photo");
  });

  it("treats a blank image as no image, and old CSVs without the columns still work", () => {
    expect(parseOfferCsv(`${HEAD}\n${row("", "")}`)[0]?.product.imagePath).toBeNull();
    expect(
      parseOfferCsv(SEED).every(
        (i) => i.product.imagePath === null || i.product.imagePath.startsWith("/products/"),
      ),
    ).toBe(true);
  });

  it("rejects remote image URLs and images without a credit", () => {
    expect(() =>
      parseOfferCsv(`${HEAD}\n${row("https://m.media-amazon.com/x.jpg", "Amazon")}`),
    ).toThrow(/image/);
    expect(() => parseOfferCsv(`${HEAD}\n${row("/products/x.webp", "")}`)).toThrow(/image_credit/);
  });
});

describe("catalog sources", () => {
  it("a source with termsChecked=false refuses to run", async () => {
    await expect(runSource(new FeedSourceStub())).rejects.toBeInstanceOf(TermsNotCheckedError);
  });
});

// Engine fixtures: the three sample routines from the brief, computed from the real seed file.
describe("seed routines", () => {
  const offers: CatalogOffer[] = offerInputsToCatalog(parseOfferCsv(SEED));
  const opts = { now: new Date("2026-12-14T10:00:00+05:30"), staleDays: 14 };
  const run = (id: string) => {
    const sample = SAMPLE_PROFILES.find((s) => s.id === id);
    if (!sample) throw new Error(id);
    return buildRoutine(sample.profile, offers, opts);
  };
  const names = (r: ReturnType<typeof run>) =>
    r.picks.map((p) => `${p.brand} ${p.productName} ${p.sizeValue}${p.sizeUnit}`);

  it("under ₹499 (combination): ₹462", () => {
    const r = run("under-499");
    expect(r.status).toBe("ok");
    expect(r.totalPaise).toBe(46200);
    expect(r.totalPaise).toBeLessThanOrEqual(49900);
    expect(names(r)).toEqual([
      "Himalaya Purifying Neem Face Wash 50ml",
      "NIVEA Soft Light Moisturiser 50ml",
      "Minimalist SPF 50 Sunscreen 30g",
    ]);
  });

  it("under ₹999 (oily): ₹961", () => {
    const r = run("under-999");
    expect(r.status).toBe("ok");
    expect(r.totalPaise).toBe(96100);
    expect(names(r)).toEqual([
      "Himalaya Purifying Neem Face Wash 100ml",
      "Pond's Super Light Gel 100ml",
      "Minimalist SPF 50 Sunscreen 50g",
      "Minimalist 10% Niacinamide 10ml",
    ]);
  });

  it("under ₹1,999 (dry): ₹1,876", () => {
    const r = run("under-1999");
    expect(r.status).toBe("ok");
    expect(r.totalPaise).toBe(187600);
    expect(names(r)).toEqual([
      "Cetaphil Gentle Skin Cleanser 118ml",
      "Cetaphil Moisturising Cream 100g",
      "Minimalist SPF 50 Sunscreen 50g",
      "Minimalist 10% Niacinamide 30ml",
    ]);
  });

  it("goes stale after 14 days: no routine from 28 Dec 2026", () => {
    const sample = SAMPLE_PROFILES[0];
    if (!sample) throw new Error("no sample");
    const r = buildRoutine(sample.profile, offers, {
      now: new Date("2026-12-28T00:00:00+05:30"),
      staleDays: 14,
    });
    expect(r.status).toBe("unavailable");
  });
});
