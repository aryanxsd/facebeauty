// pnpm catalog:verify [filter]   e.g.  pnpm catalog:verify niacinamide
//
// Walks data/candidates/offers-to-verify.csv. For each one it opens the store page in YOUR browser,
// you type the price you see, and it is written to data/catalog.seed.csv with today's date.
// Nothing is fetched by this script: a person looks at every price (hard rules 5 and 6).
import { exec } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline/promises";
import { fileURLToPath } from "node:url";
import { csvRecords, parseCsv } from "../catalog/csv";
import { parseOfferCsv } from "../catalog/manual-csv";
import {
  cleanRupees,
  findProductTemplate,
  istDate,
  parseCandidates,
  toCsv,
  upsertRow,
  verifiedRow,
} from "../catalog/verify";

const root = (p: string) => fileURLToPath(new URL(`../../../../${p}`, import.meta.url));
const CATALOG = root("data/catalog.seed.csv");
const CANDIDATES = root("data/candidates/offers-to-verify.csv");

function openInBrowser(url: string) {
  const cmd =
    process.platform === "win32"
      ? `start "" "${url}"`
      : process.platform === "darwin"
        ? `open "${url}"`
        : `xdg-open "${url}"`;
  exec(cmd);
}

async function main() {
  const filter = process.argv
    .slice(2)
    .filter((a) => !a.startsWith("--"))
    .join(" ")
    .toLowerCase();
  const noOpen = process.argv.includes("--no-open");
  const catalogText = readFileSync(CATALOG, "utf8");
  const header = parseCsv(catalogText)[0] ?? [];
  let rows = csvRecords(catalogText).map((r) => r.record);
  const candidates = parseCandidates(readFileSync(CANDIDATES, "utf8")).filter((c) =>
    `${c.brand} ${c.product_name} ${c.store_name}`.toLowerCase().includes(filter),
  );
  const today = istDate(new Date());
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  let saved = 0;

  console.log(
    `\n${candidates.length} candidate(s). For each: check the page, then type what you see.`,
  );
  console.log(`Enter = skip · x = not sold / wrong product · q = save and quit\n`);

  try {
    for (const [i, c] of candidates.entries()) {
      const template = findProductTemplate(rows, c);
      const title = `${c.brand} ${c.product_name} ${c.size_value} ${c.size_unit} @ ${c.store_name}`;
      if (!template) {
        console.log(
          `[${i + 1}/${candidates.length}] ${title}\n  ! not in the catalog yet (add the product first); skipped\n`,
        );
        continue;
      }
      console.log(`[${i + 1}/${candidates.length}] ${title}`);
      console.log(`  ${c.url}`);
      if (c.seen_price_inr) console.log(`  seen in search (unverified): ₹${c.seen_price_inr}`);
      if (c.seen_note) console.log(`  note: ${c.seen_note}`);
      if (!noOpen) openInBrowser(c.url);

      const price = (await rl.question("  Price on the page now, ₹: ")).trim();
      if (price.toLowerCase() === "q") break;
      if (price === "" || price.toLowerCase() === "x") {
        console.log("  skipped\n");
        continue;
      }
      const p = cleanRupees(price);
      if (!p) {
        console.log("  not a price; skipped\n");
        continue;
      }
      const mrpIn = (await rl.question("  MRP, ₹ (Enter if none shown): ")).trim();
      const m = mrpIn ? cleanRupees(mrpIn) : "";
      if (m === null || (m !== "" && Number(m) < Number(p))) {
        console.log("  MRP must be a price at least the selling price; skipped\n");
        continue;
      }
      const stock = (await rl.question("  In stock? [Y/n]: ")).trim().toLowerCase();
      rows = upsertRow(
        rows,
        verifiedRow(template, c, {
          priceInr: p,
          mrpInr: m,
          inStock: stock !== "n",
          checkedOn: today,
        }),
      );
      saved++;
      console.log(`  ✓ saved ₹${p}\n`);
    }
  } finally {
    rl.close();
  }

  if (saved === 0) {
    console.log("Nothing saved.");
    return;
  }
  const out = toCsv(header, rows);
  parseOfferCsv(out); // validate the whole catalog before writing; throws with details if anything is off
  writeFileSync(CATALOG, out);
  console.log(`Saved ${saved} price(s) to data/catalog.seed.csv. Now run: pnpm db:seed`);
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
