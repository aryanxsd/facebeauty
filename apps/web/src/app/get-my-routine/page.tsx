import type { Metadata } from "next";
import {
  DEFAULT_HINT_CONFIG,
  anyHintEnabled,
  applyHintOverrides,
  resolveHintSpec,
} from "@routinefit/skin";
import { loadActiveStores } from "@routinefit/db";
import { Page } from "@/components/Page";
import { getServerEnv } from "@/env";
import { getCopy } from "@/i18n";
import { getDb } from "@/server/db";
import { parseSrc } from "@/server/session";
import { Questionnaire } from "./Questionnaire";

export const metadata: Metadata = { title: getCopy().quiz.title };

export const dynamic = "force-dynamic";

export default async function GetMyRoutinePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const src = parseSrc(typeof sp.src === "string" ? sp.src : undefined);
  const copy = getCopy();
  // Hints are off unless SKIN_HINTS_OFF says otherwise. With every hint off, the photo step is
  // not offered at all, so no face is processed for nothing.
  const hintSpec = resolveHintSpec(getServerEnv().SKIN_HINTS_OFF);
  const photoEnabled = anyHintEnabled(applyHintOverrides(DEFAULT_HINT_CONFIG, hintSpec).config);
  return (
    <Page title={copy.quiz.title}>
      <Questionnaire
        src={src}
        hintsOff={hintSpec}
        photoEnabled={photoEnabled}
        stores={await loadActiveStores(getDb())}
      />
    </Page>
  );
}
