import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { formatPaise, type RoutineResult } from "@routinefit/core";
import { schema } from "@routinefit/db";
import { Page } from "@/components/Page";
import { RoutineView } from "@/components/RoutineView";
import { fill, getCopy } from "@/i18n";
import { getDb } from "@/server/db";
import { LeadForm } from "./LeadForm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: getCopy().results.title,
  robots: { index: false, follow: false },
};

export default async function RoutinePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const parsed = z.uuid().safeParse(id);
  if (!parsed.success) notFound();

  const [row] = await getDb()
    .select({
      id: schema.routineRequests.id,
      result: schema.routineRequests.result,
      skinType: schema.routineRequests.skinType,
      concerns: schema.routineRequests.concerns,
      sensitive: schema.routineRequests.sensitive,
      budgetPaise: schema.routineRequests.budgetPaise,
    })
    .from(schema.routineRequests)
    .where(eq(schema.routineRequests.id, parsed.data))
    .limit(1);
  if (!row) notFound();

  // Snapshot written by createRoutine with the engine's own type.
  const result = row.result as RoutineResult;
  const copy = getCopy();

  return (
    <Page title={copy.results.title}>
      <div
        className="-mt-2 flex animate-rise flex-wrap items-center gap-2"
        aria-label={copy.results.builtFor}
      >
        <span className="text-sm font-semibold text-muted">{copy.results.builtFor}</span>
        <span className="sticker bg-sky">{copy.labels.skinType[row.skinType]}</span>
        {row.concerns.map((c) => (
          <span key={c} className="sticker bg-pink">
            {copy.labels.concern[c]}
          </span>
        ))}
        {row.sensitive && <span className="sticker bg-butter">{copy.results.sensitiveChip}</span>}
        <span className="sticker bg-lime">
          {fill(copy.results.budgetChip, { amount: formatPaise(row.budgetPaise) })}
        </span>
      </div>
      <RoutineView result={result} routineId={row.id} />
      {result.status !== "unavailable" && <LeadForm routineId={row.id} />}
      <section className="card flex flex-col gap-2 text-sm">
        <p>{copy.results.affiliateDisclosure}</p>
        <p>{copy.results.priceNote}</p>
        <p>{copy.common.notMedicalAdvice}</p>
      </section>
      <p>
        <Link href="/get-my-routine" className="btn-secondary">
          {copy.results.startOver}
        </Link>
      </p>
    </Page>
  );
}
