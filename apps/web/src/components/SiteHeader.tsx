import Link from "next/link";
import { getCopy } from "@/i18n";

export function SiteHeader() {
  const copy = getCopy();
  const links = [
    { href: "/how-it-works", label: copy.nav.howItWorks },
    { href: "/sample-routines", label: copy.nav.samples },
    { href: "/faq", label: copy.nav.faq },
  ];
  return (
    <header className="border-b border-black/10 bg-white">
      <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-2 px-5 py-2">
        <Link
          href="/"
          className="inline-flex min-h-11 items-center text-lg font-bold text-brand-dark"
        >
          {copy.site.name}
        </Link>
        <nav aria-label={copy.nav.label} className="flex flex-wrap items-center gap-x-4">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="inline-flex min-h-11 items-center text-sm">
              {l.label}
            </Link>
          ))}
          <Link
            href="/get-my-routine"
            className="inline-flex min-h-11 items-center rounded-md bg-brand-dark px-3 text-sm font-semibold text-white"
          >
            {copy.nav.cta}
          </Link>
        </nav>
      </div>
    </header>
  );
}
