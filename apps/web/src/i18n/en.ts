// All user-facing copy lives here so Hindi can be added later as hi.ts with the same shape.
// The banned-words test (src/i18n/copy.test.ts) scans every string in this file.

export const en = {
  site: {
    name: "RoutineFit",
    tagline: "A simple skincare routine that fits your budget.",
  },
  home: {
    heading: "A simple skincare routine that fits your budget",
    intro:
      "Answer a few questions and get a morning and night routine with real products, store prices and a total that stays within your budget.",
    cta: "Get my routine",
    comingSoon: "We are building this right now. Check back soon.",
  },
  common: {
    notMedicalAdvice:
      "RoutineFit suggests skincare products. It is not medical advice and does not diagnose, treat or cure any condition.",
    skipToContent: "Skip to content",
  },
} as const;

export type Copy = typeof en;
