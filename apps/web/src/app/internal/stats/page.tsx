import type { Metadata } from "next";
import { cookies } from "next/headers";
import { formatPaise } from "@routinefit/core";
import { loadStats, type SrcStats } from "@routinefit/db";
import { Page } from "@/components/Page";
import { getServerEnv } from "@/env";
import { getCopy } from "@/i18n";
import { getDb } from "@/server/db";
import { STATS_COOKIE, isStatsSessionValid, statsRange } from "@/server/stats-auth";
import { statsLogout } from "./actions";
import { LoginForm } from "./LoginForm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: getCopy().stats.title,
  robots: { index: false, follow: false },
};

const pct = (v: number | null) => (v === null ? "–" : `${(v * 100).toFixed(1)}%`);

function Row({ s, label, id }: { s: SrcStats; label: string; id: string }) {
  const cells: [string, string | number][] = [
    ["starts", s.starts],
    ["routines", s.routinesShown],
    ["leads", s.leadsSaved],
    ["clicks", s.productClicks],
    ["click-rate", pct(s.clickRate)],
    ["photo-used", s.photoUsed],
    ["photo-skipped", s.photoSkipped],
  ];
  return (
    <tr className="border-t border-black/10">
      <th scope="row" className="py-2 pr-3 text-left font-medium">
        {label}
      </th>
      {cells.map(([k, v]) => (
        <td key={k} className="py-2 pr-3 text-right tabular-nums" data-testid={`stat-${id}-${k}`}>
          {v}
        </td>
      ))}
    </tr>
  );
}

export default async function StatsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const copy = getCopy();
  const s = copy.stats;
  const env = getServerEnv();
  // There can be more than one cookie with this name (different paths); any valid one counts.
  const tokens = (await cookies()).getAll(STATS_COOKIE).map((c) => c.value);
  if (!tokens.some((t) => isStatsSessionValid(t, env.STATS_PASSWORD))) {
    return (
      <Page title={s.title}>
        <LoginForm />
      </Page>
    );
  }

  const sp = await searchParams;
  const str = (v: unknown) => (typeof v === "string" ? v : undefined);
  const range = statsRange(str(sp.from), str(sp.to), new Date());
  const report = await loadStats(getDb(), range.from, range.to);
  const c = s.columns;

  const targets = [
    {
      id: "signups",
      label: s.targetSignups,
      target: String(env.TARGET_SIGNUPS),
      actual: String(report.total.leadsSaved),
    },
    {
      id: "click-rate",
      label: s.targetClickRate,
      target: pct(env.TARGET_CLICK_RATE),
      actual: pct(report.total.clickRate),
    },
    {
      id: "purchases",
      label: s.targetPurchases,
      target: String(env.TARGET_PURCHASES),
      actual: String(report.purchases.count),
    },
  ];

  return (
    <Page title={s.title}>
      <form method="get" className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col text-sm">
          {s.from}
          <input
            type="date"
            name="from"
            defaultValue={range.fromStr}
            className="min-h-11 rounded-md border border-black/30 bg-white px-2"
          />
        </label>
        <label className="flex flex-col text-sm">
          {s.to}
          <input
            type="date"
            name="to"
            defaultValue={range.toStr}
            className="min-h-11 rounded-md border border-black/30 bg-white px-2"
          />
        </label>
        <button
          type="submit"
          className="inline-flex min-h-11 items-center rounded-md bg-brand-dark px-4 font-semibold text-white"
        >
          {s.apply}
        </button>
      </form>
      <p className="text-sm text-muted">{s.rangeNote}</p>

      <div
        className="overflow-x-auto rounded-lg bg-white p-3"
        role="region"
        aria-label={s.title}
        tabIndex={0}
      >
        <table className="w-full text-sm">
          <thead>
            <tr>
              {[
                c.src,
                c.starts,
                c.routines,
                c.leads,
                c.clicks,
                c.clickRate,
                c.photoUsed,
                c.photoSkipped,
              ].map((h, i) => (
                <th
                  key={h}
                  scope="col"
                  className={`pb-2 pr-3 ${i === 0 ? "text-left" : "text-right"}`}
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {report.bySrc.map((r) => (
              <Row key={r.src ?? ""} s={r} label={r.src ?? s.noSrc} id={r.src ?? "none"} />
            ))}
            <Row s={report.total} label={s.total} id="total" />
          </tbody>
        </table>
      </div>

      <section className="rounded-lg bg-white p-4">
        <h2 className="text-lg font-semibold">{s.purchasesHeading}</h2>
        <dl className="mt-2 grid grid-cols-3 gap-2">
          <div>
            <dt className="text-sm text-muted">{s.purchases}</dt>
            <dd className="text-xl font-semibold" data-testid="stat-purchases">
              {report.purchases.count}
            </dd>
          </div>
          <div>
            <dt className="text-sm text-muted">{s.sales}</dt>
            <dd className="text-xl font-semibold" data-testid="stat-sales">
              {formatPaise(report.purchases.amountPaise)}
            </dd>
          </div>
          <div>
            <dt className="text-sm text-muted">{s.commission}</dt>
            <dd className="text-xl font-semibold" data-testid="stat-commission">
              {formatPaise(report.purchases.commissionPaise)}
            </dd>
          </div>
        </dl>
        <p className="mt-2 text-sm text-muted">{s.purchasesNote}</p>
      </section>

      <section className="rounded-lg bg-white p-4">
        <h2 className="text-lg font-semibold">{s.targetsHeading}</h2>
        <table className="mt-2 w-full text-sm">
          <thead>
            <tr>
              <th scope="col" className="text-left" />
              <th scope="col" className="text-right">
                {s.target}
              </th>
              <th scope="col" className="text-right">
                {s.actual}
              </th>
            </tr>
          </thead>
          <tbody>
            {targets.map((t) => (
              <tr key={t.id} className="border-t border-black/10">
                <th scope="row" className="py-2 text-left font-medium">
                  {t.label}
                </th>
                <td className="py-2 text-right tabular-nums">{t.target}</td>
                <td className="py-2 text-right tabular-nums" data-testid={`target-${t.id}-actual`}>
                  {t.actual}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <form action={statsLogout}>
        <button
          type="submit"
          className="inline-flex min-h-11 items-center text-brand-dark underline"
        >
          {s.logout}
        </button>
      </form>
    </Page>
  );
}
