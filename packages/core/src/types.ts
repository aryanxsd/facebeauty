// Domain vocabulary shared by every package. Pure data, no I/O.

export const STEPS = ["cleanser", "moisturiser", "sunscreen", "serum", "spot"] as const;
export type Step = (typeof STEPS)[number];

export const BASIC_STEPS = [
  "cleanser",
  "moisturiser",
  "sunscreen",
] as const satisfies readonly Step[];
export const TARGETED_STEPS = ["serum", "spot"] as const satisfies readonly Step[];

export const SKIN_TYPES = ["oily", "dry", "combination", "normal"] as const;
export type SkinType = (typeof SKIN_TYPES)[number];

export const CONCERNS = [
  "acne_prone",
  "dark_spots",
  "dullness",
  "dark_circles",
  "sensitivity",
  "oil_control",
  "dryness",
] as const;
export type Concern = (typeof CONCERNS)[number];

export const UNSUITABLE_FOR = ["sensitive"] as const;
export type UnsuitableFor = (typeof UNSUITABLE_FOR)[number];

export const SIZE_UNITS = ["ml", "g"] as const;
export type SizeUnit = (typeof SIZE_UNITS)[number];

export const EVENT_NAMES = [
  "start",
  "photo_used",
  "photo_skipped",
  "routine_shown",
  "product_click",
  "lead_saved",
] as const;
export type EventName = (typeof EVENT_NAMES)[number];

export const LEAD_CHANNELS = ["email", "whatsapp"] as const;
export type LeadChannel = (typeof LEAD_CHANNELS)[number];

/** Minimum SPF for the sunscreen step. */
export const MIN_SPF = 30;

/** Money is always integer paise. 1 rupee = 100 paise. */
export type Paise = number;
