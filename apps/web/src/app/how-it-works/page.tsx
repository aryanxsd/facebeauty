import type { Metadata } from "next";
import Link from "next/link";
import { Page } from "@/components/Page";
import { getCopy } from "@/i18n";

export const metadata: Metadata = { title: getCopy().how.title };

export default function HowItWorksPage() {
  const copy = getCopy();
  return (
    <Page title={copy.how.title}>
      <p className="text-lg">{copy.how.intro}</p>
      <ol className="flex flex-col gap-3">
        {copy.how.steps.map((s) => (
          <li key={s.title} className="rounded-lg bg-white p-4">
            <h2 className="font-semibold">{s.title}</h2>
            <p className="mt-1">{s.body}</p>
          </li>
        ))}
      </ol>
      <section>
        <h2 className="text-xl font-semibold">{copy.how.honestyTitle}</h2>
        <p className="mt-1">{copy.how.honestyBody}</p>
      </section>
      <section>
        <h2 className="text-xl font-semibold">{copy.how.dermTitle}</h2>
        <p className="mt-1">{copy.how.dermBody}</p>
      </section>
      <p>
        <Link
          href="/get-my-routine"
          className="inline-flex min-h-11 items-center rounded-md bg-brand-dark px-5 font-semibold text-white"
        >
          {copy.home.cta}
        </Link>
      </p>
    </Page>
  );
}
