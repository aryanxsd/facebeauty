// pnpm catalog:stale — offers past the stale limit, hidden from routines until rechecked.
import { formatPaise } from "@routinefit/core";
import { createDb } from "../client";
import { loadStaleOffers } from "../catalog/repository";
import { loadRootEnv, staleDaysFromEnv } from "./env-file";

async function main() {
  loadRootEnv();
  const staleDays = staleDaysFromEnv();
  const now = new Date();
  const { db, close } = createDb();
  try {
    const rows = await loadStaleOffers(db, now, staleDays);
    if (rows.length === 0) {
      console.log(`No stale offers. (Stale limit: ${staleDays} days.)`);
      return;
    }
    console.log(`${rows.length} offer(s) older than ${staleDays} days — recheck these prices:\n`);
    console.table(
      rows.map((r) => ({
        offer: r.offerId,
        brand: r.brand,
        product: r.product,
        store: r.store,
        price: formatPaise(r.pricePaise),
        checked: r.checkedAt.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }),
        "age (days)": r.ageDays,
      })),
    );
  } finally {
    await close();
  }
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
