import type { Profile } from "./engine";

/**
 * Profiles behind the three sample routines. Assumed from the brief's totals; confirm against the
 * draft site (docs/PLAN.md, open question 1).
 */
export const SAMPLE_PROFILES: readonly { id: string; profile: Profile }[] = [
  {
    id: "under-499",
    profile: {
      skinType: "combination",
      concerns: ["dryness"],
      sensitive: false,
      budgetPaise: 49900,
      dermFlags: [],
    },
  },
  {
    id: "under-999",
    profile: {
      skinType: "oily",
      concerns: ["oil_control", "acne_prone"],
      sensitive: false,
      budgetPaise: 99900,
      dermFlags: [],
    },
  },
  {
    id: "under-1999",
    profile: {
      skinType: "dry",
      concerns: ["dark_spots", "dryness"],
      sensitive: false,
      budgetPaise: 199900,
      dermFlags: [],
    },
  },
];
