import type { Metadata } from "next";
import { Page } from "@/components/Page";
import { getCopy } from "@/i18n";

export const metadata: Metadata = { title: getCopy().about.title };

export default function AboutPage() {
  const copy = getCopy();
  return (
    <Page title={copy.about.title}>
      {copy.about.body.map((p, i) => (
        <p key={i}>{p}</p>
      ))}
    </Page>
  );
}
