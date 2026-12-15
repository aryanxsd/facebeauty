import Link from "next/link";
import { Page } from "@/components/Page";
import { getCopy } from "@/i18n";

export default function NotFound() {
  const copy = getCopy();
  return (
    <Page title={copy.notFound.title}>
      <p>{copy.notFound.body}</p>
      <p>
        <Link
          href="/"
          className="inline-flex min-h-11 items-center font-medium text-brand-dark underline"
        >
          {copy.notFound.home}
        </Link>
      </p>
    </Page>
  );
}
