import type { Rect } from "./image";

/** A MediaPipe landmark: x and y normalised to 0–1 of image width/height. */
export interface Landmark {
  x: number;
  y: number;
  z?: number;
}

/**
 * Indices into MediaPipe's 478-point face mesh. Left/right are the subject's own.
 * TODO verify visually with a consented test photo (docs/EVAL.md, "Region check").
 */
export const LM = {
  foreheadTop: 10,
  betweenEyes: 168,
  noseTip: 1,
  chin: 152,
  lowerLipBottom: 17,
  rightEyeOuter: 33,
  rightEyeInner: 133,
  leftEyeInner: 362,
  leftEyeOuter: 263,
  rightLowerLid: 145,
  leftLowerLid: 374,
  rightCheek: 50,
  leftCheek: 280,
} as const;

export const REQUIRED_LANDMARK_COUNT = 468;

export interface Point {
  x: number;
  y: number;
}

export interface FaceGeometry {
  /** Inter-ocular distance in pixels (outer eye corners). */
  iod: number;
  bbox: Rect;
  /** Nose-tip offset from the eye midpoint, as a fraction of iod. ~0 when facing forward. */
  yaw: number;
  /** Eye line angle in degrees. */
  rollDeg: number;
  /** (noseTip − eyeMid) / (chin − eyeMid) along y. Rough up/down tilt. */
  pitchRatio: number;
  /** True if any landmark is outside the image. */
  cutOff: boolean;
  regions: {
    forehead: Rect;
    leftCheek: Rect;
    rightCheek: Rect;
    leftUnderEye: Rect;
    rightUnderEye: Rect;
    chin: Rect;
  };
}

function px(lms: readonly Landmark[], i: number, w: number, h: number): Point {
  const p = lms[i];
  if (!p) throw new Error(`landmark ${i} missing`);
  return { x: p.x * w, y: p.y * h };
}

const lerp = (a: Point, b: Point, t: number): Point => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
});

const square = (c: Point, size: number): Rect => ({
  x: c.x - size / 2,
  y: c.y - size / 2,
  w: size,
  h: size,
});

export function faceGeometry(
  lms: readonly Landmark[],
  width: number,
  height: number,
): FaceGeometry {
  if (lms.length < REQUIRED_LANDMARK_COUNT) throw new Error("not a full face mesh");
  const P = (i: number) => px(lms, i, width, height);

  const rOuter = P(LM.rightEyeOuter);
  const lOuter = P(LM.leftEyeOuter);
  const eyeMid = lerp(rOuter, lOuter, 0.5);
  const iod = Math.hypot(lOuter.x - rOuter.x, lOuter.y - rOuter.y);
  const nose = P(LM.noseTip);
  const chin = P(LM.chin);

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let cutOff = false;
  for (const p of lms) {
    if (p.x < 0 || p.x > 1 || p.y < 0 || p.y > 1) cutOff = true;
    minX = Math.min(minX, p.x * width);
    minY = Math.min(minY, p.y * height);
    maxX = Math.max(maxX, p.x * width);
    maxY = Math.max(maxY, p.y * height);
  }

  // Under-eye: a little below the lower eyelid, towards the cheek.
  const down = { x: 0, y: iod * 0.12 };
  const underEye = (lid: Point): Rect => ({
    x: lid.x - iod * 0.11,
    y: lid.y + down.y - iod * 0.04,
    w: iod * 0.22,
    h: iod * 0.1,
  });

  return {
    iod,
    bbox: { x: minX, y: minY, w: maxX - minX, h: maxY - minY },
    yaw: iod > 0 ? (nose.x - eyeMid.x) / iod : 0,
    rollDeg: (Math.atan2(lOuter.y - rOuter.y, lOuter.x - rOuter.x) * 180) / Math.PI,
    pitchRatio: chin.y - eyeMid.y !== 0 ? (nose.y - eyeMid.y) / (chin.y - eyeMid.y) : 0,
    cutOff,
    regions: {
      forehead: square(lerp(P(LM.foreheadTop), P(LM.betweenEyes), 0.45), iod * 0.45),
      leftCheek: square(P(LM.leftCheek), iod * 0.3),
      rightCheek: square(P(LM.rightCheek), iod * 0.3),
      leftUnderEye: underEye(P(LM.leftLowerLid)),
      rightUnderEye: underEye(P(LM.rightLowerLid)),
      chin: square(lerp(P(LM.chin), P(LM.lowerLipBottom), 0.5), iod * 0.25),
    },
  };
}
