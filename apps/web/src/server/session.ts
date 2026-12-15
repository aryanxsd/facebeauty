import "server-only";
import { cookies } from "next/headers";
import { z } from "zod";

export const SESSION_COOKIE = "rf_sid";
const sessionIdSchema = z.string().regex(/^[A-Za-z0-9_-]{16,64}$/);

export function newSessionId(): string {
  return crypto.randomUUID().replace(/-/g, "");
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 180,
  };
}

/** Reads the random first-party visit ID, creating it if missing. Server actions only. */
export async function getOrCreateSessionId(): Promise<string> {
  const jar = await cookies();
  const existing = sessionIdSchema.safeParse(jar.get(SESSION_COOKIE)?.value);
  if (existing.success) return existing.data;
  const id = newSessionId();
  jar.set(SESSION_COOKIE, id, sessionCookieOptions());
  return id;
}

export function parseSessionId(value: string | undefined): string | null {
  const r = sessionIdSchema.safeParse(value);
  return r.success ? r.data : null;
}

/** Campaign/source code from ?src=. Short, lowercase, safe. */
export const srcSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9_-]{1,32}$/);

export function parseSrc(value: unknown): string | null {
  const r = srcSchema.safeParse(value);
  return r.success ? r.data : null;
}
