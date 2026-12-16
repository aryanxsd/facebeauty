import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import {
  CONCERNS,
  EVENT_NAMES,
  LEAD_CHANNELS,
  SIZE_UNITS,
  SKIN_TYPES,
  STEPS,
  UNSUITABLE_FOR,
} from "@routinefit/core";

// Money is always integer paise. No image columns exist anywhere (hard rule 1).

export const stepEnum = pgEnum("step", STEPS);
export const skinTypeEnum = pgEnum("skin_type", SKIN_TYPES);
export const concernEnum = pgEnum("concern", CONCERNS);
export const unsuitableForEnum = pgEnum("unsuitable_for", UNSUITABLE_FOR);
export const sizeUnitEnum = pgEnum("size_unit", SIZE_UNITS);
export const eventNameEnum = pgEnum("event_name", EVENT_NAMES);
export const leadChannelEnum = pgEnum("lead_channel", LEAD_CHANNELS);

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

export const stores = pgTable(
  "stores",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    name: text("name").notNull(),
    domain: text("domain").notNull(),
    affiliateProgram: text("affiliate_program"),
    termsNote: text("terms_note"),
    active: boolean("active").notNull().default(true),
  },
  (t) => [uniqueIndex("stores_domain_uq").on(t.domain)],
);

export const brands = pgTable(
  "brands",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    name: text("name").notNull(),
  },
  (t) => [uniqueIndex("brands_name_uq").on(t.name)],
);

export const products = pgTable(
  "products",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    brandId: integer("brand_id")
      .notNull()
      .references(() => brands.id, { onDelete: "restrict" }),
    name: text("name").notNull(),
    step: stepEnum("step").notNull(),
    sizeValue: numeric("size_value", { precision: 10, scale: 2, mode: "number" }).notNull(),
    sizeUnit: sizeUnitEnum("size_unit").notNull(),
    skinTypes: skinTypeEnum("skin_types")
      .array()
      .notNull()
      .default(sql`'{}'`),
    concerns: concernEnum("concerns")
      .array()
      .notNull()
      .default(sql`'{}'`),
    unsuitableFor: unsuitableForEnum("unsuitable_for")
      .array()
      .notNull()
      .default(sql`'{}'`),
    keyIngredients: text("key_ingredients")
      .array()
      .notNull()
      .default(sql`'{}'`),
    fragranceFree: boolean("fragrance_free").notNull().default(false),
    spf: integer("spf"),
    // Hard rule 4: products with is_prescription = true are never shown.
    isPrescription: boolean("is_prescription").notNull().default(false),
    // Product photo served from our own /products/ folder. Only images we have the right to use
    // (our own photos, brand-supplied with permission, or affiliate-programme images under its terms).
    imagePath: text("image_path"),
    /** Where the image came from / who allowed it. Required when imagePath is set. */
    imageCredit: text("image_credit"),
    notes: text("notes"),
  },
  (t) => [
    uniqueIndex("products_identity_uq").on(t.brandId, t.name, t.sizeValue, t.sizeUnit),
    check("products_size_positive", sql`${t.sizeValue} > 0`),
    check("products_spf_range", sql`${t.spf} IS NULL OR (${t.spf} > 0 AND ${t.spf} <= 100)`),
  ],
);

export const offers = pgTable(
  "offers",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    productId: integer("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    storeId: integer("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "restrict" }),
    pricePaise: integer("price_paise").notNull(),
    mrpPaise: integer("mrp_paise"),
    url: text("url").notNull(),
    affiliateUrl: text("affiliate_url"),
    inStock: boolean("in_stock").notNull().default(true),
    // Hard rule 6: every offer carries the date its price was checked.
    checkedAt: timestamp("checked_at", { withTimezone: true }).notNull(),
    // "manual" or "feed:<name>". Never a scraper (hard rule 5).
    source: text("source").notNull(),
    checkedBy: text("checked_by").notNull(),
  },
  (t) => [
    uniqueIndex("offers_product_store_uq").on(t.productId, t.storeId),
    index("offers_checked_at_idx").on(t.checkedAt),
    check("offers_price_nonneg", sql`${t.pricePaise} >= 0`),
    check("offers_mrp_gte_price", sql`${t.mrpPaise} IS NULL OR ${t.mrpPaise} >= ${t.pricePaise}`),
    check("offers_source_format", sql`${t.source} = 'manual' OR ${t.source} LIKE 'feed:%'`),
  ],
);

// No names, no images.
export const routineRequests = pgTable(
  "routine_requests",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    createdAt: createdAt(),
    skinType: skinTypeEnum("skin_type").notNull(),
    concerns: concernEnum("concerns")
      .array()
      .notNull()
      .default(sql`'{}'`),
    sensitive: boolean("sensitive").notNull(),
    budgetPaise: integer("budget_paise").notNull(),
    usedPhoto: boolean("used_photo").notNull().default(false),
    result: jsonb("result").notNull(),
    src: text("src"),
  },
  (t) => [
    index("routine_requests_created_at_idx").on(t.createdAt),
    check("routine_requests_budget_positive", sql`${t.budgetPaise} > 0`),
  ],
);

// Kept separate so a contact can be deleted on request without touching anything else.
export const leads = pgTable(
  "leads",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    routineRequestId: uuid("routine_request_id").references(() => routineRequests.id, {
      onDelete: "set null",
    }),
    channel: leadChannelEnum("channel").notNull(),
    contact: text("contact").notNull(),
    consentTextVersion: text("consent_text_version").notNull(),
    consentAt: timestamp("consent_at", { withTimezone: true }).notNull(),
  },
  (t) => [index("leads_consent_at_idx").on(t.consentAt)],
);

export const events = pgTable(
  "events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ts: timestamp("ts", { withTimezone: true }).notNull().defaultNow(),
    name: eventNameEnum("name").notNull(),
    sessionId: text("session_id").notNull(),
    routineRequestId: uuid("routine_request_id").references(() => routineRequests.id, {
      onDelete: "set null",
    }),
    offerId: integer("offer_id").references(() => offers.id, { onDelete: "set null" }),
    src: text("src"),
  },
  (t) => [index("events_ts_name_idx").on(t.ts, t.name), index("events_src_idx").on(t.src)],
);

// Imported from affiliate network reports by CSV. Purchases are never tracked on our site.
export const externalConversions = pgTable(
  "external_conversions",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    network: text("network").notNull(),
    orderRef: text("order_ref").notNull(),
    offerId: integer("offer_id").references(() => offers.id, { onDelete: "set null" }),
    amountPaise: integer("amount_paise").notNull(),
    commissionPaise: integer("commission_paise").notNull(),
    reportedAt: timestamp("reported_at", { withTimezone: true }).notNull(),
  },
  (t) => [
    uniqueIndex("external_conversions_network_order_uq").on(t.network, t.orderRef),
    index("external_conversions_reported_at_idx").on(t.reportedAt),
  ],
);
