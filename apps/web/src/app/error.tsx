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
        <button type="button" onClick={reset} className="btn-primary">
          {e.retry}
        </button>
        <Link href="/" className="btn-secondary">
          {e.home}
        </Link>
      </div>
    </Page>
  );
}
