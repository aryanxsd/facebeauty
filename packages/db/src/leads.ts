import { eq } from "drizzle-orm";
import { normalizeAnyContact } from "@routinefit/core";
import type { Db } from "./client";
import { leads } from "./schema";

/**
 * Deletes every lead with this contact (any formatting of the same email or Indian mobile number).
 * The anonymous routine request and events stay; they hold no contact details.
 */
export async function deleteLeadsByContact(db: Db, raw: string): Promise<number> {
  const contact = normalizeAnyContact(raw);
  if (!contact) throw new Error("Not a valid email address or Indian mobile number.");
  const deleted = await db
    .delete(leads)
    .where(eq(leads.contact, contact))
    .returning({ id: leads.id });
  return deleted.length;
}

export async function deleteLeadById(db: Db, id: string): Promise<number> {
  const deleted = await db.delete(leads).where(eq(leads.id, id)).returning({ id: leads.id });
  return deleted.length;
}
