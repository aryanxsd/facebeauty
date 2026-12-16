import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import type { RoutineResult } from "@routinefit/core";
import { schema } from "@routinefit/db";
import { Page } from "@/components/Page";
import { RoutineView } from "@/components/RoutineView";
import { getCopy } from "@/i18n";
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
    .select({ id: schema.routineRequests.id, result: schema.routineRequests.result })
    .from(schema.routineRequests)
    .where(eq(schema.routineRequests.id, parsed.data))
    .limit(1);
  if (!row) notFound();

  // Snapshot written by createRoutine with the engine's own type.
  const result = row.result as RoutineResult;
  const copy = getCopy();

  return (
    <Page title={copy.results.title}>
      <RoutineView result={result} routineId={row.id} />
      {result.status !== "unavailable" && <LeadForm routineId={row.id} />}
      <section className="flex flex-col gap-2 rounded-lg bg-white p-4 text-sm">
        <p>{copy.results.affiliateDisclosure}</p>
        <p>{copy.results.priceNote}</p>
        <p>{copy.common.notMedicalAdvice}</p>
      </section>
      <p>
        <Link
          href="/get-my-routine"
          className="inline-flex min-h-11 items-center font-medium text-brand-dark underline"
        >
          {copy.results.startOver}
        </Link>
      </p>
    </Page>
  );
}
