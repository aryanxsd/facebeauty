import { z } from "zod";
import {
  CONCERNS,
  SIZE_UNITS,
  SKIN_TYPES,
  STEPS,
  UNSUITABLE_FOR,
  rupeesToPaise,
  type CatalogOffer,
} from "@routinefit/core";

// One offer row = one store's price for one product. Shared by every catalog source.

const list = <T extends readonly [string, ...string[]]>(values: T) =>
  z
    .string()
    .transform((s) =>
      s
        .split("|")
        .map((x) => x.trim())
        .filter(Boolean),
    )
    .pipe(z.array(z.enum(values)));

const yesNo = z
  .string()
  .transform((s) => s.trim().toLowerCase())
  .pipe(z.enum(["true", "false", "yes", "no", "1", "0"]))
  .transform((s) => s === "true" || s === "yes" || s === "1");

const rupees = z
  .string()
  .regex(/^\d+(\.\d{1,2})?$/, "price must be rupees, e.g. 189 or 189.50")
  .transform((s) => rupeesToPaise(Number(s)));

const optionalRupees = z
  .string()
  .transform((s) => (s.trim() === "" ? null : s))
  .pipe(rupees.nullable());

const httpsUrl = z
  .string()
  .url()
  .refine((u) => u.startsWith("https://"), "URL must start with https://");

/** Date only (YYYY-MM-DD, read as midnight India time) or a full ISO date-time. */
const checkedAt = z
  .string()
  .refine((s) => /^\d{4}-\d{2}-\d{2}(T.+)?$/.test(s), "checked_at must be YYYY-MM-DD or ISO")
  .transform((s) => new Date(s.length === 10 ? `${s}T00:00:00+05:30` : s))
  .refine((d) => !Number.isNaN(d.getTime()), "checked_at is not a valid date");

export const offerRowSchema = z
  .object({
    store_name: z.string().min(1),
    store_domain: z
      .string()
      .min(3)
      .regex(/^[a-z0-9.-]+\.[a-z]{2,}$/, "store_domain must be a bare domain like example.in"),
    brand: z.string().min(1),
    product_name: z.string().min(1),
    step: z.enum(STEPS),
    size_value: z.coerce.number().positive(),
    size_unit: z.enum(SIZE_UNITS),
    skin_types: list(SKIN_TYPES),
    concerns: list(CONCERNS),
    unsuitable_for: list(UNSUITABLE_FOR),
    key_ingredients: z.string().transform((s) =>
      s
        .split("|")
        .map((x) => x.trim())
        .filter(Boolean),
    ),
    fragrance_free: yesNo,
    spf: z
      .string()
      .transform((s) => (s.trim() === "" ? null : Number(s)))
      .pipe(z.number().int().min(1).max(100).nullable()),
    is_prescription: yesNo,
    price_inr: rupees,
    mrp_inr: optionalRupees,
    url: httpsUrl,
    affiliate_url: z
      .string()
      .transform((s) => (s.trim() === "" ? null : s))
      .pipe(httpsUrl.nullable()),
    in_stock: yesNo,
    checked_at: checkedAt,
    checked_by: z.string().min(1),
    notes: z.string(),
    // Optional columns: older CSVs without them still import.
    image: z
      .string()
      .optional()
      .transform((s) => (s?.trim() ? s.trim() : null))
      .pipe(
        z
          .string()
          .regex(
            /^\/products\/[a-z0-9][a-z0-9-]*\.(webp|jpg|jpeg|png)$/,
            "image must be a file in apps/web/public/products, e.g. /products/cetaphil-cleanser.webp",
          )
          .nullable(),
      ),
    image_credit: z
      .string()
      .optional()
      .transform((s) => (s?.trim() ? s.trim() : null)),
  })
  .superRefine((r, ctx) => {
    if (r.mrp_inr !== null && r.mrp_inr < r.price_inr) {
      ctx.addIssue({
        code: "custom",
        message: "mrp_inr is lower than price_inr",
        path: ["mrp_inr"],
      });
    }
    if (r.step === "sunscreen" && r.spf === null) {
      ctx.addIssue({ code: "custom", message: "sunscreen needs an spf", path: ["spf"] });
    }
    if (r.image !== null && r.image_credit === null) {
      ctx.addIssue({
        code: "custom",
        message: "image_credit is required with an image (who took it or allowed its use)",
        path: ["image_credit"],
      });
    }
    if (r.skin_types.length === 0) {
      ctx.addIssue({ code: "custom", message: "at least one skin type", path: ["skin_types"] });
    }
  });

export type OfferRow = z.infer<typeof offerRowSchema>;

/** Normalised offer as every source produces it. `source` is "manual" or "feed:<name>". */
export interface OfferInput {
  store: { name: string; domain: string };
  brand: string;
  product: {
    name: string;
    step: OfferRow["step"];
    sizeValue: number;
    sizeUnit: OfferRow["size_unit"];
    skinTypes: OfferRow["skin_types"];
    concerns: OfferRow["concerns"];
    unsuitableFor: OfferRow["unsuitable_for"];
    keyIngredients: string[];
    fragranceFree: boolean;
    spf: number | null;
    isPrescription: boolean;
    notes: string | null;
    imagePath: string | null;
    imageCredit: string | null;
  };
  offer: {
    pricePaise: number;
    mrpPaise: number | null;
    url: string;
    affiliateUrl: string | null;
    inStock: boolean;
    checkedAt: Date;
    checkedBy: string;
    source: string;
  };
}

export function rowToOfferInput(r: OfferRow, source: string): OfferInput {
  return {
    store: { name: r.store_name, domain: r.store_domain },
    brand: r.brand,
    product: {
      name: r.product_name,
      step: r.step,
      sizeValue: r.size_value,
      sizeUnit: r.size_unit,
      skinTypes: r.skin_types,
      concerns: r.concerns,
      unsuitableFor: r.unsuitable_for,
      keyIngredients: r.key_ingredients,
      fragranceFree: r.fragrance_free,
      spf: r.spf,
      isPrescription: r.is_prescription,
      notes: r.notes || null,
      imagePath: r.image,
      imageCredit: r.image_credit,
    },
    offer: {
      pricePaise: r.price_inr,
      mrpPaise: r.mrp_inr,
      url: r.url,
      affiliateUrl: r.affiliate_url,
      inStock: r.in_stock,
      checkedAt: r.checked_at,
      checkedBy: r.checked_by,
      source,
    },
  };
}

/** For tests and previews without a database: synthetic, stable ids by input order. */
export function offerInputsToCatalog(inputs: readonly OfferInput[]): CatalogOffer[] {
  const productIds = new Map<string, number>();
  const storeIds = new Map<string, number>();
  return inputs.map((inp, i) => {
    const pKey = `${inp.brand}|${inp.product.name}|${inp.product.sizeValue}|${inp.product.sizeUnit}`;
    if (!productIds.has(pKey)) productIds.set(pKey, productIds.size + 1);
    if (!storeIds.has(inp.store.domain)) storeIds.set(inp.store.domain, storeIds.size + 1);
    return {
      id: i + 1,
      storeId: storeIds.get(inp.store.domain) ?? 0,
      storeName: inp.store.name,
      pricePaise: inp.offer.pricePaise,
      mrpPaise: inp.offer.mrpPaise,
      url: inp.offer.url,
      affiliateUrl: inp.offer.affiliateUrl,
      inStock: inp.offer.inStock,
      checkedAt: inp.offer.checkedAt,
      product: {
        id: productIds.get(pKey) ?? 0,
        brand: inp.brand,
        name: inp.product.name,
        step: inp.product.step,
        sizeValue: inp.product.sizeValue,
        sizeUnit: inp.product.sizeUnit,
        skinTypes: inp.product.skinTypes,
        concerns: inp.product.concerns,
        unsuitableFor: inp.product.unsuitableFor,
        keyIngredients: inp.product.keyIngredients,
        fragranceFree: inp.product.fragranceFree,
        spf: inp.product.spf,
        isPrescription: inp.product.isPrescription,
        imagePath: inp.product.imagePath,
        imageCredit: inp.product.imageCredit,
      },
    };
  });
}
