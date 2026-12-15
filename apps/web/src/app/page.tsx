import { getCopy } from "@/i18n";

export default function HomePage() {
  const copy = getCopy();
  return (
    <main id="main" className="mx-auto flex max-w-2xl flex-col gap-6 px-5 py-12">
      <h1 className="text-3xl font-semibold leading-tight">{copy.home.heading}</h1>
      <p className="text-lg text-muted">{copy.home.intro}</p>
      <p className="rounded-md bg-white p-4 text-base">{copy.home.comingSoon}</p>
      <p className="text-sm text-muted">{copy.common.notMedicalAdvice}</p>
    </main>
  );
}
