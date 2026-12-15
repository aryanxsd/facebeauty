import type { Reason } from "@routinefit/core";
import { fill, getCopy } from "@/i18n";

const dateFmt = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Kolkata",
});

/** e.g. "13 Dec 2026", always in India time. */
export function formatCheckedDate(iso: string): string {
  return dateFmt.format(new Date(iso));
}

export function formatSize(value: number, unit: string): string {
  return `${Number.isInteger(value) ? value : value.toFixed(1)} ${unit}`;
}

export function reasonText(r: Reason): string {
  const copy = getCopy();
  switch (r.kind) {
    case "skin_type":
      return fill(copy.reasons.skin_type, { skinType: copy.labels.skinType[r.skinType] });
    case "concern":
      return fill(copy.reasons.concern, { concern: copy.labels.concern[r.concern] });
    case "fragrance_free":
      return copy.reasons.fragrance_free;
    case "spf":
      return fill(copy.reasons.spf, { spf: r.spf });
    case "preferred_store":
      return copy.reasons.preferred_store;
  }
}

/** Hard rule 8: affiliate/outbound product links. */
export const PRODUCT_LINK_REL = "sponsored nofollow noopener";
