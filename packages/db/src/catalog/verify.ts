import { z } from "zod";
import { csvRecords } from "./csv";

// Turns "seen in search" candidates into real catalog rows, one human check at a time.
// Pure helpers here; the interactive part is src/cli/verify.ts.

const candidateSchema = z.object({
  brand: z.string().min(1),
  product_name: z.string().min(1),
  size_value: z.string().min(1),
  size_unit: z.enum(["ml", "g"]),
  store_name: z.string().min(1),
  store_domain: z.string().regex(/^[a-z0-9.-]+\.[a-z]{2,}$/),
  url: z.string().url().startsWith("https://"),
  seen_price_inr: z.string(),
  seen_note: z.string().optional().default(""),
});
export type Candidate = z.infer<typeof candidateSchema>;

export function parseCandidates(text: string): Candidate[] {
  return csvRecords(text).map(({ line, record }) => {
    const r = candidateSchema.safeParse(record);
    if (!r.success)
      throw new Error(`candidates line ${line}: ${r.error.issues[0]?.message ?? "bad row"}`);
    return r.data;
  });
}

const productKey = (r: {
  brand?: string;
  product_name?: string;
  size_value?: string;
  size_unit?: string;
}) => [r.brand, r.product_name, Number(r.size_value), r.size_unit].join("|").toLowerCase();

/** The catalog row to copy product details (tags, step, image) from. */
export function findProductTemplate(
  rows: readonly Record<string, string>[],
  c: Candidate,
): Record<string, string> | undefined {
  return rows.find((r) => productKey(r) === productKey(c));
}

export interface Verified {
  priceInr: string;
  mrpInr: string;
  inStock: boolean;
  checkedOn: string; // YYYY-MM-DD, India time
}

export function verifiedRow(
  template: Record<string, string>,
  c: Candidate,
  v: Verified,
): Record<string, string> {
  return {
    ...template,
    store_name: c.store_name,
    store_domain: c.store_domain,
    url: c.url,
    affiliate_url: "",
    price_inr: v.priceInr,
    mrp_inr: v.mrpInr,
    in_stock: v.inStock ? "true" : "false",
    checked_at: v.checkedOn,
    checked_by: "owner",
    notes: `Checked by hand on ${v.checkedOn} (pnpm catalog:verify). TODO verify tags.`,
  };
}

/** Replaces the row for the same product at the same store, or appends it. */
export function upsertRow(
  rows: readonly Record<string, string>[],
  row: Record<string, string>,
): Record<string, string>[] {
  const same = (r: Record<string, string>) =>
    productKey(r) === productKey(row) && r.store_domain === row.store_domain;
  const i = rows.findIndex(same);
  return i >= 0 ? rows.map((r, j) => (j === i ? row : r)) : [...rows, row];
}

function csvField(v: string): string {
  return /[",\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
}

export function toCsv(header: readonly string[], rows: readonly Record<string, string>[]): string {
  return (
    [header.join(","), ...rows.map((r) => header.map((h) => csvField(r[h] ?? "")).join(","))].join(
      "\n",
    ) + "\n"
  );
}

/** Accepts "456", "456.50", "₹456", "Rs 1,099". Returns a plain rupee string, or null. */
export function cleanRupees(input: string): string | null {
  const v = input.replace(/[₹,\s]|rs\.?/gi, "");
  return /^\d+(\.\d{1,2})?$/.test(v) ? v : null;
}

export function istDate(d: Date): string {
  return d.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
}
