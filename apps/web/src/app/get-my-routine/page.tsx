import type { Metadata } from "next";
import { Page } from "@/components/Page";
import { getCopy } from "@/i18n";
import { parseSrc } from "@/server/session";
import { Questionnaire } from "./Questionnaire";

export const metadata: Metadata = { title: getCopy().quiz.title };

export default async function GetMyRoutinePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const src = parseSrc(typeof sp.src === "string" ? sp.src : undefined);
  const copy = getCopy();
  return (
    <Page title={copy.quiz.title}>
      <Questionnaire src={src} />
    </Page>
  );
}
