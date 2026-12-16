import { isFresh, type CatalogOffer } from "./catalog";
import { evaluateDerm, type DermFlag } from "./derm";
import {
  BASIC_STEPS,
  MIN_SPF,
  TARGETED_STEPS,
  type Concern,
  type Paise,
  type SizeUnit,
  type SkinType,
  type Step,
} from "./types";

// The budget engine: pure and deterministic. Same input → same output.

export interface Profile {
  skinType: SkinType;
  /** Ranked, most important first. Only the first three affect scoring. */
  concerns: readonly Concern[];
  sensitive: boolean;
  budgetPaise: Paise;
  dermFlags: readonly DermFlag[];
  preferredStoreIds?: readonly number[];
  /** If set and non-empty, only offers from these stores are used ("only shop from…"). */
  allowedStoreIds?: readonly number[];
}

export interface EngineOptions {
  now: Date;
  staleDays: number;
  /** Candidates kept per step before the exhaustive search. */
  topN?: number;
}

export type Reason =
  | { kind: "skin_type"; skinType: SkinType }
  | { kind: "concern"; concern: Concern }
  | { kind: "fragrance_free" }
  | { kind: "spf"; spf: number }
  | { kind: "preferred_store" };

/** One store's price for a picked product, for the "compare sellers" list. */
export interface SellerOffer {
  offerId: number;
  storeName: string;
  pricePaise: Paise;
  mrpPaise: Paise | null;
  isAffiliate: boolean;
  checkedAt: string;
}

export interface RoutinePick {
  step: Step;
  offerId: number;
  productId: number;
  brand: string;
  productName: string;
  sizeValue: number;
  sizeUnit: SizeUnit;
  storeName: string;
  pricePaise: Paise;
  mrpPaise: Paise | null;
  /** Where the link goes: affiliate URL if present, otherwise the source page. */
  url: string;
  isAffiliate: boolean;
  /** ISO date-time the price was checked. */
  checkedAt: string;
  /** Optional product photo (older saved routines don't have it). */
  imagePath?: string | null;
  imageCredit?: string | null;
  /**
   * Every suitable, fresh, in-stock seller of this exact product (same size), cheapest first.
   * Includes the picked offer. Older saved routines don't have it.
   */
  sellers?: SellerOffer[];
  reasons: Reason[];
}

export type RoutineStatus = "ok" | "over_budget" | "unavailable";

export type ResultNote =
  | { kind: "targeted_blocked" }
  | { kind: "targeted_over_budget"; concern: Concern }
  | { kind: "no_targeted_product"; concern: Concern };

export interface RoutineResult {
  status: RoutineStatus;
  picks: RoutinePick[];
  totalPaise: Paise;
  budgetPaise: Paise;
  /** Budget minus total. Negative only when status is "over_budget". */
  moneyLeftPaise: Paise;
  targetConcern: Concern | null;
  seeDermatologist: boolean;
  dermFlags: DermFlag[];
  missingSteps: Step[];
  notes: ResultNote[];
}

const CONCERN_WEIGHTS = [3, 2, 1] as const;
const FRAGRANCE_FREE_BONUS = 2;
const PREFERRED_STORE_BONUS = 1;
const DEFAULT_TOP_N = 6;

interface Candidate {
  offer: CatalogOffer;
  fit: number;
  unitPrice: number;
  reasons: Reason[];
}

interface Context {
  profile: Profile;
  gentle: boolean;
  scoredConcerns: readonly Concern[];
}

/** Hard filters: suitable, not prescription, fresh, in stock, sane price. */
export function isSuitableOffer(
  offer: CatalogOffer,
  profile: Profile,
  gentle: boolean,
  opts: EngineOptions,
): boolean {
  const p = offer.product;
  if (p.isPrescription) return false;
  if (profile.allowedStoreIds?.length && !profile.allowedStoreIds.includes(offer.storeId))
    return false;
  if (!offer.inStock) return false;
  if (!isFresh(offer.checkedAt, opts.now, opts.staleDays)) return false;
  if (!Number.isInteger(offer.pricePaise) || offer.pricePaise <= 0) return false;
  if (!p.skinTypes.includes(profile.skinType)) return false;
  if ((profile.sensitive || gentle) && p.unsuitableFor.includes("sensitive")) return false;
  if (p.step === "sunscreen" && (p.spf === null || p.spf < MIN_SPF)) return false;
  return true;
}

function score(offer: CatalogOffer, ctx: Context): Candidate {
  const p = offer.product;
  const reasons: Reason[] = [{ kind: "skin_type", skinType: ctx.profile.skinType }];
  let fit = 0;
  ctx.scoredConcerns.forEach((concern, rank) => {
    const weight = CONCERN_WEIGHTS[rank] ?? 0;
    if (weight > 0 && p.concerns.includes(concern)) {
      fit += weight;
      reasons.push({ kind: "concern", concern });
    }
  });
  if ((ctx.profile.sensitive || ctx.gentle) && p.fragranceFree) {
    fit += FRAGRANCE_FREE_BONUS;
    reasons.push({ kind: "fragrance_free" });
  }
  if (ctx.profile.preferredStoreIds?.includes(offer.storeId)) {
    fit += PREFERRED_STORE_BONUS;
    reasons.push({ kind: "preferred_store" });
  }
  if (p.step === "sunscreen" && p.spf !== null) reasons.push({ kind: "spf", spf: p.spf });
  return { offer, fit, unitPrice: offer.pricePaise / p.sizeValue, reasons };
}

function compareCandidates(a: Candidate, b: Candidate): number {
  return b.fit - a.fit || a.unitPrice - b.unitPrice || a.offer.id - b.offer.id;
}

/** Best candidates for a step: one offer per product, top N by fit then price per ml/g. */
function topCandidates(cands: Candidate[], n: number): Candidate[] {
  const sorted = [...cands].sort(compareCandidates);
  const seen = new Set<number>();
  const out: Candidate[] = [];
  for (const c of sorted) {
    if (seen.has(c.offer.product.id)) continue;
    seen.add(c.offer.product.id);
    out.push(c);
    if (out.length >= n) break;
  }
  return out;
}

interface Combo {
  items: Candidate[];
  total: number;
  basicFit: number;
  targetedFit: number;
  hasTargeted: boolean;
  unitSum: number;
  idKey: string;
}

function makeCombo(basics: Candidate[], targeted: Candidate | null): Combo {
  const items = targeted ? [...basics, targeted] : basics;
  return {
    items,
    total: items.reduce((s, c) => s + c.offer.pricePaise, 0),
    basicFit: basics.reduce((s, c) => s + c.fit, 0),
    targetedFit: targeted?.fit ?? 0,
    hasTargeted: targeted !== null,
    unitSum: items.reduce((s, c) => s + c.unitPrice, 0),
    idKey: items.map((c) => String(c.offer.id).padStart(10, "0")).join(","),
  };
}

/**
 * Within budget: best basic fit first, then add the targeted product if it still fits, then
 * better value (lower price per ml/g), then a stable id order.
 */
function betterWithinBudget(a: Combo, b: Combo): boolean {
  if (a.basicFit !== b.basicFit) return a.basicFit > b.basicFit;
  if (a.hasTargeted !== b.hasTargeted) return a.hasTargeted;
  if (a.targetedFit !== b.targetedFit) return a.targetedFit > b.targetedFit;
  if (a.unitSum !== b.unitSum) return a.unitSum < b.unitSum;
  return a.idKey < b.idKey;
}

/** Over budget fallback: cheapest suitable basic set, then best fit, then stable id order. */
function betterCheapest(a: Combo, b: Combo): boolean {
  if (a.total !== b.total) return a.total < b.total;
  if (a.basicFit !== b.basicFit) return a.basicFit > b.basicFit;
  return a.idKey < b.idKey;
}

function toSeller(o: CatalogOffer): SellerOffer {
  return {
    offerId: o.id,
    storeName: o.storeName,
    pricePaise: o.pricePaise,
    mrpPaise: o.mrpPaise,
    isAffiliate: o.affiliateUrl !== null,
    checkedAt: o.checkedAt.toISOString(),
  };
}

/** All sellers per product id, cheapest first (ties: store name, then offer id). */
function sellersByProduct(cands: readonly Candidate[]): Map<number, SellerOffer[]> {
  const map = new Map<number, CatalogOffer[]>();
  for (const c of cands) {
    const list = map.get(c.offer.product.id) ?? [];
    list.push(c.offer);
    map.set(c.offer.product.id, list);
  }
  const out = new Map<number, SellerOffer[]>();
  for (const [id, list] of map) {
    out.set(
      id,
      [...list]
        .sort(
          (a, b) =>
            a.pricePaise - b.pricePaise || a.storeName.localeCompare(b.storeName) || a.id - b.id,
        )
        .map(toSeller),
    );
  }
  return out;
}

function toPick(c: Candidate, sellers?: Map<number, SellerOffer[]>): RoutinePick {
  const { offer } = c;
  return {
    step: offer.product.step,
    offerId: offer.id,
    productId: offer.product.id,
    brand: offer.product.brand,
    productName: offer.product.name,
    sizeValue: offer.product.sizeValue,
    sizeUnit: offer.product.sizeUnit,
    storeName: offer.storeName,
    pricePaise: offer.pricePaise,
    mrpPaise: offer.mrpPaise,
    url: offer.affiliateUrl ?? offer.url,
    isAffiliate: offer.affiliateUrl !== null,
    checkedAt: offer.checkedAt.toISOString(),
    imagePath: offer.product.imagePath ?? null,
    imageCredit: offer.product.imageCredit ?? null,
    sellers: sellers?.get(c.offer.product.id) ?? [toSeller(c.offer)],
    reasons: c.reasons,
  };
}

function* cartesian<T>(lists: readonly (readonly T[])[]): Generator<T[]> {
  if (lists.length === 0) {
    yield [];
    return;
  }
  const [head, ...rest] = lists;
  for (const item of head ?? []) {
    for (const tail of cartesian(rest)) yield [item, ...tail];
  }
}

export function buildRoutine(
  profile: Profile,
  offers: readonly CatalogOffer[],
  opts: EngineOptions,
): RoutineResult {
  if (!Number.isInteger(profile.budgetPaise) || profile.budgetPaise <= 0) {
    throw new RangeError("budgetPaise must be a positive integer");
  }
  const topN = opts.topN ?? DEFAULT_TOP_N;
  const derm = evaluateDerm(profile.dermFlags);
  const ctx: Context = {
    profile,
    gentle: derm.forceGentle,
    // Blocked concerns never drive scoring or reasons.
    scoredConcerns: profile.concerns.filter((c) => !derm.blockedConcerns.has(c)),
  };

  const suitable = offers
    .filter((o) => isSuitableOffer(o, profile, derm.forceGentle, opts))
    .map((o) => score(o, ctx));
  const sellers = sellersByProduct(suitable);

  const byStep = (step: Step) => suitable.filter((c) => c.offer.product.step === step);
  const basicLists = BASIC_STEPS.map((step) => topCandidates(byStep(step), topN));

  const base: Omit<RoutineResult, "status" | "picks" | "totalPaise" | "moneyLeftPaise"> = {
    budgetPaise: profile.budgetPaise,
    targetConcern: null,
    seeDermatologist: derm.seeDermatologist,
    dermFlags: [...profile.dermFlags],
    missingSteps: [],
    notes: [],
  };

  const missingSteps = BASIC_STEPS.filter((_, i) => (basicLists[i] ?? []).length === 0);
  if (missingSteps.length > 0) {
    return {
      ...base,
      status: "unavailable",
      picks: [],
      totalPaise: 0,
      moneyLeftPaise: profile.budgetPaise,
      missingSteps,
    };
  }

  // Targeted product: for the highest-ranked allowed concern that has a suitable product.
  const notes: ResultNote[] = [];
  let targetConcern: Concern | null = null;
  let targetedList: Candidate[] = [];
  const targetedPool = suitable.filter((c) =>
    (TARGETED_STEPS as readonly Step[]).includes(c.offer.product.step),
  );
  if (derm.blockAllTargeted) {
    if (profile.concerns.length > 0) notes.push({ kind: "targeted_blocked" });
  } else {
    if (ctx.scoredConcerns.length < profile.concerns.length)
      notes.push({ kind: "targeted_blocked" });
    for (const concern of ctx.scoredConcerns) {
      const matches = targetedPool.filter((c) => c.offer.product.concerns.includes(concern));
      if (matches.length > 0) {
        targetConcern = concern;
        // Lead with the concern this product is chosen for.
        targetedList = topCandidates(matches, topN).map((c) => ({
          ...c,
          reasons: [
            c.reasons[0] ?? { kind: "skin_type", skinType: profile.skinType },
            { kind: "concern", concern },
            ...c.reasons.slice(1).filter((r) => !(r.kind === "concern" && r.concern === concern)),
          ],
        }));
        break;
      }
    }
    const top = ctx.scoredConcerns[0];
    if (targetConcern === null && top !== undefined) {
      notes.push({ kind: "no_targeted_product", concern: top });
    }
  }

  let best: Combo | null = null;
  let cheapest: Combo | null = null;
  for (const basics of cartesian(basicLists)) {
    const basicCombo = makeCombo(basics, null);
    if (cheapest === null || betterCheapest(basicCombo, cheapest)) cheapest = basicCombo;
    if (basicCombo.total > profile.budgetPaise) continue;
    for (const t of [null, ...targetedList]) {
      const combo = t ? makeCombo(basics, t) : basicCombo;
      if (combo.total > profile.budgetPaise) continue;
      if (best === null || betterWithinBudget(combo, best)) best = combo;
    }
  }

  if (best === null) {
    // Hard rule 7: be honest. Show the cheapest suitable basics with the real total.
    // cheapest is always set here: every basic list is non-empty.
    const fallback = cheapest as Combo;
    return {
      ...base,
      status: "over_budget",
      picks: fallback.items.map((c) => toPick(c, sellers)),
      totalPaise: fallback.total,
      moneyLeftPaise: profile.budgetPaise - fallback.total,
      targetConcern: null,
      notes,
    };
  }

  if (targetConcern !== null && !best.hasTargeted) {
    notes.push({ kind: "targeted_over_budget", concern: targetConcern });
  }

  return {
    ...base,
    status: "ok",
    picks: best.items.map((c) => toPick(c, sellers)),
    totalPaise: best.total,
    moneyLeftPaise: profile.budgetPaise - best.total,
    targetConcern: best.hasTargeted ? targetConcern : null,
    notes,
  };
}
