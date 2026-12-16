import { and, count, gte, lt, sum } from "drizzle-orm";
import type { EventName } from "@routinefit/core";
import type { Db } from "./client";
import { events, externalConversions } from "./schema";

// Numbers for /internal/stats. Everything comes from our own events table and imported reports.

export interface SrcStats {
  src: string | null;
  starts: number;
  routinesShown: number;
  leadsSaved: number;
  productClicks: number;
  /** product clicks / routines shown; null when no routines were shown. */
  clickRate: number | null;
  photoUsed: number;
  photoSkipped: number;
}

export interface Purchases {
  count: number;
  amountPaise: number;
  commissionPaise: number;
}

export interface StatsReport {
  bySrc: SrcStats[];
  total: SrcStats;
  purchases: Purchases;
}

const FIELD: Record<EventName, keyof Omit<SrcStats, "src" | "clickRate">> = {
  start: "starts",
  routine_shown: "routinesShown",
  lead_saved: "leadsSaved",
  product_click: "productClicks",
  photo_used: "photoUsed",
  photo_skipped: "photoSkipped",
};

function empty(src: string | null): SrcStats {
  return {
    src,
    starts: 0,
    routinesShown: 0,
    leadsSaved: 0,
    productClicks: 0,
    clickRate: null,
    photoUsed: 0,
    photoSkipped: 0,
  };
}

const withRate = (s: SrcStats): SrcStats => ({
  ...s,
  clickRate: s.routinesShown > 0 ? s.productClicks / s.routinesShown : null,
});

/** Pure: folds (src, event, count) rows into per-source and total stats. */
export function summarizeEvents(
  rows: readonly { src: string | null; name: EventName; n: number }[],
): Pick<StatsReport, "bySrc" | "total"> {
  const bySrc = new Map<string, SrcStats>();
  const total = empty(null);
  for (const r of rows) {
    const key = r.src ?? "";
    const s = bySrc.get(key) ?? empty(r.src);
    const f = FIELD[r.name];
    s[f] += r.n;
    total[f] += r.n;
    bySrc.set(key, s);
  }
  const list = [...bySrc.values()]
    .map(withRate)
    .sort((a, b) => b.starts - a.starts || (a.src ?? "").localeCompare(b.src ?? ""));
  return { bySrc: list, total: withRate(total) };
}

/** Stats for events with from ≤ ts < to. */
export async function loadStats(db: Db, from: Date, to: Date): Promise<StatsReport> {
  const rows = await db
    .select({ src: events.src, name: events.name, n: count() })
    .from(events)
    .where(and(gte(events.ts, from), lt(events.ts, to)))
    .groupBy(events.src, events.name);

  const [p] = await db
    .select({
      count: count(),
      amount: sum(externalConversions.amountPaise),
      commission: sum(externalConversions.commissionPaise),
    })
    .from(externalConversions)
    .where(and(gte(externalConversions.reportedAt, from), lt(externalConversions.reportedAt, to)));

  return {
    ...summarizeEvents(rows.map((r) => ({ ...r, n: Number(r.n) }))),
    purchases: {
      count: Number(p?.count ?? 0),
      amountPaise: Number(p?.amount ?? 0),
      commissionPaise: Number(p?.commission ?? 0),
    },
  };
}
