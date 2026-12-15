import type { Metadata } from "next";
import { SAMPLE_PROFILES, buildRoutine } from "@routinefit/core";
import { loadCatalogOffers } from "@routinefit/db";
import { Page } from "@/components/Page";
import { RoutineView } from "@/components/RoutineView";
import { getServerEnv } from "@/env";
import { getCopy } from "@/i18n";
import { getDb } from "@/server/db";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: getCopy().samples.title };

export default async function SampleRoutinesPage() {
  const copy = getCopy();
  const offers = await loadCatalogOffers(getDb());
  const opts = { now: new Date(), staleDays: getServerEnv().STALE_OFFER_DAYS };

  return (
    <Page title={copy.samples.title}>
      <p className="text-lg">{copy.samples.intro}</p>
      {SAMPLE_PROFILES.map(({ id, profile }) => {
        const card = copy.samples.cards[id as keyof typeof copy.samples.cards];
        const result = buildRoutine(profile, offers, opts);
        return (
          <section key={id} aria-labelledby={`sample-${id}`} className="flex flex-col gap-3">
            <h2 id={`sample-${id}`} className="text-2xl font-semibold">
              {card.title}
            </h2>
            <p className="text-muted">
              {copy.samples.profileLabel}: {card.profile}
            </p>
            {result.status === "ok" ? (
              <RoutineView result={result} headingLevel={3} />
            ) : (
              <p className="rounded-lg bg-white p-4">{copy.samples.unavailable}</p>
            )}
          </section>
        );
      })}
      <p className="text-sm text-muted">{copy.results.affiliateDisclosure}</p>
    </Page>
  );
}
