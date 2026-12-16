import Image from "next/image";
import { buildSchedule, formatPaise, type RoutinePick, type RoutineResult } from "@routinefit/core";
import { fill, getCopy } from "@/i18n";
import { PRODUCT_LINK_REL, formatCheckedDate, formatSize, reasonText } from "@/lib/format";
import { ProductArt, STEP_COLOURS } from "./ProductArt";

interface Props {
  result: RoutineResult;
  /** Routine request id, passed to /go for click attribution. */
  routineId?: string;
  headingLevel?: 2 | 3;
}

function goHref(offerId: number, routineId?: string) {
  return routineId ? `/go/${offerId}?r=${routineId}` : `/go/${offerId}`;
}

function SunIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="size-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
    >
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="size-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinejoin="round"
    >
      <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />
    </svg>
  );
}

function ExternalIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      aria-hidden="true"
      className="size-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M5 11 11 5M6 5h5v5" />
    </svg>
  );
}

/** Real photo if we have one we may use, otherwise a clearly-illustrated pack. */
function ProductVisual({ pick }: { pick: RoutinePick }) {
  const copy = getCopy();
  const bg = STEP_COLOURS[pick.step].bg;
  return (
    <div
      className={`relative flex aspect-square w-28 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-2 border-ink ${bg}`}
    >
      {pick.imagePath ? (
        <Image
          src={pick.imagePath}
          alt={fill(copy.results.imageAlt, { brand: pick.brand, product: pick.productName })}
          width={112}
          height={112}
          className="size-full bg-white object-contain p-1"
        />
      ) : (
        <ProductArt
          step={pick.step}
          brand={pick.brand}
          className="size-24 animate-float [--tilt:-3deg]"
        />
      )}
    </div>
  );
}

/** All stores selling this exact product, cheapest first, each linking to its own page. */
function SellerList({ pick, routineId }: { pick: RoutinePick; routineId?: string }) {
  const r = getCopy().results;
  const sellers = pick.sellers ?? [];
  if (sellers.length <= 1) {
    return <p className="text-sm text-muted">{fill(r.onlySeller, { store: pick.storeName })}</p>;
  }
  const priciest = sellers[sellers.length - 1];
  const cheapest = sellers[0];
  const saving = priciest && cheapest ? priciest.pricePaise - cheapest.pricePaise : 0;
  return (
    <div className="rounded-2xl border-2 border-ink/15 bg-paper p-3">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-bold">{fill(r.compared, { n: sellers.length })}</p>
        {saving > 0 && priciest && (
          <p className="rounded-full bg-lime px-2 py-0.5 text-xs font-bold">
            {fill(r.saveVs, { amount: formatPaise(saving), store: priciest.storeName })}
          </p>
        )}
      </div>
      <ul className="flex flex-col gap-1.5" aria-label={r.sellersLabel}>
        {sellers.map((s, i) => (
          <li key={s.offerId}>
            <a
              href={goHref(s.offerId, routineId)}
              rel={PRODUCT_LINK_REL}
              target="_blank"
              aria-label={fill(r.sellerLink, {
                store: s.storeName,
                price: formatPaise(s.pricePaise),
              })}
              className={`flex min-h-11 items-center justify-between gap-2 rounded-xl px-3 font-semibold transition hover:-translate-y-0.5 ${i === 0 ? "border-2 border-ink bg-white" : "bg-white/70"}`}
            >
              <span className="flex items-center gap-2">
                {s.storeName}
                {i === 0 && (
                  <span className="rounded-full bg-ink px-2 py-0.5 text-[11px] font-bold uppercase text-white">
                    {r.cheapest}
                  </span>
                )}
              </span>
              <span className="flex items-center gap-1 font-display text-lg font-extrabold">
                {formatPaise(s.pricePaise)}
                <ExternalIcon />
              </span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ProductCard({
  pick,
  routineId,
  when,
  index,
}: {
  pick: RoutinePick;
  routineId?: string;
  when: { morning: boolean; night: boolean };
  index: number;
}) {
  const copy = getCopy();
  const r = copy.results;
  const offPct =
    pick.mrpPaise !== null && pick.mrpPaise > pick.pricePaise
      ? Math.round(((pick.mrpPaise - pick.pricePaise) / pick.mrpPaise) * 100)
      : null;
  return (
    <li
      className="card flex animate-rise flex-col gap-4"
      style={{ animationDelay: `${index * 70}ms` }}
    >
      <div className="flex gap-4">
        <ProductVisual pick={pick} />
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <div className="flex flex-wrap gap-1.5">
            <span className="rounded-full bg-ink px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide text-white">
              {copy.labels.step[pick.step]}
            </span>
            {when.morning && (
              <span className="inline-flex items-center gap-1 rounded-full bg-butter px-2 py-0.5 text-xs font-semibold text-ink">
                <SunIcon />
                {r.morning}
              </span>
            )}
            {when.night && (
              <span className="inline-flex items-center gap-1 rounded-full bg-sky px-2 py-0.5 text-xs font-semibold text-ink">
                <MoonIcon />
                {r.night}
              </span>
            )}
          </div>
          <p className="font-display text-lg font-extrabold leading-tight">
            {pick.brand} {pick.productName}
          </p>
          <p className="text-sm text-muted">{formatSize(pick.sizeValue, pick.sizeUnit)}</p>
          <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-display text-2xl font-extrabold">
              {formatPaise(pick.pricePaise)}
            </span>
            {offPct !== null && pick.mrpPaise !== null && (
              <>
                <span className="text-sm text-muted line-through">
                  {fill(r.mrp, { mrp: formatPaise(pick.mrpPaise) })}
                </span>
                <span className="rounded-full bg-lime px-2 py-0.5 text-xs font-bold text-ink">
                  {fill(r.off, { pct: offPct })}
                </span>
              </>
            )}
          </p>
        </div>
      </div>

      <SellerList pick={pick} routineId={routineId} />

      <ul className="flex flex-wrap gap-1.5 text-sm" aria-label={r.whyLabel}>
        {pick.reasons.map((reason, i) => (
          <li key={i} className="rounded-full border-2 border-ink/15 bg-paper px-2.5 py-0.5">
            {reasonText(reason)}
          </li>
        ))}
      </ul>

      <div className="flex flex-col gap-1.5">
        <a
          href={goHref(pick.offerId, routineId)}
          rel={PRODUCT_LINK_REL}
          target="_blank"
          className="btn-primary w-full"
        >
          {fill(r.buyAt, { store: pick.storeName })}
          {pick.isAffiliate && <span className="text-sm font-normal">{r.affiliateNote}</span>}
          <ExternalIcon />
          <span className="sr-only">{r.opensNewTab}</span>
        </a>
        <p className="text-center text-xs text-muted">
          {fill(r.checked, { date: formatCheckedDate(pick.checkedAt) })}
          {pick.imagePath && pick.imageCredit && (
            <> · {fill(r.photoCredit, { credit: pick.imageCredit })}</>
          )}
        </p>
      </div>
    </li>
  );
}

export function RoutineView({ result, routineId, headingLevel = 2 }: Props) {
  const copy = getCopy();
  const r = copy.results;
  const H = `h${headingLevel}` as const;
  const Sub = `h${headingLevel + 1}` as "h3" | "h4";

  if (result.status === "unavailable") {
    return (
      <section className="card" aria-live="polite">
        <H className="text-xl font-extrabold">{r.unavailableHeading}</H>
        <p className="mt-2">
          {fill(r.unavailableBody, {
            steps: result.missingSteps.map((s) => copy.labels.step[s]).join(", "),
          })}
        </p>
      </section>
    );
  }

  const schedule = buildSchedule(result.picks);
  const over = result.status === "over_budget";
  const used = Math.min(100, Math.round((result.totalPaise / result.budgetPaise) * 100));
  const inMorning = new Set(schedule.morning.map((p) => p.offerId));
  const inNight = new Set(schedule.night.map((p) => p.offerId));

  return (
    <div className="flex flex-col gap-6">
      {result.seeDermatologist && (
        <section role="alert" className="card bg-butter">
          <H className="text-lg font-extrabold">{r.dermHeading}</H>
          <p className="mt-1">{r.dermBody}</p>
        </section>
      )}

      {over && (
        <section role="alert" className="card bg-coral">
          <H className="text-lg font-extrabold">{r.overBudgetHeading}</H>
          <p className="mt-1">
            {fill(r.overBudgetBody, {
              total: formatPaise(result.totalPaise),
              over: formatPaise(-result.moneyLeftPaise),
              budget: formatPaise(result.budgetPaise),
            })}
          </p>
        </section>
      )}

      {/* Total and budget meter */}
      <section className="card animate-rise bg-brand-dark text-white" aria-label={r.summaryLabel}>
        <div className="flex items-end justify-between gap-2">
          <div>
            <p className="text-sm font-semibold text-white/80">{r.total}</p>
            <p
              className="font-display text-5xl font-extrabold leading-none"
              data-testid="routine-total"
            >
              {formatPaise(result.totalPaise)}
            </p>
          </div>
          <div className="text-right">
            <p className="text-sm font-semibold text-white/80">{over ? r.overBy : r.moneyLeft}</p>
            <p
              className={`mt-1 inline-block rounded-full px-3 py-1 font-display text-xl font-extrabold text-ink ${over ? "bg-coral" : "bg-lime"}`}
              data-testid="routine-money-left"
            >
              {formatPaise(Math.abs(result.moneyLeftPaise))}
            </p>
          </div>
        </div>
        <div className="mt-4">
          <div
            className="h-4 overflow-hidden rounded-full border-2 border-white/80 bg-white/15"
            role="img"
            aria-label={fill(r.meterLabel, { pct: used })}
          >
            <div
              className={`h-full rounded-full ${over ? "bg-coral" : "bg-lime"}`}
              style={{ width: `${used}%` }}
            />
          </div>
          <p className="mt-2 flex justify-between text-sm text-white/80">
            <span>{fill(r.meterUsed, { pct: used })}</span>
            <span>
              {r.budget}: {formatPaise(result.budgetPaise)}
            </span>
          </p>
        </div>
      </section>

      <section aria-labelledby="products-heading" className="flex flex-col gap-3">
        <H id="products-heading" className="text-2xl font-extrabold">
          {fill(r.productsHeading, { n: result.picks.length })}
        </H>
        <ol className="flex flex-col gap-4">
          {result.picks.map((p, i) => (
            <ProductCard
              key={p.offerId}
              pick={p}
              routineId={routineId}
              index={i}
              when={{ morning: inMorning.has(p.offerId), night: inNight.has(p.offerId) }}
            />
          ))}
        </ol>
      </section>

      <section aria-labelledby="how-heading" className="flex flex-col gap-3">
        <H id="how-heading" className="text-2xl font-extrabold">
          {r.howToUse}
        </H>
        <div className="grid gap-3 sm:grid-cols-2">
          {(
            [
              ["morning", schedule.morning, "bg-butter", <SunIcon key="s" />],
              ["night", schedule.night, "bg-sky", <MoonIcon key="m" />],
            ] as const
          ).map(([key, picks, bg, icon]) => (
            <div key={key} className={`card ${bg}`}>
              <Sub className="flex items-center gap-2 text-lg font-extrabold">
                {icon}
                {r[key]}
              </Sub>
              <ol className="mt-3 flex flex-col gap-2">
                {picks.map((p, i) => (
                  <li
                    key={p.offerId}
                    className="flex items-center gap-3 rounded-2xl bg-white/80 px-3 py-2"
                  >
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-ink text-sm font-bold text-white">
                      {i + 1}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-bold">{copy.labels.step[p.step]}</span>
                      <span className="block truncate text-sm text-muted">
                        {p.brand} {p.productName}
                      </span>
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </div>
      </section>

      {result.notes.length > 0 && (
        <ul className="flex flex-col gap-1 text-sm text-muted">
          {result.notes.map((n, i) => (
            <li key={i}>
              •{" "}
              {n.kind === "targeted_blocked"
                ? r.notes.targeted_blocked
                : fill(r.notes[n.kind], { concern: copy.labels.concern[n.concern] })}
            </li>
          ))}
        </ul>
      )}

      <p className="text-sm text-muted">{r.perMonthNote}</p>
    </div>
  );
}
