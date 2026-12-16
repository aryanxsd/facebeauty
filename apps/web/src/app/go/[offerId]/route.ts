import { eq } from "drizzle-orm";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { schema } from "@routinefit/db";
import { getDb } from "@/server/db";
import { clientIp, limits } from "@/server/rate-limit";
import { logEvent } from "@/server/events";
import {
  SESSION_COOKIE,
  newSessionId,
  parseSessionId,
  parseSrc,
  sessionCookieOptions,
} from "@/server/session";

export const dynamic = "force-dynamic";

const offerIdSchema = z.coerce.number().int().positive().max(2_147_483_647);
const routineIdSchema = z.uuid();

/**
 * Logs a product_click and 302-redirects to the offer's store page. Only redirects to URLs stored
 * in our own catalog (never to a URL taken from the request), so this is not an open redirect.
 */
export async function GET(req: NextRequest, ctx: { params: Promise<{ offerId: string }> }) {
  const limit = limits.go.hit(clientIp(req.headers));
  if (!limit.ok) {
    return new NextResponse("Too many requests", {
      status: 429,
      headers: { "Retry-After": String(limit.retryAfterSec) },
    });
  }
  const { offerId: rawId } = await ctx.params;
  const offerId = offerIdSchema.safeParse(rawId);
  if (!offerId.success) return new NextResponse("Not found", { status: 404 });

  const db = getDb();
  const [offer] = await db
    .select({ url: schema.offers.url, affiliateUrl: schema.offers.affiliateUrl })
    .from(schema.offers)
    .where(eq(schema.offers.id, offerId.data))
    .limit(1);
  if (!offer) return new NextResponse("Not found", { status: 404 });

  const target = offer.affiliateUrl ?? offer.url;
  if (!target.startsWith("https://")) return new NextResponse("Not found", { status: 404 });

  const routine = routineIdSchema.safeParse(req.nextUrl.searchParams.get("r"));
  let routineRequestId: string | null = null;
  let src: string | null = parseSrc(req.nextUrl.searchParams.get("src"));
  if (routine.success) {
    const [rr] = await db
      .select({ id: schema.routineRequests.id, src: schema.routineRequests.src })
      .from(schema.routineRequests)
      .where(eq(schema.routineRequests.id, routine.data))
      .limit(1);
    if (rr) {
      routineRequestId = rr.id;
      src = rr.src ?? src;
    }
  }

  const existing = parseSessionId(req.cookies.get(SESSION_COOKIE)?.value);
  const sessionId = existing ?? newSessionId();

  await logEvent({
    name: "product_click",
    sessionId,
    offerId: offerId.data,
    routineRequestId,
    src,
  });

  const res = NextResponse.redirect(target, 302);
  res.headers.set("Referrer-Policy", "no-referrer");
  res.headers.set("X-Robots-Tag", "noindex, nofollow");
  if (!existing) res.cookies.set(SESSION_COOKIE, sessionId, sessionCookieOptions());
  return res;
}
