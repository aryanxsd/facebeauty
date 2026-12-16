import { inArray } from "drizzle-orm";
import { z } from "zod";
import { rupeesToPaise } from "@routinefit/core";
import { csvRecords } from "./catalog/csv";
import type { Db } from "./client";
import { externalConversions, offers } from "./schema";

// Purchases come from affiliate network reports, imported by CSV. We never track purchases on our
// own site.

const rupees = z
  .string()
  .regex(/^\d+(\.\d{1,2})?$/, "must be rupees, e.g. 499 or 499.50")
  .transform((s) => rupeesToPaise(Number(s)));

const rowSchema = z
  .object({
    network: z.string().trim().min(1).max(64),
    order_ref: z.string().trim().min(1).max(128),
    offer_id: z
      .string()
      .transform((s) => (s.trim() === "" ? null : Number(s)))
      .pipe(z.number().int().positive().nullable()),
    amount_inr: rupees,
    commission_inr: rupees,
    reported_at: z
      .string()
      .refine((s) => /^\d{4}-\d{2}-\d{2}(T.+)?$/.test(s), "reported_at must be YYYY-MM-DD or ISO")
      .transform((s) => new Date(s.length === 10 ? `${s}T00:00:00+05:30` : s))
      .refine((d) => !Number.isNaN(d.getTime()), "reported_at is not a valid date"),
  })
  .refine((r) => r.commission_inr <= r.amount_inr, {
    message: "commission is more than the sale",
    path: ["commission_inr"],
  });

export interface ConversionInput {
  network: string;
  orderRef: string;
  offerId: number | null;
  amountPaise: number;
  commissionPaise: number;
  reportedAt: Date;
}

/** Validates the whole file; throws with every problem so a bad file imports nothing. */
export function parseConversionsCsv(text: string): ConversionInput[] {
  const problems: string[] = [];
  const out: ConversionInput[] = [];
  for (const { line, record } of csvRecords(text)) {
    const r = rowSchema.safeParse(record);
    if (!r.success) {
      for (const i of r.error.issues)
        problems.push(`line ${line}: ${i.path.join(".") || "row"}: ${i.message}`);
      continue;
    }
    out.push({
      network: r.data.network,
      orderRef: r.data.order_ref,
      offerId: r.data.offer_id,
      amountPaise: r.data.amount_inr,
      commissionPaise: r.data.commission_inr,
      reportedAt: r.data.reported_at,
    });
  }
  if (problems.length)
    throw new Error(`Conversions CSV has ${problems.length} problem(s):\n${problems.join("\n")}`);
  return out;
}

/**
 * Upserts by (network, order_ref), so re-importing a report doesn't double count. An offer_id that
 * isn't in our catalog is kept as null (the sale still counts) and reported back.
 */
export async function upsertConversions(
  db: Db,
  rows: readonly ConversionInput[],
): Promise<{ upserted: number; unknownOfferIds: number[] }> {
  const ids = [...new Set(rows.map((r) => r.offerId).filter((x): x is number => x !== null))];
  const known = ids.length
    ? new Set(
        (await db.select({ id: offers.id }).from(offers).where(inArray(offers.id, ids))).map(
          (o) => o.id,
        ),
      )
    : new Set<number>();
  const unknownOfferIds = ids.filter((id) => !known.has(id));
  await db.transaction(async (tx) => {
    for (const r of rows) {
      const values = {
        ...r,
        offerId: r.offerId !== null && known.has(r.offerId) ? r.offerId : null,
      };
      await tx
        .insert(externalConversions)
        .values(values)
        .onConflictDoUpdate({
          target: [externalConversions.network, externalConversions.orderRef],
          set: {
            offerId: values.offerId,
            amountPaise: values.amountPaise,
            commissionPaise: values.commissionPaise,
            reportedAt: values.reportedAt,
          },
        });
    }
  });
  return { upserted: rows.length, unknownOfferIds };
}
