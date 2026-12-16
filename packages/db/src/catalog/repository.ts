import { asc, eq, lt, sql } from "drizzle-orm";
import type { CatalogOffer } from "@routinefit/core";
import type { Db } from "../client";
import { brands, offers, products, stores } from "../schema";
import type { OfferInput } from "./offer-input";

export interface UpsertSummary {
  stores: number;
  brands: number;
  products: number;
  offers: number;
}

/** Upserts stores, brands, products and offers in one transaction: all or nothing. */
export async function upsertOfferInputs(
  db: Db,
  inputs: readonly OfferInput[],
): Promise<UpsertSummary> {
  return db.transaction(async (tx) => {
    const storeIds = new Map<string, number>();
    const brandIds = new Map<string, number>();
    const productIds = new Set<number>();
    let offerCount = 0;

    for (const inp of inputs) {
      let storeId = storeIds.get(inp.store.domain);
      if (storeId === undefined) {
        const [row] = await tx
          .insert(stores)
          .values({ name: inp.store.name, domain: inp.store.domain })
          .onConflictDoUpdate({ target: stores.domain, set: { name: inp.store.name } })
          .returning({ id: stores.id });
        if (!row) throw new Error(`store upsert failed: ${inp.store.domain}`);
        storeId = row.id;
        storeIds.set(inp.store.domain, storeId);
      }

      let brandId = brandIds.get(inp.brand);
      if (brandId === undefined) {
        const [row] = await tx
          .insert(brands)
          .values({ name: inp.brand })
          .onConflictDoUpdate({ target: brands.name, set: { name: inp.brand } })
          .returning({ id: brands.id });
        if (!row) throw new Error(`brand upsert failed: ${inp.brand}`);
        brandId = row.id;
        brandIds.set(inp.brand, brandId);
      }

      const p = inp.product;
      const productValues = {
        brandId,
        name: p.name,
        step: p.step,
        sizeValue: p.sizeValue,
        sizeUnit: p.sizeUnit,
        skinTypes: [...p.skinTypes],
        concerns: [...p.concerns],
        unsuitableFor: [...p.unsuitableFor],
        keyIngredients: p.keyIngredients,
        fragranceFree: p.fragranceFree,
        spf: p.spf,
        isPrescription: p.isPrescription,
        notes: p.notes,
        imagePath: p.imagePath,
        imageCredit: p.imageCredit,
      };
      const [prod] = await tx
        .insert(products)
        .values(productValues)
        .onConflictDoUpdate({
          target: [products.brandId, products.name, products.sizeValue, products.sizeUnit],
          set: productValues,
        })
        .returning({ id: products.id });
      if (!prod) throw new Error(`product upsert failed: ${p.name}`);
      productIds.add(prod.id);

      const offerValues = { productId: prod.id, storeId, ...inp.offer };
      await tx
        .insert(offers)
        .values(offerValues)
        .onConflictDoUpdate({ target: [offers.productId, offers.storeId], set: offerValues });
      offerCount++;
    }

    return {
      stores: storeIds.size,
      brands: brandIds.size,
      products: productIds.size,
      offers: offerCount,
    };
  });
}

const offerSelection = {
  id: offers.id,
  pricePaise: offers.pricePaise,
  mrpPaise: offers.mrpPaise,
  url: offers.url,
  affiliateUrl: offers.affiliateUrl,
  inStock: offers.inStock,
  checkedAt: offers.checkedAt,
  storeId: stores.id,
  storeName: stores.name,
  productId: products.id,
  productName: products.name,
  step: products.step,
  sizeValue: products.sizeValue,
  sizeUnit: products.sizeUnit,
  skinTypes: products.skinTypes,
  concerns: products.concerns,
  unsuitableFor: products.unsuitableFor,
  keyIngredients: products.keyIngredients,
  fragranceFree: products.fragranceFree,
  spf: products.spf,
  isPrescription: products.isPrescription,
  imagePath: products.imagePath,
  imageCredit: products.imageCredit,
  brand: brands.name,
};

/**
 * All offers from active stores, as the engine's input. Freshness, stock and prescription filtering
 * happen in the engine so the rules live (and are tested) in one place.
 */
export async function loadCatalogOffers(db: Db): Promise<CatalogOffer[]> {
  const rows = await db
    .select(offerSelection)
    .from(offers)
    .innerJoin(products, eq(offers.productId, products.id))
    .innerJoin(brands, eq(products.brandId, brands.id))
    .innerJoin(stores, eq(offers.storeId, stores.id))
    .where(eq(stores.active, true))
    .orderBy(asc(offers.id));

  return rows.map((r) => ({
    id: r.id,
    storeId: r.storeId,
    storeName: r.storeName,
    pricePaise: r.pricePaise,
    mrpPaise: r.mrpPaise,
    url: r.url,
    affiliateUrl: r.affiliateUrl,
    inStock: r.inStock,
    checkedAt: r.checkedAt,
    product: {
      id: r.productId,
      brand: r.brand,
      name: r.productName,
      step: r.step,
      sizeValue: r.sizeValue,
      sizeUnit: r.sizeUnit,
      skinTypes: r.skinTypes,
      concerns: r.concerns,
      unsuitableFor: r.unsuitableFor,
      keyIngredients: r.keyIngredients,
      fragranceFree: r.fragranceFree,
      spf: r.spf,
      isPrescription: r.isPrescription,
      imagePath: r.imagePath,
      imageCredit: r.imageCredit,
    },
  }));
}

export interface StaleOfferRow {
  offerId: number;
  brand: string;
  product: string;
  store: string;
  pricePaise: number;
  checkedAt: Date;
  ageDays: number;
}

/** Offers whose price check is older than the stale limit (hard rule 6). */
export async function loadStaleOffers(
  db: Db,
  now: Date,
  staleDays: number,
): Promise<StaleOfferRow[]> {
  const cutoff = new Date(now.getTime() - staleDays * 24 * 60 * 60 * 1000);
  const rows = await db
    .select({
      offerId: offers.id,
      brand: brands.name,
      product: sql<string>`${products.name} || ' ' || ${products.sizeValue}::float8::text || ' ' || ${products.sizeUnit}::text`,
      store: stores.name,
      pricePaise: offers.pricePaise,
      checkedAt: offers.checkedAt,
    })
    .from(offers)
    .innerJoin(products, eq(offers.productId, products.id))
    .innerJoin(brands, eq(products.brandId, brands.id))
    .innerJoin(stores, eq(offers.storeId, stores.id))
    .where(lt(offers.checkedAt, cutoff))
    .orderBy(asc(offers.checkedAt), asc(offers.id));
  return rows.map((r) => ({
    ...r,
    ageDays: Math.floor((now.getTime() - r.checkedAt.getTime()) / (24 * 60 * 60 * 1000)),
  }));
}

/** Active stores that have at least one offer, for the "only shop from" filter. */
export async function loadActiveStores(db: Db): Promise<{ id: number; name: string }[]> {
  return db
    .selectDistinct({ id: stores.id, name: stores.name })
    .from(stores)
    .innerJoin(offers, eq(offers.storeId, stores.id))
    .where(eq(stores.active, true))
    .orderBy(asc(stores.name));
}
