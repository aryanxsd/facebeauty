import Link from "next/link";
import { ProductArt } from "@/components/ProductArt";
import { getCopy } from "@/i18n";

const POINT_BG = ["bg-lime", "bg-sky", "bg-pink", "bg-butter"] as const;

/** Hero illustration: a budget meter and three floating packs. No prices, so it can't go stale. */
function HeroVisual() {
  const v = getCopy().home.visual;
  return (
    <figure className="relative mx-auto w-full max-w-sm" aria-hidden="true">
      <div className="card relative z-10 rotate-2 bg-white pt-14">
        <p className="text-right text-sm font-semibold text-muted">{v.budget}</p>
        <div className="mt-2 h-4 overflow-hidden rounded-full border-2 border-ink bg-paper">
          <div className="h-full w-[86%] rounded-full bg-lime" />
        </div>
        <ul className="mt-4 flex flex-col gap-2">
          {v.steps.map((s, i) => (
            <li
              key={s}
              className="flex items-center justify-between rounded-2xl bg-paper px-3 py-2"
            >
              <span className="flex items-center gap-2 font-semibold">
                <span className="flex size-6 items-center justify-center rounded-full bg-ink text-xs font-bold text-white">
                  {i + 1}
                </span>
                {s}
              </span>
              <span className="rounded-full bg-lime px-2 py-0.5 text-xs font-bold">✓ {v.fits}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className="absolute -left-6 -top-10 z-20 size-24 animate-float rounded-3xl border-2 border-ink bg-sky p-1 shadow-[var(--shadow-pop)] [--tilt:-8deg]">
        <ProductArt step="cleanser" brand={v.packs.cleanser} className="size-full" />
      </div>
      <div className="absolute -right-4 -top-6 z-20 size-20 animate-float rounded-3xl border-2 border-ink bg-pink p-1 shadow-[var(--shadow-pop)] [--tilt:6deg] [animation-delay:1.2s]">
        <ProductArt step="serum" brand={v.packs.serum} className="size-full" />
      </div>
      <div className="absolute -bottom-8 -right-2 z-20 size-24 animate-float rounded-3xl border-2 border-ink bg-coral p-1 shadow-[var(--shadow-pop)] [--tilt:-4deg] [animation-delay:2.4s]">
        <ProductArt step="sunscreen" brand={v.packs.sunscreen} className="size-full" />
      </div>
    </figure>
  );
}

export default function HomePage() {
  const copy = getCopy();
  const h = copy.home;
  return (
    <main id="main" className="mx-auto flex max-w-5xl flex-col gap-16 px-5 pb-16 pt-8 sm:pt-14">
      <section className="grid items-center gap-14 md:grid-cols-[1.15fr_1fr]">
        <div className="flex animate-rise flex-col gap-5">
          <ul className="flex flex-wrap gap-2">
            {h.stickers.map((s, i) => (
              <li key={s} className={`sticker ${["bg-lime", "bg-pink", "bg-sky"][i % 3]}`}>
                {s}
              </li>
            ))}
          </ul>
          <h1 className="text-5xl font-extrabold leading-[0.95] sm:text-6xl">
            {h.headingStart}{" "}
            <span className="relative whitespace-nowrap">
              <span className="absolute inset-x-[-4px] bottom-1 top-[45%] -z-10 -rotate-1 rounded-lg bg-lime" />
              {h.headingHighlight}
            </span>
          </h1>
          <p className="max-w-xl text-lg text-muted">{h.intro}</p>
          <div className="flex flex-wrap items-center gap-3">
            <Link href="/get-my-routine" className="btn-primary px-7 text-lg">
              {h.cta}
            </Link>
            <Link href="/sample-routines" className="btn-secondary">
              {h.secondary}
            </Link>
          </div>
          <p className="text-sm font-semibold text-muted">{h.ctaNote}</p>
        </div>
        <div className="px-6 pb-8 pt-10 md:px-0">
          <HeroVisual />
        </div>
      </section>

      <section aria-labelledby="steps-heading" className="flex flex-col gap-5">
        <h2 id="steps-heading" className="text-3xl font-extrabold sm:text-4xl">
          {h.stepsHeading}
        </h2>
        <ol className="grid gap-4 md:grid-cols-3">
          {h.steps.map((s, i) => (
            <li key={s.title} className="card flex flex-col gap-2">
              <span className="font-display text-5xl font-extrabold text-brand">{i + 1}</span>
              <h3 className="text-xl font-extrabold">{s.title}</h3>
              <p className="text-muted">{s.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="compare-heading" className="grid items-center gap-8 md:grid-cols-2">
        <div className="flex flex-col gap-3">
          <h2 id="compare-heading" className="text-3xl font-extrabold sm:text-4xl">
            {h.compare.heading}
          </h2>
          <p className="text-lg text-muted">{h.compare.body}</p>
        </div>
        <figure className="card -rotate-1 bg-paper" aria-hidden="true">
          <ul className="flex flex-col gap-2">
            {h.compare.rows.map((name, i) => (
              <li
                key={name}
                className={`flex min-h-12 items-center justify-between rounded-2xl px-4 font-semibold ${i === 0 ? "border-2 border-ink bg-lime" : "bg-white"}`}
              >
                <span className="flex items-center gap-2">
                  {name}
                  {i === 0 && (
                    <span className="rounded-full bg-ink px-2 py-0.5 text-[11px] font-bold uppercase text-white">
                      {h.compare.cheapest}
                    </span>
                  )}
                </span>
                <span className="flex gap-1" aria-hidden="true">
                  {Array.from({ length: i + 2 }, (_, k) => (
                    <span key={k} className="h-3 w-3 rounded-full bg-ink/70" />
                  ))}
                </span>
              </li>
            ))}
          </ul>
          <figcaption className="mt-3 text-center text-xs font-semibold text-muted">
            {h.compare.caption}
          </figcaption>
        </figure>
      </section>

      <section aria-labelledby="why" className="flex flex-col gap-5">
        <h2 id="why" className="text-3xl font-extrabold sm:text-4xl">
          {h.pointsHeading}
        </h2>
        <ul className="grid gap-4 sm:grid-cols-2">
          {h.points.map((p, i) => (
            <li key={p.title} className={`card ${POINT_BG[i % POINT_BG.length]}`}>
              <h3 className="text-xl font-extrabold">{p.title}</h3>
              <p className="mt-1">{p.body}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="card flex flex-col items-start gap-4 bg-brand-dark text-white sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-2xl font-extrabold sm:text-3xl">{h.finalHeading}</h2>
        <Link
          href="/get-my-routine"
          className="btn shrink-0 bg-lime px-7 text-lg text-ink shadow-[4px_4px_0_0_#fff]"
        >
          {h.cta}
        </Link>
      </section>
    </main>
  );
}
