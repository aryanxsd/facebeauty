import { readFile } from "node:fs/promises";
import { basename } from "node:path";
import { csvRecords } from "./csv";
import { offerRowSchema, rowToOfferInput, type OfferInput } from "./offer-input";
import type { CatalogSource } from "./source";

export class CatalogValidationError extends Error {
  constructor(public readonly problems: string[]) {
    super(`Catalog CSV has ${problems.length} problem(s):\n${problems.join("\n")}`);
    this.name = "CatalogValidationError";
  }
}

/** Parses and validates CSV text. Throws with every problem listed, so a bad file imports nothing. */
export function parseOfferCsv(text: string): OfferInput[] {
  const problems: string[] = [];
  const inputs: OfferInput[] = [];
  for (const { line, record } of csvRecords(text)) {
    const parsed = offerRowSchema.safeParse(record);
    if (parsed.success) inputs.push(rowToOfferInput(parsed.data, "manual"));
    else {
      for (const issue of parsed.error.issues) {
        problems.push(`line ${line}: ${issue.path.join(".") || "row"}: ${issue.message}`);
      }
    }
  }
  if (problems.length > 0) throw new CatalogValidationError(problems);
  return inputs;
}

/** v1's only source: prices entered by hand into a CSV in data/. */
export class ManualCsvSource implements CatalogSource {
  readonly id: string;
  readonly description: string;
  readonly termsChecked = true; // our own hand-entered data

  constructor(private readonly filePath: string) {
    this.id = `manual-csv:${basename(filePath)}`;
    this.description = `Hand-entered prices from ${basename(filePath)}`;
  }

  async fetchOffers(): Promise<OfferInput[]> {
    return parseOfferCsv(await readFile(this.filePath, "utf8"));
  }
}
