"use server";

import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { buildRoutine } from "@routinefit/core";
import { loadCatalogOffers, schema } from "@routinefit/db";
import { getServerEnv } from "@/env";
import { getDb } from "./db";
import { logEvent } from "./events";
import { formDataToQuestionnaire, toProfile } from "./profile-schema";
import { getOrCreateSessionId, parseSrc } from "./session";
import { parseLeadForm, type LeadError } from "./lead-schema";
import { clientIp, limits, type RateLimiter } from "./rate-limit";
import { en } from "@/i18n/en";

async function allowed(limiter: RateLimiter): Promise<boolean> {
  return limiter.hit(clientIp(await headers())).ok;
}

export interface QuizState {
  error: string | null;
}

/** Records only that the photo step was used or skipped. Never receives any image data. */
export async function logPhotoChoice(
  name: "photo_used" | "photo_skipped",
  src: string | null,
): Promise<void> {
  if (name !== "photo_used" && name !== "photo_skipped") return;
  const sessionId = await getOrCreateSessionId();
  await logEvent({ name, sessionId, src: parseSrc(src) });
}

/** Logged when the user confirms their age and starts the questions. */
export async function startQuestionnaire(src: string | null): Promise<void> {
  const sessionId = await getOrCreateSessionId();
  await logEvent({ name: "start", sessionId, src: parseSrc(src) });
}

export async function createRoutine(_prev: QuizState, formData: FormData): Promise<QuizState> {
  if (!(await allowed(limits.routine))) return { error: "rate" };
  const parsed = formDataToQuestionnaire(formData);
  if (!parsed.success) return { error: "invalid" };

  const profile = toProfile(parsed.data);
  const src = parseSrc(parsed.data.src);
  const { STALE_OFFER_DAYS } = getServerEnv();
  const db = getDb();

  const offers = await loadCatalogOffers(db);
  const result = buildRoutine(profile, offers, { now: new Date(), staleDays: STALE_OFFER_DAYS });

  const [row] = await db
    .insert(schema.routineRequests)
    .values({
      skinType: profile.skinType,
      concerns: [...profile.concerns],
      sensitive: profile.sensitive,
      budgetPaise: profile.budgetPaise,
      usedPhoto: parsed.data.usedPhoto === "yes",
      result,
      src,
    })
    .returning({ id: schema.routineRequests.id });
  if (!row) return { error: "server" };

  const sessionId = await getOrCreateSessionId();
  await logEvent({ name: "routine_shown", sessionId, routineRequestId: row.id, src });

  redirect(`/routine/${row.id}`);
}

export type LeadState =
  | { status: "idle" }
  | { status: "saved" }
  | { status: "error"; error: LeadError | "rate" | "server" };

/** "Send me this routine": stores the contact only with an explicit consent tick. */
export async function saveLead(_prev: LeadState, formData: FormData): Promise<LeadState> {
  if (!(await allowed(limits.lead))) return { status: "error", error: "rate" };
  const parsed = parseLeadForm(formData);
  if (!parsed.ok) return { status: "error", error: parsed.error };

  const db = getDb();
  const [routine] = await db
    .select({ id: schema.routineRequests.id, src: schema.routineRequests.src })
    .from(schema.routineRequests)
    .where(eq(schema.routineRequests.id, parsed.routineId))
    .limit(1);
  if (!routine) return { status: "error", error: "invalid" };

  await db.insert(schema.leads).values({
    routineRequestId: routine.id,
    channel: parsed.channel,
    contact: parsed.contact,
    consentTextVersion: en.leads.consentVersion,
    consentAt: new Date(),
  });
  const sessionId = await getOrCreateSessionId();
  await logEvent({ name: "lead_saved", sessionId, routineRequestId: routine.id, src: routine.src });
  return { status: "saved" };
}
