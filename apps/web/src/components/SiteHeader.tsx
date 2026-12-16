import Link from "next/link";
import { getCopy } from "@/i18n";

function Logo() {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className="size-8">
      <rect width="32" height="32" rx="10" fill="#4c1d95" />
      <circle cx="16" cy="16" r="7.5" fill="none" stroke="#d4f87a" strokeWidth="3.5" />
      <circle cx="16" cy="16" r="2.5" fill="#d4f87a" />
    </svg>
  );
}

export function SiteHeader() {
  const copy = getCopy();
  const links = [
    { href: "/how-it-works", label: copy.nav.howItWorks },
    { href: "/sample-routines", label: copy.nav.samples },
    { href: "/faq", label: copy.nav.faq },
  ];
  return (
    <header className="sticky top-0 z-40 border-b-2 border-ink bg-paper/90 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-5 py-2">
        <Link
          href="/"
          className="flex min-h-11 items-center gap-2 font-display text-xl font-extrabold"
        >
          <Logo />
          {copy.site.name}
        </Link>
        <nav aria-label={copy.nav.label} className="flex items-center gap-1">
          <ul className="hidden items-center gap-1 sm:flex">
            {links.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  className="inline-flex min-h-11 items-center rounded-full px-3 text-sm font-semibold hover:bg-ink/5"
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
          <Link href="/get-my-routine" className="btn-primary min-h-11 px-4 text-sm">
            {copy.nav.cta}
          </Link>
        </nav>
      </div>
      {/* Small screens: the secondary links as a scrollable row. */}
      <ul className="mx-auto flex max-w-5xl gap-1 overflow-x-auto px-3 pb-2 sm:hidden">
        {links.map((l) => (
          <li key={l.href}>
            <Link
              href={l.href}
              className="inline-flex min-h-11 items-center whitespace-nowrap rounded-full border-2 border-ink/15 bg-white px-3 text-sm font-semibold"
            >
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </header>
  );
}
