import type { Metadata } from "next";
import { Page } from "@/components/Page";
import { getCopy } from "@/i18n";

export const metadata: Metadata = { title: getCopy().faq.title };

export default function FaqPage() {
  const copy = getCopy();
  return (
    <Page title={copy.faq.title}>
      <div className="flex flex-col gap-3">
        {copy.faq.items.map((item) => (
          <details key={item.q} className="rounded-lg bg-white p-4">
            <summary className="flex min-h-11 cursor-pointer items-center font-semibold">
              {item.q}
            </summary>
            <p className="mt-2">{item.a}</p>
          </details>
        ))}
      </div>
    </Page>
  );
}
