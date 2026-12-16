import { createHash, createHmac, timingSafeEqual } from "node:crypto";

// Signed, expiring cookie for /internal/stats. Pure (secret and clock passed in) so it is testable.

export const STATS_COOKIE = "rf_stats";
export const STATS_SESSION_MS = 12 * 60 * 60 * 1000;

const digest = (s: string) => createHash("sha256").update(s).digest();

/** Constant-time password check (hashing first makes lengths equal). */
export function passwordMatches(given: string, expected: string): boolean {
  return timingSafeEqual(digest(given), digest(expected));
}

function sign(secret: string, expiresAt: number): string {
  return createHmac("sha256", secret).update(`stats-v1:${expiresAt}`).digest("base64url");
}

export function makeStatsToken(secret: string, now: number): string {
  const exp = now + STATS_SESSION_MS;
  return `${exp}.${sign(secret, exp)}`;
}

export function verifyStatsToken(token: string | undefined, secret: string, now: number): boolean {
  if (!token) return false;
  const [expStr, sig] = token.split(".");
  const exp = Number(expStr);
  if (!Number.isInteger(exp) || !sig || exp <= now) return false;
  const want = Buffer.from(sign(secret, exp));
  const got = Buffer.from(sig);
  return want.length === got.length && timingSafeEqual(want, got);
}

/** YYYY-MM-DD dates in India time → [from, to) as Date. Defaults to the last 14 days. */
export function statsRange(
  fromStr: string | undefined,
  toStr: string | undefined,
  now: Date,
): { from: Date; to: Date; fromStr: string; toStr: string } {
  const valid = (s: string | undefined) =>
    s && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(new Date(`${s}T00:00:00+05:30`).getTime())
      ? s
      : undefined;
  const ist = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  const day = 24 * 60 * 60 * 1000;
  const to = valid(toStr) ?? ist(now);
  const from =
    valid(fromStr) ?? ist(new Date(new Date(`${to}T00:00:00+05:30`).getTime() - 13 * day));
  const fromDate = new Date(`${from}T00:00:00+05:30`);
  const toDate = new Date(new Date(`${to}T00:00:00+05:30`).getTime() + day);
  return fromDate < toDate
    ? { from: fromDate, to: toDate, fromStr: from, toStr: to }
    : { from: toDate, to: new Date(fromDate.getTime() + day), fromStr: to, toStr: from };
}

/** Request-time check used by the stats page (reads the clock here, not during render). */
export function isStatsSessionValid(token: string | undefined, secret: string): boolean {
  return verifyStatsToken(token, secret, Date.now());
}
