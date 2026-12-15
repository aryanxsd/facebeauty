import "server-only";
import type { EventName } from "@routinefit/core";
import { schema } from "@routinefit/db";
import { getDb } from "./db";

export interface EventInput {
  name: EventName;
  sessionId: string;
  routineRequestId?: string | null;
  offerId?: number | null;
  src?: string | null;
}

/** First-party event log (no third-party analytics). Never carries images or contact details. */
export async function logEvent(e: EventInput): Promise<void> {
  await getDb()
    .insert(schema.events)
    .values({
      name: e.name,
      sessionId: e.sessionId,
      routineRequestId: e.routineRequestId ?? null,
      offerId: e.offerId ?? null,
      src: e.src ?? null,
    });
}
