import { DEPTH_BANDS, type DepthBand } from "./color";

// Which photo hints are switched on, per depth band, and their thresholds.
// Thresholds are UNCALIBRATED starting points. Run the eval (docs/EVAL.md) and switch a hint off for
// any band where it agrees poorly with self-report.

export const HINT_IDS = ["dark_circles", "spots_redness", "shine"] as const;
export type HintId = (typeof HINT_IDS)[number];

export interface HintRule {
  enabledBands: readonly DepthBand[];
  /** Per-band threshold; meaning depends on the hint (see hints.ts). */
  threshold: Readonly<Record<DepthBand, number>>;
  experimental: boolean;
}

export type HintConfig = Readonly<Record<HintId, HintRule>>;

const allBands = (v: number) =>
  Object.fromEntries(DEPTH_BANDS.map((b) => [b, v])) as Record<DepthBand, number>;

export const DEFAULT_HINT_CONFIG: HintConfig = {
  // Cheek L* minus under-eye L*. Darker skin shows smaller absolute L* differences, so lower bars.
  dark_circles: {
    enabledBands: DEPTH_BANDS,
    threshold: { very_light: 8, light: 7, intermediate: 6, tan: 5, brown: 4, dark: 3 },
    experimental: false,
  },
  // Fraction of small skin cells that are noticeably redder or darker than their surroundings.
  spots_redness: {
    enabledBands: DEPTH_BANDS,
    threshold: allBands(0.08),
    experimental: true,
  },
  // Fraction of forehead pixels that are specular (bright, low colour).
  shine: {
    enabledBands: DEPTH_BANDS,
    threshold: allBands(0.04),
    experimental: false,
  },
};

/**
 * Switches hints off per band without a code change, e.g. from the server env SKIN_HINTS_OFF:
 *   "dark_circles:brown,dark;spots_redness:*"
 * Unknown hint ids or bands are ignored (and reported) rather than crashing the photo step.
 */
export function applyHintOverrides(
  base: HintConfig,
  spec: string | undefined,
): { config: HintConfig; ignored: string[] } {
  if (!spec?.trim()) return { config: base, ignored: [] };
  const ignored: string[] = [];
  const next: Record<HintId, HintRule> = { ...base };
  for (const part of spec.split(";")) {
    const [rawId, rawBands = ""] = part.split(":");
    const id = rawId?.trim() ?? "";
    if (!(HINT_IDS as readonly string[]).includes(id)) {
      if (id) ignored.push(id);
      continue;
    }
    const hint = id as HintId;
    const bands = rawBands.split(",").map((b) => b.trim());
    const off = new Set<DepthBand>();
    for (const b of bands) {
      if (b === "*") DEPTH_BANDS.forEach((d) => off.add(d));
      else if ((DEPTH_BANDS as readonly string[]).includes(b)) off.add(b as DepthBand);
      else if (b) ignored.push(`${hint}:${b}`);
    }
    next[hint] = {
      ...next[hint],
      enabledBands: next[hint].enabledBands.filter((b) => !off.has(b)),
    };
  }
  return { config: next, ignored };
}

/** Every hint off. The default until the fairness eval (docs/EVAL.md) shows a hint works for a band. */
export const ALL_HINTS_OFF = HINT_IDS.map((id) => `${id}:*`).join(";");

/**
 * Reads the SKIN_HINTS_OFF setting. Not set → all hints off (safe default).
 * "none" → nothing switched off. Anything else → that spec.
 */
export function resolveHintSpec(envValue: string | undefined): string {
  if (envValue === undefined) return ALL_HINTS_OFF;
  return envValue.trim().toLowerCase() === "none" ? "" : envValue;
}

/** True if at least one hint is on for at least one band. If not, the photo step isn't offered. */
export function anyHintEnabled(config: HintConfig): boolean {
  return HINT_IDS.some((id) => config[id].enabledBands.length > 0);
}
