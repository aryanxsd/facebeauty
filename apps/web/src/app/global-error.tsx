"use client";

import { getCopy } from "@/i18n";
import "./globals.css";

// Last-resort page when the root layout itself fails.
export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const e = getCopy().errors;
  return (
    <html lang="en">
      <body>
        <main id="main" className="mx-auto flex max-w-3xl flex-col gap-4 px-5 py-10">
          <h1 className="text-3xl font-semibold">{e.title}</h1>
          <p>{e.body}</p>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={reset}
              className="inline-flex min-h-11 items-center rounded-md bg-brand-dark px-4 font-semibold text-white"
            >
              {e.retry}
            </button>
            {/* A plain link: the app's router may be the thing that broke. */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a
              href="/"
              className="inline-flex min-h-11 items-center rounded-md border border-brand-dark px-4 font-semibold text-brand-dark"
            >
              {e.home}
            </a>
          </div>
        </main>
      </body>
    </html>
  );
}
