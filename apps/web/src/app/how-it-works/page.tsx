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
          <li key={s.title} className="card">
            <h2 className="text-xl font-extrabold">{s.title}</h2>
            <p className="mt-1">{s.body}</p>
          </li>
        ))}
      </ol>
      <section className="card bg-lime">
        <h2 className="text-xl font-extrabold">{copy.how.honestyTitle}</h2>
        <p className="mt-1">{copy.how.honestyBody}</p>
      </section>
      <section className="card bg-butter">
        <h2 className="text-xl font-extrabold">{copy.how.dermTitle}</h2>
        <p className="mt-1">{copy.how.dermBody}</p>
      </section>
      <p>
        <Link href="/get-my-routine" className="btn-primary">
          {copy.home.cta}
        </Link>
      </p>
    </Page>
  );
}
