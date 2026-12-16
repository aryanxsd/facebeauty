import type { Concern } from "@routinefit/core";
import { chroma, depthBand, hueDeg, ita, type DepthBand, type Lab } from "./color";
import { DEFAULT_HINT_CONFIG, type HintConfig, type HintId } from "./config";
import { faceGeometry, type FaceGeometry, type Landmark } from "./geometry";
import { cellMeans, median, meanLab, regionStats, type RGBAImage, type RegionStats } from "./image";

// Pure analysis: image pixels + landmarks in, quality verdict + "possible" hints out.
// No DOM, no network, no storage. Nothing here keeps a reference to the image.

export const QUALITY_ISSUES = [
  "no_face",
  "multiple_faces",
  "face_cut_off",
  "too_far",
  "not_facing_forward",
  "too_dark",
  "too_bright",
  "uneven_light",
  "colour_filter",
] as const;
export type QualityIssue = (typeof QUALITY_ISSUES)[number];

export const QUALITY_LIMITS = {
  minFaceWidthFraction: 0.3,
  maxYaw: 0.12,
  maxRollDeg: 12,
  pitchRange: [0.2, 0.7] as const,
  maxClippedDark: 0.15,
  maxClippedBright: 0.1,
  /** Relative L* difference between the two cheeks. Relative, so darker skin isn't rejected. */
  maxCheekImbalance: 0.25,
  minChroma: 4,
  skinHueRange: [10, 100] as const,
};

export interface Measures {
  tone: Lab;
  itaDeg: number | null;
  band: DepthBand | null;
  darkCircleDelta: number;
  spotFraction: number;
  shineFraction: number;
}

export interface Hint {
  id: HintId;
  experimental: boolean;
  /** Concern this hint pre-fills if the user answers Yes. Shine pre-fills nothing. */
  concern: Concern | null;
}

export type Analysis =
  | { ok: false; issues: QualityIssue[] }
  | {
      ok: true;
      measures: Measures;
      hints: Hint[];
      /** False when every hint is switched off for this photo's band (so "no hints" means nothing). */
      hintsEnabled: boolean;
    };

interface FaceStats {
  geo: FaceGeometry;
  face: RegionStats;
  forehead: RegionStats;
  leftCheek: RegionStats;
  rightCheek: RegionStats;
  leftUnderEye: RegionStats;
  rightUnderEye: RegionStats;
}

function stats(img: RGBAImage, lms: readonly Landmark[]): FaceStats | null {
  const geo = faceGeometry(lms, img.width, img.height);
  const step = Math.max(1, Math.round(geo.iod / 60));
  const r = geo.regions;
  const face = regionStats(img, geo.bbox, step * 2);
  const forehead = regionStats(img, r.forehead, step);
  const leftCheek = regionStats(img, r.leftCheek, step);
  const rightCheek = regionStats(img, r.rightCheek, step);
  const leftUnderEye = regionStats(img, r.leftUnderEye, step);
  const rightUnderEye = regionStats(img, r.rightUnderEye, step);
  if (!face || !forehead || !leftCheek || !rightCheek || !leftUnderEye || !rightUnderEye)
    return null;
  return { geo, face, forehead, leftCheek, rightCheek, leftUnderEye, rightUnderEye };
}

/** Quality gate: runs before any measurement. Returns every problem so we can say what to fix. */
export function checkQuality(
  img: RGBAImage,
  faces: readonly (readonly Landmark[])[],
): { issues: QualityIssue[]; stats: FaceStats | null } {
  if (faces.length === 0) return { issues: ["no_face"], stats: null };
  if (faces.length > 1) return { issues: ["multiple_faces"], stats: null };
  const lms = faces[0] ?? [];
  const s = stats(img, lms);
  if (!s) return { issues: ["face_cut_off"], stats: null };

  const L = QUALITY_LIMITS;
  const issues: QualityIssue[] = [];
  if (s.geo.cutOff) issues.push("face_cut_off");
  if (s.geo.bbox.w / img.width < L.minFaceWidthFraction) issues.push("too_far");
  if (
    Math.abs(s.geo.yaw) > L.maxYaw ||
    Math.abs(s.geo.rollDeg) > L.maxRollDeg ||
    s.geo.pitchRatio < L.pitchRange[0] ||
    s.geo.pitchRatio > L.pitchRange[1]
  ) {
    issues.push("not_facing_forward");
  }
  if (s.face.clippedDark > L.maxClippedDark) issues.push("too_dark");
  if (s.face.clippedBright > L.maxClippedBright) issues.push("too_bright");
  const lc = s.leftCheek.mean.L;
  const rc = s.rightCheek.mean.L;
  if (Math.abs(lc - rc) / Math.max(lc, rc, 1) > L.maxCheekImbalance) issues.push("uneven_light");
  const skin = meanLab([s.leftCheek.mean, s.rightCheek.mean, s.forehead.mean]);
  const h = hueDeg(skin);
  if (chroma(skin) < L.minChroma || h < L.skinHueRange[0] || h > L.skinHueRange[1]) {
    issues.push("colour_filter");
  }
  return { issues, stats: s };
}

/** Share of small cells noticeably redder or darker than the region's median cell. */
function spotFraction(img: RGBAImage, s: FaceStats): number {
  const cell = s.geo.iod * 0.06;
  const cells = [s.geo.regions.leftCheek, s.geo.regions.rightCheek, s.geo.regions.forehead].flatMap(
    (r) => {
      const cs = cellMeans(img, r, cell);
      const mA = median(cs.map((c) => c.a));
      const mL = median(cs.map((c) => c.L));
      return cs.map((c) => c.a > mA + 6 || c.L < mL - 8);
    },
  );
  return cells.length ? cells.filter(Boolean).length / cells.length : 0;
}

export function measure(img: RGBAImage, s: FaceStats): Measures {
  const tone = meanLab([s.leftCheek.mean, s.rightCheek.mean, s.forehead.mean]);
  const itaDeg = ita(tone);
  const cheekL = (s.leftCheek.mean.L + s.rightCheek.mean.L) / 2;
  const underEyeL = (s.leftUnderEye.mean.L + s.rightUnderEye.mean.L) / 2;
  return {
    tone,
    itaDeg,
    band: itaDeg === null ? null : depthBand(itaDeg),
    darkCircleDelta: cheekL - underEyeL,
    spotFraction: spotFraction(img, s),
    shineFraction: s.forehead.specular,
  };
}

const HINT_CONCERN: Record<HintId, Concern | null> = {
  dark_circles: "dark_circles",
  spots_redness: "dark_spots",
  shine: null,
};

/** Turns measures into "possible" hints. A hint is off when its band is switched off by config. */
export function deriveHints(m: Measures, config: HintConfig = DEFAULT_HINT_CONFIG): Hint[] {
  if (m.band === null) return []; // tone unreliable → no hints at all
  const band = m.band;
  const value: Record<string, number> = {
    dark_circles: m.darkCircleDelta,
    spots_redness: m.spotFraction,
    shine: m.shineFraction,
  };
  const hints: Hint[] = [];
  for (const id of Object.keys(config) as HintId[]) {
    const rule = config[id];
    if (!rule.enabledBands.includes(band)) continue;
    if ((value[id] ?? 0) > rule.threshold[band]) {
      hints.push({ id, experimental: rule.experimental, concern: HINT_CONCERN[id] });
    }
  }
  return hints;
}

export function analyzeFace(
  img: RGBAImage,
  faces: readonly (readonly Landmark[])[],
  config: HintConfig = DEFAULT_HINT_CONFIG,
): Analysis {
  const { issues, stats: s } = checkQuality(img, faces);
  if (issues.length > 0 || !s) return { ok: false, issues: issues.length ? issues : ["no_face"] };
  const measures = measure(img, s);
  const band = measures.band;
  const hintsEnabled =
    band !== null && Object.values(config).some((rule) => rule.enabledBands.includes(band));
  return { ok: true, measures, hints: deriveHints(measures, config), hintsEnabled };
}

export type HintAnswer = "yes" | "no" | "not_sure";

/** Only "yes" answers pre-fill a concern. "No" and "Not sure" change nothing. */
export function concernsFromAnswers(
  hints: readonly Hint[],
  answers: Readonly<Partial<Record<HintId, HintAnswer>>>,
): Concern[] {
  const out: Concern[] = [];
  for (const h of hints) {
    if (h.concern && answers[h.id] === "yes" && !out.includes(h.concern)) out.push(h.concern);
  }
  return out;
}
