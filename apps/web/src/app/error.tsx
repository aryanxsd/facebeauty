"use client";

import Link from "next/link";
import { Page } from "@/components/Page";
import { getCopy } from "@/i18n";

// Shown when a page fails to render. No error details reach the user (or any third party).
export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const e = getCopy().errors;
  return (
    <Page title={e.title}>
      <p>{e.body}</p>
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={reset}
          className="inline-flex min-h-11 items-center rounded-md bg-brand-dark px-4 font-semibold text-white"
        >
          {e.retry}
        </button>
        <Link
          href="/"
          className="inline-flex min-h-11 items-center rounded-md border border-brand-dark px-4 font-semibold text-brand-dark"
        >
          {e.home}
        </Link>
      </div>
    </Page>
  );
}
