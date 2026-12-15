import type { Metadata } from "next";
import { LegalSections, Page } from "@/components/Page";
import { getCopy } from "@/i18n";

export const metadata: Metadata = { title: getCopy().legal.privacyTitle };

export default function PrivacyPage() {
  const copy = getCopy();
  return (
    <Page title={copy.legal.privacyTitle}>
      <p className="rounded-md bg-amber-50 p-3 font-medium">{copy.common.draftNotice}</p>
      <p className="text-sm text-muted">{copy.legal.privacyUpdated}</p>
      <LegalSections sections={copy.legal.privacy} />
    </Page>
  );
}
