import Link from "next/link";
import { getCopy } from "@/i18n";

export default function HomePage() {
  const copy = getCopy();
  return (
    <main id="main" className="mx-auto flex max-w-3xl flex-col gap-8 px-5 py-10">
      <section className="flex flex-col gap-4">
        <h1 className="text-3xl font-semibold leading-tight sm:text-4xl">{copy.home.heading}</h1>
        <p className="text-lg text-muted">{copy.home.intro}</p>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/get-my-routine"
            className="inline-flex min-h-11 items-center rounded-md bg-brand-dark px-5 font-semibold text-white"
          >
            {copy.home.cta}
          </Link>
          <Link
            href="/sample-routines"
            className="inline-flex min-h-11 items-center rounded-md border border-brand-dark px-5 font-semibold text-brand-dark"
          >
            {copy.home.secondary}
          </Link>
        </div>
      </section>
      <section aria-labelledby="why" className="flex flex-col gap-3">
        <h2 id="why" className="text-2xl font-semibold">
          {copy.home.pointsHeading}
        </h2>
        <ul className="grid gap-3 sm:grid-cols-2">
          {copy.home.points.map((p) => (
            <li key={p.title} className="rounded-lg bg-white p-4">
              <h3 className="font-semibold">{p.title}</h3>
              <p className="mt-1 text-muted">{p.body}</p>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
