import type { Concern, SizeUnit, SkinType, Step, UnsuitableFor } from "./types";

/** A product as the engine sees it. */
export interface CatalogProduct {
  id: number;
  brand: string;
  name: string;
  step: Step;
  sizeValue: number;
  sizeUnit: SizeUnit;
  skinTypes: readonly SkinType[];
  concerns: readonly Concern[];
  unsuitableFor: readonly UnsuitableFor[];
  keyIngredients: readonly string[];
  fragranceFree: boolean;
  spf: number | null;
  isPrescription: boolean;
  /** Path under the site's /products/ folder, or null for a placeholder. */
  imagePath?: string | null;
  imageCredit?: string | null;
}

/** One store's price for one product. */
export interface CatalogOffer {
  id: number;
  product: CatalogProduct;
  storeId: number;
  storeName: string;
  pricePaise: number;
  mrpPaise: number | null;
  url: string;
  affiliateUrl: string | null;
  inStock: boolean;
  checkedAt: Date;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Hard rule 6: an offer is fresh if its price was checked within `staleDays` of `now`.
 * Dates more than a day in the future are treated as invalid (not fresh).
 */
export function isFresh(checkedAt: Date, now: Date, staleDays: number): boolean {
  const age = now.getTime() - checkedAt.getTime();
  return age <= staleDays * DAY_MS && age >= -DAY_MS;
}
