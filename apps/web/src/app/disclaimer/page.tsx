import type { Metadata } from "next";
import { LegalSections, Page } from "@/components/Page";
import { getCopy } from "@/i18n";

export const metadata: Metadata = { title: getCopy().legal.disclaimerTitle };

export default function DisclaimerPage() {
  const copy = getCopy();
  return (
    <Page title={copy.legal.disclaimerTitle}>
      <p className="sticker bg-butter">{copy.common.draftNotice}</p>
      <LegalSections sections={copy.legal.disclaimer} />
    </Page>
  );
}
