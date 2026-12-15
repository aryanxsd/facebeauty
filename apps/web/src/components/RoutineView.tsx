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

function PickRow({ pick, routineId }: { pick: RoutinePick; routineId?: string }) {
  const copy = getCopy();
  return (
    <li className="flex flex-col gap-1 border-t border-black/10 py-3 first:border-t-0">
      <p className="text-sm font-medium uppercase tracking-wide text-brand-dark">
        {copy.labels.step[pick.step]}
      </p>
      <p className="font-semibold">
        {pick.brand} {pick.productName}{" "}
        <span className="font-normal text-muted">{formatSize(pick.sizeValue, pick.sizeUnit)}</span>
      </p>
      <p>
        <span className="text-lg font-semibold">{formatPaise(pick.pricePaise)}</span>
        {pick.mrpPaise !== null && pick.mrpPaise > pick.pricePaise && (
          <span className="ml-2 text-sm text-muted line-through">
            {fill(copy.results.mrp, { mrp: formatPaise(pick.mrpPaise) })}
          </span>
        )}
      </p>
      <ul className="flex flex-wrap gap-2 text-sm">
        {pick.reasons.map((r, i) => (
          <li key={i} className="rounded-full bg-brand/10 px-2 py-0.5 text-brand-dark">
            {reasonText(r)}
          </li>
        ))}
      </ul>
      <p className="text-sm text-muted">
        {fill(copy.results.checked, { date: formatCheckedDate(pick.checkedAt) })}
      </p>
      <p>
        <a
          href={goHref(pick.offerId, routineId)}
          rel={PRODUCT_LINK_REL}
          target="_blank"
          className="inline-flex min-h-11 items-center font-medium text-brand-dark underline underline-offset-2"
        >
          {fill(copy.results.buyAt, { store: pick.storeName })}
          {pick.isAffiliate && <span className="ml-1 text-sm">{copy.results.affiliateNote}</span>}
        </a>
      </p>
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
