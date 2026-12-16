import { describe, expect, it } from "vitest";
import type { CatalogOffer, CatalogProduct } from "./catalog";
import { isFresh } from "./catalog";
import { evaluateDerm } from "./derm";
import { buildRoutine, type Profile } from "./engine";
import { buildSchedule } from "./schedule";

const NOW = new Date("2026-12-14T12:00:00+05:30");
const OPTS = { now: NOW, staleDays: 14 };

let nextId = 1;
function offer(
  product: Partial<CatalogProduct> & Pick<CatalogProduct, "step">,
  price: number,
  extra: Partial<Omit<CatalogOffer, "product">> = {},
): CatalogOffer {
  const id = nextId++;
  return {
    id,
    storeId: 1,
    storeName: "Test Store",
    pricePaise: price * 100,
    mrpPaise: null,
    url: `https://example.test/p/${id}`,
    affiliateUrl: null,
    inStock: true,
    checkedAt: new Date("2026-12-13T00:00:00+05:30"),
    ...extra,
    product: {
      id,
      brand: "Brand",
      name: `Product ${id}`,
      sizeValue: 100,
      sizeUnit: "ml",
      skinTypes: ["oily", "dry", "combination", "normal"],
      concerns: [],
      unsuitableFor: [],
      keyIngredients: [],
      fragranceFree: false,
      spf: product.step === "sunscreen" ? 50 : null,
      isPrescription: false,
      ...product,
    },
  };
}

const profile = (p: Partial<Profile> = {}): Profile => ({
  skinType: "oily",
  concerns: ["acne_prone"],
  sensitive: false,
  budgetPaise: 100000,
  dermFlags: [],
  ...p,
});

function catalog() {
  return [
    offer({ step: "cleanser", name: "Cheap cleanser" }, 100),
    offer({ step: "cleanser", name: "Acne cleanser", concerns: ["acne_prone"] }, 250),
    offer({ step: "moisturiser", name: "Cheap moisturiser" }, 150),
    offer({ step: "moisturiser", name: "Gentle moisturiser", fragranceFree: true }, 300),
    offer({ step: "sunscreen", name: "Sunscreen" }, 200),
    offer({ step: "serum", name: "Acne serum", concerns: ["acne_prone", "dark_spots"] }, 300),
    offer({ step: "spot", name: "Spot gel", concerns: ["acne_prone"] }, 350),
  ];
}

describe("buildRoutine", () => {
  it("never returns a routine above budget, across many budgets", () => {
    const offers = catalog();
    for (let rupees = 1; rupees <= 3000; rupees += 7) {
      const r = buildRoutine(profile({ budgetPaise: rupees * 100 }), offers, OPTS);
      if (r.status === "ok") {
        expect(r.totalPaise).toBeLessThanOrEqual(r.budgetPaise);
        expect(r.moneyLeftPaise).toBe(r.budgetPaise - r.totalPaise);
      }
    }
  });

  it("picks the three basics plus one targeted product when it fits", () => {
    const r = buildRoutine(profile({ budgetPaise: 100000 }), catalog(), OPTS);
    expect(r.status).toBe("ok");
    expect(r.picks.map((p) => p.step)).toEqual(["cleanser", "moisturiser", "sunscreen", "serum"]);
    expect(r.picks.find((p) => p.step === "cleanser")?.productName).toBe("Acne cleanser");
    expect(r.targetConcern).toBe("acne_prone");
  });

  it("drops the targeted product before going over budget", () => {
    const r = buildRoutine(profile({ budgetPaise: 60000 }), catalog(), OPTS);
    expect(r.status).toBe("ok");
    expect(r.picks.some((p) => p.step === "serum" || p.step === "spot")).toBe(false);
    expect(r.notes).toContainEqual({ kind: "targeted_over_budget", concern: "acne_prone" });
  });

  it("returns over_budget with the cheapest basics and the real total", () => {
    const r = buildRoutine(profile({ budgetPaise: 30000 }), catalog(), OPTS);
    expect(r.status).toBe("over_budget");
    expect(r.totalPaise).toBe(45000); // 100 + 150 + 200
    expect(r.moneyLeftPaise).toBe(-15000);
    expect(r.picks).toHaveLength(3);
  });

  it("filters products unsuitable for sensitive skin and prefers fragrance-free", () => {
    const offers = [
      ...catalog(),
      offer(
        {
          step: "cleanser",
          name: "Harsh cleanser",
          unsuitableFor: ["sensitive"],
          concerns: ["acne_prone", "oil_control"],
        },
        90,
      ),
    ];
    const r = buildRoutine(profile({ sensitive: true, concerns: [] }), offers, OPTS);
    expect(r.picks.map((p) => p.productName)).not.toContain("Harsh cleanser");
    const m = r.picks.find((p) => p.step === "moisturiser");
    expect(m?.productName).toBe("Gentle moisturiser");
    expect(m?.reasons).toContainEqual({ kind: "fragrance_free" });
  });

  it("filters by skin type", () => {
    const offers = [
      ...catalog(),
      offer(
        {
          step: "cleanser",
          name: "Dry-only cleanser",
          skinTypes: ["dry"],
          concerns: ["acne_prone"],
        },
        50,
      ),
    ];
    const r = buildRoutine(profile(), offers, OPTS);
    expect(r.picks.map((p) => p.productName)).not.toContain("Dry-only cleanser");
  });

  it("dermatologist answers block the targeted product but keep the basics", () => {
    const r = buildRoutine(profile({ dermFlags: ["painful_lumps"] }), catalog(), OPTS);
    expect(r.seeDermatologist).toBe(true);
    expect(r.status).toBe("ok");
    expect(r.picks.map((p) => p.step)).toEqual(["cleanser", "moisturiser", "sunscreen"]);
    expect(r.notes).toContainEqual({ kind: "targeted_blocked" });
    // Blocked concern doesn't appear as a reason anywhere.
    for (const p of r.picks) {
      expect(p.reasons).not.toContainEqual({ kind: "concern", concern: "acne_prone" });
    }
  });

  it("a concern-specific flag still allows a targeted product for another concern", () => {
    const r = buildRoutine(
      profile({ concerns: ["acne_prone", "dark_spots"], dermFlags: ["painful_lumps"] }),
      catalog(),
      OPTS,
    );
    expect(r.targetConcern).toBe("dark_spots");
  });

  it.each(["sudden_changes", "broken_skin"] as const)(
    "%s blocks every targeted product",
    (flag) => {
      const r = buildRoutine(
        profile({ concerns: ["acne_prone", "dark_spots"], dermFlags: [flag] }),
        catalog(),
        OPTS,
      );
      expect(r.picks.some((p) => p.step === "serum" || p.step === "spot")).toBe(false);
      expect(r.targetConcern).toBeNull();
    },
  );

  it("excludes stale offers", () => {
    const offers = [
      ...catalog(),
      offer({ step: "cleanser", name: "Stale cleanser", concerns: ["acne_prone"] }, 10, {
        checkedAt: new Date("2026-11-01T00:00:00+05:30"),
      }),
    ];
    const r = buildRoutine(profile(), offers, OPTS);
    expect(r.picks.map((p) => p.productName)).not.toContain("Stale cleanser");
  });

  it("never shows prescription products", () => {
    const offers = [
      ...catalog(),
      offer({ step: "serum", name: "Rx serum", isPrescription: true, concerns: ["acne_prone"] }, 1),
    ];
    const r = buildRoutine(profile(), offers, OPTS);
    expect(r.picks.map((p) => p.productName)).not.toContain("Rx serum");
  });

  it("excludes out-of-stock offers and sunscreen under SPF 30", () => {
    const offers = [
      ...catalog(),
      offer({ step: "sunscreen", name: "Low SPF", spf: 15 }, 10),
      offer({ step: "cleanser", name: "Out of stock", concerns: ["acne_prone"] }, 10, {
        inStock: false,
      }),
    ];
    const names = buildRoutine(profile(), offers, OPTS).picks.map((p) => p.productName);
    expect(names).not.toContain("Low SPF");
    expect(names).not.toContain("Out of stock");
  });

  it("reports unavailable when a basic step has no fresh offer", () => {
    const offers = catalog().filter((o) => o.product.step !== "sunscreen");
    const r = buildRoutine(profile(), offers, OPTS);
    expect(r.status).toBe("unavailable");
    expect(r.missingSteps).toEqual(["sunscreen"]);
    expect(r.picks).toEqual([]);
  });

  it("is deterministic: same input gives the same output, regardless of input order", () => {
    const offers = catalog();
    const a = buildRoutine(profile(), offers, OPTS);
    const b = buildRoutine(profile(), [...offers].reverse(), OPTS);
    expect(b).toEqual(a);
  });

  it("uses the affiliate URL when present", () => {
    const offers = catalog().map((o) =>
      o.product.step === "sunscreen" ? { ...o, affiliateUrl: "https://aff.example.test/x" } : o,
    );
    const s = buildRoutine(profile(), offers, OPTS).picks.find((p) => p.step === "sunscreen");
    expect(s?.url).toBe("https://aff.example.test/x");
    expect(s?.isAffiliate).toBe(true);
  });

  it("rejects a non-positive budget", () => {
    expect(() => buildRoutine(profile({ budgetPaise: 0 }), catalog(), OPTS)).toThrow(RangeError);
  });
});

describe("isFresh", () => {
  it("is fresh up to the stale limit", () => {
    const now = new Date("2026-12-27T00:00:00+05:30");
    expect(isFresh(new Date("2026-12-13T00:00:00+05:30"), now, 14)).toBe(true);
    expect(isFresh(new Date("2026-12-12T23:59:00+05:30"), now, 14)).toBe(false);
    expect(isFresh(new Date("2027-01-10T00:00:00+05:30"), now, 14)).toBe(false);
  });
});

describe("evaluateDerm", () => {
  it("no flags means no dermatologist message", () => {
    expect(evaluateDerm([]).seeDermatologist).toBe(false);
  });
  it("changing spot blocks dark spot products only", () => {
    const d = evaluateDerm(["changing_spot"]);
    expect(d.seeDermatologist).toBe(true);
    expect([...d.blockedConcerns]).toEqual(["dark_spots"]);
    expect(d.blockAllTargeted).toBe(false);
  });
  it("broken skin forces gentle picks", () => {
    expect(evaluateDerm(["broken_skin"]).forceGentle).toBe(true);
  });
});

describe("buildSchedule", () => {
  it("puts sunscreen in the morning and spot products at night", () => {
    const offers = catalog();
    const r = buildRoutine(profile({ budgetPaise: 100000 }), offers, OPTS);
    const s = buildSchedule(r.picks);
    expect(s.morning.map((p) => p.step)).toEqual(["cleanser", "serum", "moisturiser", "sunscreen"]);
    expect(s.night.map((p) => p.step)).toEqual(["cleanser", "serum", "moisturiser"]);
  });
});

describe("comparing sellers", () => {
  // Same product (same product id) at three stores.
  function multiStore() {
    const base = catalog().filter((o) => o.product.step !== "cleanser");
    const product = {
      id: 9001,
      brand: "Brand",
      name: "Multi-store cleanser",
      step: "cleanser" as const,
      sizeValue: 100,
      sizeUnit: "ml" as const,
      skinTypes: ["oily", "dry", "combination", "normal"] as const,
      concerns: ["acne_prone"] as const,
      unsuitableFor: [] as const,
      keyIngredients: [] as const,
      fragranceFree: false,
      spf: null,
      isPrescription: false,
    };
    const at = (id: number, storeId: number, storeName: string, rupees: number, extra = {}) => ({
      id,
      storeId,
      storeName,
      pricePaise: rupees * 100,
      mrpPaise: 30000,
      url: `https://example.test/${id}`,
      affiliateUrl: null,
      inStock: true,
      checkedAt: new Date("2026-12-13T00:00:00+05:30"),
      product,
      ...extra,
    });
    return [
      ...base,
      at(801, 11, "Store B", 240),
      at(802, 12, "Store A", 199),
      at(803, 13, "Store C", 260),
      at(804, 14, "Store D", 150, { inStock: false }),
      at(805, 15, "Store E", 120, { checkedAt: new Date("2026-10-01T00:00:00+05:30") }),
    ];
  }

  it("picks the cheapest in-stock, fresh seller and lists all sellers cheapest first", () => {
    const r = buildRoutine(profile(), multiStore(), OPTS);
    const c = r.picks.find((p) => p.step === "cleanser");
    expect(c?.storeName).toBe("Store A");
    expect(c?.pricePaise).toBe(19900);
    expect(c?.sellers?.map((s) => [s.storeName, s.pricePaise])).toEqual([
      ["Store A", 19900],
      ["Store B", 24000],
      ["Store C", 26000],
    ]);
  });

  it("'only shop from' keeps to the chosen stores", () => {
    const r = buildRoutine(profile({ allowedStoreIds: [11, 13, 1] }), multiStore(), OPTS);
    const c = r.picks.find((p) => p.step === "cleanser");
    expect(c?.storeName).toBe("Store B");
    expect(c?.sellers?.map((s) => s.storeName)).toEqual(["Store B", "Store C"]);
  });

  it("an empty store filter means any store", () => {
    const r = buildRoutine(profile({ allowedStoreIds: [] }), multiStore(), OPTS);
    expect(r.picks.find((p) => p.step === "cleanser")?.storeName).toBe("Store A");
  });
});
