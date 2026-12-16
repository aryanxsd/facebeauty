import Image from "next/image";
import { buildSchedule, formatPaise, type RoutinePick, type RoutineResult } from "@routinefit/core";
import { fill, getCopy } from "@/i18n";
import { PRODUCT_LINK_REL, formatCheckedDate, formatSize, reasonText } from "@/lib/format";

interface Props {
  result: RoutineResult;
  /** Routine request id, passed to /go for click attribution. */
  routineId?: string;
  headingLevel?: 2 | 3;
}

function goHref(offerId: number, routineId?: string) {
  return routineId ? `/go/${offerId}?r=${routineId}` : `/go/${offerId}`;
}

const STEP_TINT: Record<RoutinePick["step"], string> = {
  cleanser: "bg-sky-100 text-sky-900",
  moisturiser: "bg-amber-100 text-amber-900",
  sunscreen: "bg-yellow-100 text-yellow-900",
  serum: "bg-violet-100 text-violet-900",
  spot: "bg-rose-100 text-rose-900",
};

/** The product photo, or a plain tile with the brand initial when we have no photo we may use. */
function ProductImage({ pick }: { pick: RoutinePick }) {
  const copy = getCopy();
  if (pick.imagePath) {
    return (
      <Image
        src={pick.imagePath}
        alt={fill(copy.results.imageAlt, { brand: pick.brand, product: pick.productName })}
        width={88}
        height={88}
        className="size-22 shrink-0 rounded-lg bg-white object-contain"
      />
    );
  }
  return (
    <div
      aria-hidden="true"
      className={`flex size-22 shrink-0 flex-col items-center justify-center rounded-lg ${STEP_TINT[pick.step]}`}
    >
      <span className="text-2xl font-bold leading-none">{pick.brand.charAt(0)}</span>
      <span className="mt-1 text-[11px] font-medium uppercase tracking-wide">
        {copy.labels.step[pick.step]}
      </span>
    </div>
  );
}

function PickRow({ pick, routineId }: { pick: RoutinePick; routineId?: string }) {
  const copy = getCopy();
  const saving = pick.mrpPaise !== null && pick.mrpPaise > pick.pricePaise ? pick.mrpPaise : null;
  return (
    <li className="flex flex-col gap-3 border-t border-black/10 py-4 first:border-t-0 first:pt-2">
      <div className="flex gap-3">
        <ProductImage pick={pick} />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <p className="text-xs font-semibold uppercase tracking-wide text-brand-dark">
            {copy.labels.step[pick.step]}
          </p>
          <p className="font-semibold leading-snug">
            {pick.brand} {pick.productName}{" "}
            <span className="font-normal text-muted">
              {formatSize(pick.sizeValue, pick.sizeUnit)}
            </span>
          </p>
          <p className="flex flex-wrap items-baseline gap-x-2">
            <span className="text-xl font-bold">{formatPaise(pick.pricePaise)}</span>
            {saving !== null && (
              <span className="text-sm text-muted line-through">
                {fill(copy.results.mrp, { mrp: formatPaise(saving) })}
              </span>
            )}
          </p>
          <p className="text-sm text-muted">
            {fill(copy.results.atStore, { store: pick.storeName })} ·{" "}
            {fill(copy.results.checked, { date: formatCheckedDate(pick.checkedAt) })}
          </p>
        </div>
      </div>
      <ul className="flex flex-wrap gap-2 text-sm">
        {pick.reasons.map((r, i) => (
          <li key={i} className="rounded-full bg-brand/10 px-2 py-0.5 text-brand-dark">
            {reasonText(r)}
          </li>
        ))}
      </ul>
      <a
        href={goHref(pick.offerId, routineId)}
        rel={PRODUCT_LINK_REL}
        target="_blank"
        className="inline-flex min-h-11 w-full items-center justify-center gap-1 rounded-md bg-brand-dark px-4 font-semibold text-white"
      >
        {fill(copy.results.buyAt, { store: pick.storeName })}
        {pick.isAffiliate && (
          <span className="text-sm font-normal">{copy.results.affiliateNote}</span>
        )}
        <svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          className="size-4"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M5 11 11 5M6 5h5v5" />
        </svg>
        <span className="sr-only">{copy.results.opensNewTab}</span>
      </a>
      {pick.imagePath && pick.imageCredit && (
        <p className="text-xs text-muted">
          {fill(copy.results.photoCredit, { credit: pick.imageCredit })}
        </p>
      )}
    </li>
  );
}

export function RoutineView({ result, routineId, headingLevel = 2 }: Props) {
  const copy = getCopy();
  const H = `h${headingLevel}` as const;

  if (result.status === "unavailable") {
    return (
      <section className="rounded-lg bg-white p-4" aria-live="polite">
        <H className="text-xl font-semibold">{copy.results.unavailableHeading}</H>
        <p className="mt-2">
          {fill(copy.results.unavailableBody, {
            steps: result.missingSteps.map((s) => copy.labels.step[s]).join(", "),
          })}
        </p>
      </section>
    );
  }

  const schedule = buildSchedule(result.picks);
  const over = result.status === "over_budget";

  return (
    <div className="flex flex-col gap-5">
      {result.seeDermatologist && (
        <section role="alert" className="rounded-lg border-2 border-amber-700 bg-amber-50 p-4">
          <H className="text-lg font-semibold">{copy.results.dermHeading}</H>
          <p className="mt-1">{copy.results.dermBody}</p>
        </section>
      )}

      {over && (
        <section role="alert" className="rounded-lg border-2 border-amber-700 bg-amber-50 p-4">
          <H className="text-lg font-semibold">{copy.results.overBudgetHeading}</H>
          <p className="mt-1">
            {fill(copy.results.overBudgetBody, {
              total: formatPaise(result.totalPaise),
              over: formatPaise(-result.moneyLeftPaise),
              budget: formatPaise(result.budgetPaise),
            })}
          </p>
        </section>
      )}

      <dl className="grid grid-cols-3 gap-2 rounded-lg bg-white p-4 text-center">
        <div>
          <dt className="text-sm text-muted">{copy.results.total}</dt>
          <dd className="text-xl font-semibold" data-testid="routine-total">
            {formatPaise(result.totalPaise)}
          </dd>
        </div>
        <div>
          <dt className="text-sm text-muted">{copy.results.budget}</dt>
          <dd className="text-xl font-semibold">{formatPaise(result.budgetPaise)}</dd>
        </div>
        <div>
          <dt className="text-sm text-muted">
            {over ? copy.results.overBy : copy.results.moneyLeft}
          </dt>
          <dd className="text-xl font-semibold" data-testid="routine-money-left">
            {formatPaise(Math.abs(result.moneyLeftPaise))}
          </dd>
        </div>
      </dl>

      {(
        [
          ["morning", schedule.morning],
          ["night", schedule.night],
        ] as const
      ).map(([key, picks]) => (
        <section key={key} className="rounded-lg bg-white p-4">
          <H className="text-lg font-semibold">{copy.results[key]}</H>
          <ol className="mt-2">
            {picks.map((p) => (
              <PickRow key={`${key}-${p.offerId}`} pick={p} routineId={routineId} />
            ))}
          </ol>
        </section>
      ))}

      {result.notes.length > 0 && (
        <ul className="list-disc pl-5 text-sm text-muted">
          {result.notes.map((n, i) => (
            <li key={i}>
              {n.kind === "targeted_blocked"
                ? copy.results.notes.targeted_blocked
                : fill(copy.results.notes[n.kind], { concern: copy.labels.concern[n.concern] })}
            </li>
          ))}
        </ul>
      )}

      <p className="text-sm text-muted">{copy.results.perMonthNote}</p>
    </div>
  );
}
