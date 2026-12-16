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
import { parseConversionsCsv, upsertConversions } from "../conversions";
import { events } from "../schema";
import type { EventName } from "@routinefit/core";

/**
 * Known stats dataset, dated 5–10 Jan 2026 so live test events (dated "now") never mix in.
 * Expected numbers are asserted in apps/web/e2e/stats.spec.ts.
 */
const STATS_FIXTURE: {
  src: string | null;
  at: string;
  counts: Partial<Record<EventName, number>>;
}[] = [
  {
    src: "alpha",
    at: "2026-01-07T12:00:00+05:30",
    counts: {
      start: 10,
      routine_shown: 8,
      lead_saved: 3,
      product_click: 2,
      photo_used: 5,
      photo_skipped: 3,
    },
  },
  {
    src: "beta",
    at: "2026-01-07T12:00:00+05:30",
    counts: { start: 4, routine_shown: 4, lead_saved: 1, product_click: 1, photo_skipped: 4 },
  },
  // Last minutes of the range: counted.
  { src: "beta", at: "2026-01-10T23:30:00+05:30", counts: { product_click: 1 } },
  { src: null, at: "2026-01-08T09:00:00+05:30", counts: { start: 2, routine_shown: 2 } },
  // Just outside the range on both sides: not counted.
  { src: "alpha", at: "2026-01-04T23:30:00+05:30", counts: { start: 50 } },
  { src: "alpha", at: "2026-01-11T00:30:00+05:30", counts: { start: 50, product_click: 50 } },
];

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

    const rows = STATS_FIXTURE.flatMap(({ src, at, counts }) =>
      Object.entries(counts).flatMap(([name, n]) =>
        Array.from({ length: n ?? 0 }, (_, i) => ({
          name: name as EventName,
          src,
          ts: new Date(at),
          sessionId: `e2e-fixture-session-${src ?? "none"}-${name}-${i}`,
        })),
      ),
    );
    await db.insert(events).values(rows);
    await upsertConversions(
      db,
      parseConversionsCsv(await readFile(root("data/fixtures/e2e-conversions.csv"), "utf8")),
    );
    console.log(`e2e database ready: ${summary.offers} offers`);
  } finally {
    await close();
  }
}

main().catch((err: unknown) => {
  console.error(err);
  process.exit(1);
});
