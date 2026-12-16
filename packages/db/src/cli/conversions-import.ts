// pnpm conversions:import <file.csv>
// Columns: network,order_ref,offer_id,amount_inr,commission_inr,reported_at
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { createDb } from "../client";
import { parseConversionsCsv, upsertConversions } from "../conversions";
import { loadRootEnv } from "./env-file";

async function main() {
  loadRootEnv();
  const file = process.argv[2];
  if (!file) {
    console.error("Usage: pnpm conversions:import <file.csv>");
    process.exit(2);
  }
  const rows = parseConversionsCsv(
    await readFile(resolve(process.env.INIT_CWD ?? process.cwd(), file), "utf8"),
  );
  const { db, close } = createDb();
  try {
    const r = await upsertConversions(db, rows);
    console.log(`Imported ${r.upserted} conversion(s) from ${file}.`);
    if (r.unknownOfferIds.length) {
      console.warn(
        `Offer ids not in the catalog (kept as unlinked): ${r.unknownOfferIds.join(", ")}`,
      );
    }
  } finally {
    await close();
  }
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
