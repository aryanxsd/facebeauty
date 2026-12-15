// Hard rule 3: cosmetic language only. These words must not appear in user-facing copy.
// The check is case-insensitive and matches whole words (so "treats" and "treated" also match
// via the word-stem patterns below).

export const BANNED_PATTERNS: readonly { word: string; pattern: RegExp }[] = [
  { word: "treat", pattern: /\btreat(s|ed|ing|ment|ments)?\b/i },
  { word: "cure", pattern: /\bcur(e|es|ed|ing)\b/i },
  { word: "heal", pattern: /\bheal(s|ed|ing)?\b/i },
  { word: "diagnose", pattern: /\bdiagnos(e|es|ed|ing|is|tic)\b/i },
  { word: "prescription", pattern: /\bprescription(s)?\b/i },
  { word: "clinically proven", pattern: /\bclinically[\s-]+proven\b/i },
];

/**
 * Exact phrases that are allowed even though they contain a banned word, because they state what
 * the app does NOT do (needed on the disclaimer page). Each needs a reason. Keep this list tiny.
 * "clinically proven" may be added here only together with a cited source.
 */
export const ALLOWED_PHRASES: readonly { phrase: string; reason: string }[] = [
  {
    phrase: "does not diagnose, treat or cure",
    reason: "Disclaimer: states the app is not medical.",
  },
  {
    phrase: "prescription-only products",
    reason: "Disclaimer: states we never show prescription-only products.",
  },
];

export interface BannedWordHit {
  word: string;
  match: string;
  text: string;
}

/** Returns every banned word found in `text`, after removing allowed phrases. */
export function findBannedWords(text: string): BannedWordHit[] {
  let cleaned = text;
  for (const { phrase } of ALLOWED_PHRASES) {
    cleaned = cleaned.split(new RegExp(escapeRegExp(phrase), "gi")).join(" ");
  }
  const hits: BannedWordHit[] = [];
  for (const { word, pattern } of BANNED_PATTERNS) {
    const m = cleaned.match(pattern);
    if (m) hits.push({ word, match: m[0], text });
  }
  return hits;
}

/** Walks any nested object/array of strings and returns every string with its key path. */
export function collectStrings(value: unknown, path = ""): { path: string; text: string }[] {
  if (typeof value === "string") return [{ path, text: value }];
  if (Array.isArray(value)) {
    return value.flatMap((v, i) => collectStrings(v, `${path}[${i}]`));
  }
  if (value !== null && typeof value === "object") {
    return Object.entries(value).flatMap(([k, v]) => collectStrings(v, path ? `${path}.${k}` : k));
  }
  return [];
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
