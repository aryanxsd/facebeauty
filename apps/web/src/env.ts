import "server-only";
import { z } from "zod";

// The single place web env vars are read and validated. Server-only: never import from a client component.

const serverEnvSchema = z.object({
  DATABASE_URL: z.string().url().startsWith("postgres"),
  NEXT_PUBLIC_SITE_URL: z.string().url().default("http://localhost:3000"),
  STALE_OFFER_DAYS: z.coerce.number().int().positive().default(14),
  STATS_PASSWORD: z.string().min(16, "STATS_PASSWORD must be at least 16 characters"),
  /** Switch photo hints off per depth band, e.g. "dark_circles:brown,dark". See packages/skin/src/config.ts. */
  SKIN_HINTS_OFF: z.string().optional(),
  TARGET_SIGNUPS: z.coerce.number().int().nonnegative().default(200),
  TARGET_CLICK_RATE: z.coerce.number().min(0).max(1).default(0.2),
  TARGET_PURCHASES: z.coerce.number().int().nonnegative().default(10),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

let cached: ServerEnv | undefined;

/** Parsed on first use so `next build` works without a database configured. */
export function getServerEnv(): ServerEnv {
  if (cached) return cached;
  const parsed = serverEnvSchema.safeParse(process.env);
  if (!parsed.success) {
    throw new Error(`Invalid server env: ${z.prettifyError(parsed.error)}`);
  }
  cached = parsed.data;
  return cached;
}
