import { chroma, srgbToLab, type Lab } from "./color";

/** Same shape as the browser's ImageData, so tests can build images without a DOM. */
export interface RGBAImage {
  width: number;
  height: number;
  data: Uint8ClampedArray;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export function clampRect(r: Rect, img: Pick<RGBAImage, "width" | "height">): Rect | null {
  const x0 = Math.max(0, Math.floor(r.x));
  const y0 = Math.max(0, Math.floor(r.y));
  const x1 = Math.min(img.width, Math.ceil(r.x + r.w));
  const y1 = Math.min(img.height, Math.ceil(r.y + r.h));
  if (x1 - x0 < 2 || y1 - y0 < 2) return null;
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

export interface RegionStats {
  mean: Lab;
  medianL: number;
  pixels: number;
  /** Fraction of pixels with every channel ≤ 8 (crushed shadows). */
  clippedDark: number;
  /** Fraction of pixels with every channel ≥ 250 (blown highlights). */
  clippedBright: number;
  /** Fraction of pixels much brighter than the region median with low colour (specular shine). */
  specular: number;
}

/** Per-pixel Lab over a rect, with a step to keep it fast on large photos. */
export function regionStats(img: RGBAImage, rect: Rect, step = 1): RegionStats | null {
  const r = clampRect(rect, img);
  if (!r) return null;
  const Ls: number[] = [];
  const labs: Lab[] = [];
  let sumL = 0;
  let sumA = 0;
  let sumB = 0;
  let dark = 0;
  let bright = 0;
  for (let y = r.y; y < r.y + r.h; y += step) {
    for (let x = r.x; x < r.x + r.w; x += step) {
      const i = (y * img.width + x) * 4;
      const R = img.data[i] ?? 0;
      const G = img.data[i + 1] ?? 0;
      const B = img.data[i + 2] ?? 0;
      if (R <= 8 && G <= 8 && B <= 8) dark++;
      if (R >= 250 && G >= 250 && B >= 250) bright++;
      const lab = srgbToLab(R, G, B);
      labs.push(lab);
      Ls.push(lab.L);
      sumL += lab.L;
      sumA += lab.a;
      sumB += lab.b;
    }
  }
  const n = labs.length;
  if (n === 0) return null;
  const medianL = median(Ls);
  const specular = labs.filter((l) => l.L > medianL + 20 && chroma(l) < 12).length / n;
  return {
    mean: { L: sumL / n, a: sumA / n, b: sumB / n },
    medianL,
    pixels: n,
    clippedDark: dark / n,
    clippedBright: bright / n,
    specular,
  };
}

/** Splits a rect into square cells and returns each cell's mean Lab. */
export function cellMeans(img: RGBAImage, rect: Rect, cell: number): Lab[] {
  const r = clampRect(rect, img);
  if (!r) return [];
  const size = Math.max(2, Math.round(cell));
  const out: Lab[] = [];
  for (let cy = r.y; cy + size <= r.y + r.h; cy += size) {
    for (let cx = r.x; cx + size <= r.x + r.w; cx += size) {
      const s = regionStats(img, { x: cx, y: cy, w: size, h: size });
      if (s) out.push(s.mean);
    }
  }
  return out;
}

export function median(values: readonly number[]): number {
  if (values.length === 0) return Number.NaN;
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? (s[mid] ?? 0) : ((s[mid - 1] ?? 0) + (s[mid] ?? 0)) / 2;
}

/** Averages several Lab values, weighted equally. */
export function meanLab(values: readonly Lab[]): Lab {
  const n = values.length || 1;
  return {
    L: values.reduce((s, v) => s + v.L, 0) / n,
    a: values.reduce((s, v) => s + v.a, 0) / n,
    b: values.reduce((s, v) => s + v.b, 0) / n,
  };
}
