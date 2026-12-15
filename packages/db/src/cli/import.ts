// pnpm catalog:import <file.csv>
import { resolve } from "node:path";
import { createDb } from "../client";
import { ManualCsvSource } from "../catalog/manual-csv";
import { upsertOfferInputs } from "../catalog/repository";
import { runSource } from "../catalog/source";
import { loadRootEnv } from "./env-file";

async function main() {
  loadRootEnv();
  const file = process.argv[2];
  if (!file) {
    console.error("Usage: pnpm catalog:import <file.csv>");
    process.exit(2);
  }
  const path = resolve(process.env.INIT_CWD ?? process.cwd(), file);
  const inputs = await runSource(new ManualCsvSource(path));
  const { db, close } = createDb();
  try {
    const summary = await upsertOfferInputs(db, inputs);
    console.log(
      `Imported ${summary.offers} offers (${summary.products} products, ${summary.brands} brands, ${summary.stores} stores) from ${file}.`,
    );
  } finally {
    await close();
  }
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
