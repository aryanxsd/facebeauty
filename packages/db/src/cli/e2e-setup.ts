// Test-only: prepares a throwaway database for Playwright.
// Creates the database if needed, migrates, empties every table, and imports the seed catalog plus
// test fixtures. Seed prices are re-dated to "now" here ONLY so tests don't break once the real
// prices go stale; rows marked checked_by=e2e-stale keep their old date to prove stale offers are hidden.
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";
import { createDb } from "../client";
import { isLocalDatabaseUrl } from "../env";
import { parseOfferCsv } from "../catalog/manual-csv";
import { upsertOfferInputs } from "../catalog/repository";

const root = (p: string) => fileURLToPath(new URL(`../../../../${p}`, import.meta.url));

async function main() {
  const url = process.env.E2E_DATABASE_URL;
  if (!url) throw new Error("E2E_DATABASE_URL is required");
  if (!isLocalDatabaseUrl(url)) throw new Error("e2e setup only runs against a local database");
  const dbName = new URL(url).pathname.slice(1);
  if (!/_e2e$/.test(dbName)) throw new Error("e2e database name must end with _e2e");

  const adminUrl = new URL(url);
  adminUrl.pathname = "/postgres";
  const admin = postgres(adminUrl.toString(), { max: 1 });
  try {
    const exists = await admin`select 1 from pg_database where datname = ${dbName}`;
    if (exists.length === 0) await admin.unsafe(`create database "${dbName}"`);
  } finally {
    await admin.end();
  }

  const { db, close } = createDb(url);
  try {
    await migrate(db, { migrationsFolder: root("packages/db/drizzle") });
    await db.execute(
      sql`truncate events, leads, routine_requests, external_conversions, offers, products, brands, stores restart identity cascade`,
    );
    const now = new Date();
    const inputs = [
      ...parseOfferCsv(await readFile(root("data/catalog.seed.csv"), "utf8")),
      ...parseOfferCsv(await readFile(root("data/fixtures/e2e-extra.csv"), "utf8")),
    ].map((i) =>
      i.offer.checkedBy === "e2e-stale" ? i : { ...i, offer: { ...i.offer, checkedAt: now } },
    );
    const summary = await upsertOfferInputs(db, inputs);
    console.log(`e2e database ready: ${summary.offers} offers`);
  } finally {
    await close();
  }
}

main().catch((err: unknown) => {
  console.error(err);
  process.exit(1);
});
