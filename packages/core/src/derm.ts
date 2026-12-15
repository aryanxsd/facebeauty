import type { Concern } from "./types";

// Hard rule 4: answers that mean "see a dermatologist".

export const DERM_FLAGS = [
  "painful_lumps", // painful or deep lumps
  "scarring_acne", // acne that leaves scars
  "sudden_changes", // sudden or spreading changes
  "changing_spot", // a mole or spot that bleeds, itches or changes
  "broken_skin", // broken, weeping or very irritated skin
] as const;
export type DermFlag = (typeof DERM_FLAGS)[number];

/**
 * Which concerns a flag blocks targeted products for. "all" means no targeted product at all.
 * Conservative by design: when a flag touches a concern, we don't suggest an active product for it.
 * See docs/DECISIONS.md ("Dermatologist rule mapping").
 */
export const DERM_BLOCKS: Readonly<Record<DermFlag, readonly Concern[] | "all">> = {
  painful_lumps: ["acne_prone", "oil_control"],
  scarring_acne: ["acne_prone", "oil_control", "dark_spots"],
  sudden_changes: "all",
  changing_spot: ["dark_spots"],
  broken_skin: "all",
};

export interface DermOutcome {
  seeDermatologist: boolean;
  blockAllTargeted: boolean;
  blockedConcerns: ReadonlySet<Concern>;
  /** Broken or irritated skin: pick gentle (fragrance-free) basics as if sensitive. */
  forceGentle: boolean;
}

export function evaluateDerm(flags: readonly DermFlag[]): DermOutcome {
  const blocked = new Set<Concern>();
  let blockAll = false;
  for (const flag of flags) {
    const rule = DERM_BLOCKS[flag];
    if (rule === "all") blockAll = true;
    else rule.forEach((c) => blocked.add(c));
  }
  return {
    seeDermatologist: flags.length > 0,
    blockAllTargeted: blockAll,
    blockedConcerns: blocked,
    forceGentle: flags.includes("broken_skin"),
  };
}
