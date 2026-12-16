import Link from "next/link";
import { getCopy } from "@/i18n";

export function SiteFooter() {
  const copy = getCopy();
  return (
    <footer className="mt-16 border-t-2 border-ink bg-ink text-white">
      <div className="mx-auto flex max-w-5xl flex-col gap-4 px-5 py-8 text-sm">
        <p className="font-display text-2xl font-extrabold">{copy.site.name}</p>
        <nav aria-label={copy.footer.label} className="flex flex-wrap gap-x-2">
          {(
            [
              ["/about", copy.footer.about],
              ["/privacy", copy.footer.privacy],
              ["/disclaimer", copy.footer.disclaimer],
            ] as const
          ).map(([href, label]) => (
            <Link
              key={href}
              href={href}
              className="inline-flex min-h-11 items-center rounded-full px-3 font-semibold underline-offset-4 hover:underline"
            >
              {label}
            </Link>
          ))}
        </nav>
        <p className="text-white/80">{copy.common.notMedicalAdvice}</p>
        <p className="text-white/80">{copy.footer.note}</p>
      </div>
    </footer>
  );
}
