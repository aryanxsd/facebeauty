import type { Metadata } from "next";
import { LegalSections, Page } from "@/components/Page";
import { getCopy } from "@/i18n";

export const metadata: Metadata = { title: getCopy().legal.privacyTitle };

export default function PrivacyPage() {
  const copy = getCopy();
  return (
    <Page title={copy.legal.privacyTitle}>
      <p className="sticker bg-butter">{copy.common.draftNotice}</p>
      <p className="text-sm text-muted">{copy.legal.privacyUpdated}</p>
      <LegalSections sections={copy.legal.privacy} />
    </Page>
  );
}
