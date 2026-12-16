export function Page({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main id="main" className="mx-auto flex max-w-3xl flex-col gap-6 px-5 pb-10 pt-8">
      <h1 className="animate-rise text-4xl font-extrabold leading-tight sm:text-5xl">{title}</h1>
      {children}
    </main>
  );
}

export function LegalSections({
  sections,
}: {
  sections: readonly { h: string; p: readonly string[] }[];
}) {
  return (
    <div className="flex flex-col gap-4">
      {sections.map((s) => (
        <section key={s.h} className="card">
          <h2 className="text-xl font-extrabold">{s.h}</h2>
          {s.p.map((para, i) => (
            <p key={i} className="mt-2">
              {para}
            </p>
          ))}
        </section>
      ))}
    </div>
  );
}
