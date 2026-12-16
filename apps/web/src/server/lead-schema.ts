import { z } from "zod";
import { LEAD_CHANNELS, normalizeContact, type LeadChannel } from "@routinefit/core";

export type LeadError = "email" | "whatsapp" | "consent" | "invalid";

export type LeadParse =
  | { ok: true; routineId: string; channel: LeadChannel; contact: string }
  | { ok: false; error: LeadError };

const base = z.object({
  routineId: z.uuid(),
  channel: z.enum(LEAD_CHANNELS),
  contact: z.string().max(300),
  consent: z.string().optional(),
});

/** Validates the "send me this routine" form. Consent must be an explicit tick. */
export function parseLeadForm(fd: FormData): LeadParse {
  const r = base.safeParse({
    routineId: fd.get("routineId"),
    channel: fd.get("channel"),
    contact: fd.get("contact") ?? "",
    consent: fd.get("consent") ?? undefined,
  });
  if (!r.success) return { ok: false, error: "invalid" };
  if (r.data.consent !== "yes") return { ok: false, error: "consent" };
  const contact = normalizeContact(r.data.channel, r.data.contact);
  if (!contact) return { ok: false, error: r.data.channel };
  return { ok: true, routineId: r.data.routineId, channel: r.data.channel, contact };
}
