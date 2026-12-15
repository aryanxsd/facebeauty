import type { OfferInput } from "./offer-input";
import type { CatalogSource } from "./source";

/**
 * STUB — not implemented on purpose. Template for a future official feed or API source, e.g. an
 * affiliate network's product feed, or a retailer API once we qualify for access.
 *
 * Before implementing:
 *  1. Get Priyanshu's go-ahead (CLAUDE.md: no new network sources without asking).
 *  2. Read the program's terms and record what they allow in stores.terms_note.
 *  3. Only then set termsChecked = true.
 *
 * Rules: use only the documented feed/API endpoint with our own credentials (from env, server-only).
 * Never fetch or parse a retailer's web pages. Set offer.source = "feed:<name>" and checkedAt to the
 * time the feed says the price was valid (or fetch time if it gives none).
 */
export class FeedSourceStub implements CatalogSource {
  readonly id = "feed:example";
  readonly description = "Example affiliate product feed (not implemented)";
  readonly termsChecked = false;

  async fetchOffers(): Promise<OfferInput[]> {
    throw new Error("FeedSourceStub is a template and is not implemented.");
  }
}
