"use server";

import { redirect } from "next/navigation";
import { buildRoutine } from "@routinefit/core";
import { loadCatalogOffers, schema } from "@routinefit/db";
import { getServerEnv } from "@/env";
import { getDb } from "./db";
import { logEvent } from "./events";
import { formDataToQuestionnaire, toProfile } from "./profile-schema";
import { getOrCreateSessionId, parseSrc } from "./session";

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
