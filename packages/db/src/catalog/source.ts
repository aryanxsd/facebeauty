import type { OfferInput } from "./offer-input";

/**
 * A place products and prices come from. Hard rule 5: only manual entry or official feeds/APIs we
 * are allowed to use. Never a scraper.
 */
export interface CatalogSource {
  id: string;
  description: string;
  /** Someone has read this source's terms and confirmed we may use it this way. */
  termsChecked: boolean;
  fetchOffers(): Promise<OfferInput[]>;
}

export class TermsNotCheckedError extends Error {
  constructor(sourceId: string) {
    super(`Catalog source "${sourceId}" has termsChecked=false and will not run.`);
    this.name = "TermsNotCheckedError";
  }
}

/** The only way to read a source. Refuses any source whose terms have not been checked. */
export async function runSource(source: CatalogSource): Promise<OfferInput[]> {
  if (!source.termsChecked) throw new TermsNotCheckedError(source.id);
  return source.fetchOffers();
}
