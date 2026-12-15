import Link from "next/link";
import { getCopy } from "@/i18n";

export function SiteFooter() {
  const copy = getCopy();
  return (
    <footer className="mt-12 border-t border-black/10 bg-white">
      <div className="mx-auto flex max-w-3xl flex-col gap-3 px-5 py-6 text-sm text-muted">
        <nav aria-label={copy.footer.label} className="flex flex-wrap gap-x-4">
          <Link href="/about" className="inline-flex min-h-11 items-center">
            {copy.footer.about}
          </Link>
          <Link href="/privacy" className="inline-flex min-h-11 items-center">
            {copy.footer.privacy}
          </Link>
          <Link href="/disclaimer" className="inline-flex min-h-11 items-center">
            {copy.footer.disclaimer}
          </Link>
        </nav>
        <p>{copy.common.notMedicalAdvice}</p>
        <p>{copy.footer.note}</p>
      </div>
    </footer>
  );
}
