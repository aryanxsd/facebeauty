// Test helper: a synthetic "face" — flat colour plus hand-placed landmarks. No real person.
import { LM, type Landmark } from "./geometry";
import type { RGBAImage, Rect } from "./image";

export type RGB = readonly [number, number, number];

export const SIZE = 400;

export function solidImage(rgb: RGB, size = SIZE): RGBAImage {
  const data = new Uint8ClampedArray(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    data[i * 4] = rgb[0];
    data[i * 4 + 1] = rgb[1];
    data[i * 4 + 2] = rgb[2];
    data[i * 4 + 3] = 255;
  }
  return { width: size, height: size, data };
}

export function paint(img: RGBAImage, r: Rect, rgb: RGB): void {
  for (let y = Math.max(0, Math.floor(r.y)); y < Math.min(img.height, r.y + r.h); y++) {
    for (let x = Math.max(0, Math.floor(r.x)); x < Math.min(img.width, r.x + r.w); x++) {
      const i = (y * img.width + x) * 4;
      img.data[i] = rgb[0];
      img.data[i + 1] = rgb[1];
      img.data[i + 2] = rgb[2];
    }
  }
}

/** A forward-facing face filling ~70% of the width. `opts` shift it for quality tests. */
export function landmarks(
  opts: { scale?: number; noseDx?: number; dx?: number; roll?: number } = {},
): Landmark[] {
  const { scale = 1, noseDx = 0, dx = 0 } = opts;
  const at = (x: number, y: number): Landmark => ({
    x: 0.5 + (x - 0.5) * scale + dx,
    y: 0.5 + (y - 0.5) * scale,
  });
  const lms: Landmark[] = Array.from({ length: 478 }, () => at(0.5, 0.5));
  lms[LM.rightEyeOuter] = at(0.3, 0.4);
  lms[LM.leftEyeOuter] = at(0.7, 0.4 + (opts.roll ?? 0));
  lms[LM.rightEyeInner] = at(0.42, 0.4);
  lms[LM.leftEyeInner] = at(0.58, 0.4);
  lms[LM.betweenEyes] = at(0.5, 0.4);
  lms[LM.foreheadTop] = at(0.5, 0.12);
  lms[LM.noseTip] = at(0.5 + noseDx, 0.55);
  lms[LM.lowerLipBottom] = at(0.5, 0.75);
  lms[LM.chin] = at(0.5, 0.85);
  lms[LM.rightLowerLid] = at(0.33, 0.43);
  lms[LM.leftLowerLid] = at(0.67, 0.43);
  lms[LM.rightCheek] = at(0.3, 0.6);
  lms[LM.leftCheek] = at(0.7, 0.6);
  // Face outline extremes (indices not used by regions).
  lms[234] = at(0.15, 0.45);
  lms[454] = at(0.85, 0.45);
  return lms;
}

export const TONES = {
  light: [232, 196, 172],
  medium: [192, 142, 112],
  deep: [96, 64, 48],
  veryDeep: [62, 42, 34],
} as const satisfies Record<string, RGB>;
