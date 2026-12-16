// sRGB → CIELAB (D65) and the Individual Typology Angle (ITA).

export interface Lab {
  L: number;
  a: number;
  b: number;
}

const XN = 0.95047;
const YN = 1.0;
const ZN = 1.08883;

function toLinear(c8: number): number {
  const c = c8 / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function f(t: number): number {
  const d = 6 / 29;
  return t > d ** 3 ? Math.cbrt(t) : t / (3 * d * d) + 4 / 29;
}

export function srgbToLab(r: number, g: number, b: number): Lab {
  const R = toLinear(r);
  const G = toLinear(g);
  const B = toLinear(b);
  const X = 0.4124564 * R + 0.3575761 * G + 0.1804375 * B;
  const Y = 0.2126729 * R + 0.7151522 * G + 0.072175 * B;
  const Z = 0.0193339 * R + 0.119192 * G + 0.9503041 * B;
  const fx = f(X / XN);
  const fy = f(Y / YN);
  const fz = f(Z / ZN);
  return { L: 116 * fy - 16, a: 500 * (fx - fy), b: 200 * (fy - fz) };
}

export function chroma(lab: Lab): number {
  return Math.hypot(lab.a, lab.b);
}

/** Hue angle in degrees, 0–360. */
export function hueDeg(lab: Lab): number {
  const h = (Math.atan2(lab.b, lab.a) * 180) / Math.PI;
  return h < 0 ? h + 360 : h;
}

/** ITA° = arctan((L* − 50) / b*). Undefined (null) when b* is too small to be reliable. */
export function ita(lab: Lab): number | null {
  if (lab.b <= 1) return null;
  return (Math.atan((lab.L - 50) / lab.b) * 180) / Math.PI;
}

/**
 * Broad depth bands from ITA (Chardon et al., 1991 thresholds). Light and camera change this a lot;
 * we use it only for display and to switch hints on/off per band. Never as an identity label.
 */
export const DEPTH_BANDS = ["very_light", "light", "intermediate", "tan", "brown", "dark"] as const;
export type DepthBand = (typeof DEPTH_BANDS)[number];

export function depthBand(itaDeg: number): DepthBand {
  if (itaDeg > 55) return "very_light";
  if (itaDeg > 41) return "light";
  if (itaDeg > 28) return "intermediate";
  if (itaDeg > 10) return "tan";
  if (itaDeg > -30) return "brown";
  return "dark";
}
