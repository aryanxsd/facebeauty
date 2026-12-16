// Basic in-memory rate limiting (fixed window per key). Keys are IP addresses held only in memory
// for the length of the window; they are never logged or stored.
//
// Limitation: per server process. On a multi-instance or serverless host each instance counts on its
// own, so the real limit is looser. Good enough for v1; see docs/DECISIONS.md.

export interface LimitResult {
  ok: boolean;
  retryAfterSec: number;
}

export class RateLimiter {
  private hits = new Map<string, { count: number; resetAt: number }>();

  constructor(
    readonly limit: number,
    readonly windowMs: number,
    private readonly now: () => number = Date.now,
    private readonly maxKeys = 10_000,
  ) {}

  hit(key: string): LimitResult {
    const t = this.now();
    let entry = this.hits.get(key);
    if (!entry || entry.resetAt <= t) {
      if (this.hits.size >= this.maxKeys) this.prune(t);
      entry = { count: 0, resetAt: t + this.windowMs };
      this.hits.set(key, entry);
    }
    entry.count++;
    const ok = entry.count <= this.limit;
    return { ok, retryAfterSec: ok ? 0 : Math.ceil((entry.resetAt - t) / 1000) };
  }

  private prune(t: number) {
    for (const [k, v] of this.hits) if (v.resetAt <= t) this.hits.delete(k);
    // Still full (an attack from many IPs): start over rather than grow without bound.
    if (this.hits.size >= this.maxKeys) this.hits.clear();
  }
}

/**
 * Picks the client IP. Host-set headers first (Cloudflare, Netlify), which clients can't spoof on
 * those hosts; then the generic proxy headers. Falls back to one shared bucket.
 * Check which header the chosen host sets before launch (docs/PLAN.md checklist).
 */
export function clientIp(headers: Pick<Headers, "get">): string {
  for (const h of ["cf-connecting-ip", "x-nf-client-connection-ip"]) {
    const v = headers.get(h)?.trim();
    if (v) return v;
  }
  const fwd = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return fwd || headers.get("x-real-ip")?.trim() || "unknown";
}

const g = globalThis as unknown as { routinefitLimits?: Record<string, RateLimiter> };

/** Shared limiters (kept on globalThis so dev hot reload doesn't reset them). */
export const limits = (g.routinefitLimits ??= {
  routine: new RateLimiter(30, 60_000),
  lead: new RateLimiter(5, 60_000),
  go: new RateLimiter(60, 60_000),
  statsLogin: new RateLimiter(5, 15 * 60_000),
}) as {
  routine: RateLimiter;
  lead: RateLimiter;
  go: RateLimiter;
  statsLogin: RateLimiter;
};
