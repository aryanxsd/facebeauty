import type { Metadata } from "next";
import { LegalSections, Page } from "@/components/Page";
import { getCopy } from "@/i18n";

export const metadata: Metadata = { title: getCopy().legal.disclaimerTitle };

export default function DisclaimerPage() {
  const copy = getCopy();
  return (
    <Page title={copy.legal.disclaimerTitle}>
      <p className="rounded-md bg-amber-50 p-3 font-medium">{copy.common.draftNotice}</p>
      <LegalSections sections={copy.legal.disclaimer} />
    </Page>
  );
}
