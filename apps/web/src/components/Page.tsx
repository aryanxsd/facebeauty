export function Page({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main id="main" className="mx-auto flex max-w-3xl flex-col gap-5 px-5 py-8">
      <h1 className="text-3xl font-semibold leading-tight">{title}</h1>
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
    <div className="flex flex-col gap-5">
      {sections.map((s) => (
        <section key={s.h}>
          <h2 className="text-xl font-semibold">{s.h}</h2>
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
