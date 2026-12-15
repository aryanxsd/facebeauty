CREATE TYPE "public"."concern" AS ENUM('acne_prone', 'dark_spots', 'dullness', 'dark_circles', 'sensitivity', 'oil_control', 'dryness');--> statement-breakpoint
CREATE TYPE "public"."event_name" AS ENUM('start', 'photo_used', 'photo_skipped', 'routine_shown', 'product_click', 'lead_saved');--> statement-breakpoint
CREATE TYPE "public"."lead_channel" AS ENUM('email', 'whatsapp');--> statement-breakpoint
CREATE TYPE "public"."size_unit" AS ENUM('ml', 'g');--> statement-breakpoint
CREATE TYPE "public"."skin_type" AS ENUM('oily', 'dry', 'combination', 'normal');--> statement-breakpoint
CREATE TYPE "public"."step" AS ENUM('cleanser', 'moisturiser', 'sunscreen', 'serum', 'spot');--> statement-breakpoint
CREATE TYPE "public"."unsuitable_for" AS ENUM('sensitive');--> statement-breakpoint
CREATE TABLE "brands" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "brands_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"name" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"ts" timestamp with time zone DEFAULT now() NOT NULL,
	"name" "event_name" NOT NULL,
	"session_id" text NOT NULL,
	"routine_request_id" uuid,
	"offer_id" integer,
	"src" text
);
--> statement-breakpoint
CREATE TABLE "external_conversions" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "external_conversions_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"network" text NOT NULL,
	"order_ref" text NOT NULL,
	"offer_id" integer,
	"amount_paise" integer NOT NULL,
	"commission_paise" integer NOT NULL,
	"reported_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "leads" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"routine_request_id" uuid,
	"channel" "lead_channel" NOT NULL,
	"contact" text NOT NULL,
	"consent_text_version" text NOT NULL,
	"consent_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "offers" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "offers_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"product_id" integer NOT NULL,
	"store_id" integer NOT NULL,
	"price_paise" integer NOT NULL,
	"mrp_paise" integer,
	"url" text NOT NULL,
	"affiliate_url" text,
	"in_stock" boolean DEFAULT true NOT NULL,
	"checked_at" timestamp with time zone NOT NULL,
	"source" text NOT NULL,
	"checked_by" text NOT NULL,
	CONSTRAINT "offers_price_nonneg" CHECK ("offers"."price_paise" >= 0),
	CONSTRAINT "offers_mrp_gte_price" CHECK ("offers"."mrp_paise" IS NULL OR "offers"."mrp_paise" >= "offers"."price_paise"),
	CONSTRAINT "offers_source_format" CHECK ("offers"."source" = 'manual' OR "offers"."source" LIKE 'feed:%')
);
--> statement-breakpoint
CREATE TABLE "products" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "products_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"brand_id" integer NOT NULL,
	"name" text NOT NULL,
	"step" "step" NOT NULL,
	"size_value" numeric(10, 2) NOT NULL,
	"size_unit" "size_unit" NOT NULL,
	"skin_types" "skin_type"[] DEFAULT '{}' NOT NULL,
	"concerns" "concern"[] DEFAULT '{}' NOT NULL,
	"unsuitable_for" "unsuitable_for"[] DEFAULT '{}' NOT NULL,
	"key_ingredients" text[] DEFAULT '{}' NOT NULL,
	"fragrance_free" boolean DEFAULT false NOT NULL,
	"spf" integer,
	"is_prescription" boolean DEFAULT false NOT NULL,
	"notes" text,
	CONSTRAINT "products_size_positive" CHECK ("products"."size_value" > 0),
	CONSTRAINT "products_spf_range" CHECK ("products"."spf" IS NULL OR ("products"."spf" > 0 AND "products"."spf" <= 100))
);
--> statement-breakpoint
CREATE TABLE "routine_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"skin_type" "skin_type" NOT NULL,
	"concerns" "concern"[] DEFAULT '{}' NOT NULL,
	"sensitive" boolean NOT NULL,
	"budget_paise" integer NOT NULL,
	"used_photo" boolean DEFAULT false NOT NULL,
	"result" jsonb NOT NULL,
	"src" text,
	CONSTRAINT "routine_requests_budget_positive" CHECK ("routine_requests"."budget_paise" > 0)
);
--> statement-breakpoint
CREATE TABLE "stores" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "stores_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"name" text NOT NULL,
	"domain" text NOT NULL,
	"affiliate_program" text,
	"terms_note" text,
	"active" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
ALTER TABLE "events" ADD CONSTRAINT "events_routine_request_id_routine_requests_id_fk" FOREIGN KEY ("routine_request_id") REFERENCES "public"."routine_requests"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "events" ADD CONSTRAINT "events_offer_id_offers_id_fk" FOREIGN KEY ("offer_id") REFERENCES "public"."offers"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "external_conversions" ADD CONSTRAINT "external_conversions_offer_id_offers_id_fk" FOREIGN KEY ("offer_id") REFERENCES "public"."offers"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "leads" ADD CONSTRAINT "leads_routine_request_id_routine_requests_id_fk" FOREIGN KEY ("routine_request_id") REFERENCES "public"."routine_requests"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "offers" ADD CONSTRAINT "offers_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "offers" ADD CONSTRAINT "offers_store_id_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."stores"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_brand_id_brands_id_fk" FOREIGN KEY ("brand_id") REFERENCES "public"."brands"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "brands_name_uq" ON "brands" USING btree ("name");--> statement-breakpoint
CREATE INDEX "events_ts_name_idx" ON "events" USING btree ("ts","name");--> statement-breakpoint
CREATE INDEX "events_src_idx" ON "events" USING btree ("src");--> statement-breakpoint
CREATE UNIQUE INDEX "external_conversions_network_order_uq" ON "external_conversions" USING btree ("network","order_ref");--> statement-breakpoint
CREATE INDEX "external_conversions_reported_at_idx" ON "external_conversions" USING btree ("reported_at");--> statement-breakpoint
CREATE INDEX "leads_consent_at_idx" ON "leads" USING btree ("consent_at");--> statement-breakpoint
CREATE UNIQUE INDEX "offers_product_store_uq" ON "offers" USING btree ("product_id","store_id");--> statement-breakpoint
CREATE INDEX "offers_checked_at_idx" ON "offers" USING btree ("checked_at");--> statement-breakpoint
CREATE UNIQUE INDEX "products_identity_uq" ON "products" USING btree ("brand_id","name","size_value","size_unit");--> statement-breakpoint
CREATE INDEX "routine_requests_created_at_idx" ON "routine_requests" USING btree ("created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "stores_domain_uq" ON "stores" USING btree ("domain");