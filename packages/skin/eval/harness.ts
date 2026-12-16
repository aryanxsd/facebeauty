// Runs inside a local, offline Chromium page. Same code path as the app's photo step.
import { DEFAULT_HINT_CONFIG, analyzeFace } from "../src/index";
import { loadFaceLandmarker } from "../src/landmarker";

const MAX_SIDE = 1024;

export interface HarnessResult {
  ok: boolean;
  issues: string[];
  hints: string[];
  band: string | null;
  itaDeg: number | null;
  darkCircleDelta: number | null;
  spotFraction: number | null;
  shineFraction: number | null;
}

async function rfAnalyze(b64: string, mime: string): Promise<HarnessResult> {
  const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  const bitmap = await createImageBitmap(new Blob([bytes], { type: mime }));
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("no 2d context");
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const detector = await loadFaceLandmarker("/mediapipe");
  const faces = detector.detect(canvas).faceLandmarks;
  const a = analyzeFace(
    ctx.getImageData(0, 0, canvas.width, canvas.height),
    faces,
    DEFAULT_HINT_CONFIG,
  );
  canvas.width = 0;
  if (!a.ok) {
    return {
      ok: false,
      issues: a.issues,
      hints: [],
      band: null,
      itaDeg: null,
      darkCircleDelta: null,
      spotFraction: null,
      shineFraction: null,
    };
  }
  return {
    ok: true,
    issues: [],
    hints: a.hints.map((h) => h.id),
    band: a.measures.band,
    itaDeg: a.measures.itaDeg,
    darkCircleDelta: a.measures.darkCircleDelta,
    spotFraction: a.measures.spotFraction,
    shineFraction: a.measures.shineFraction,
  };
}

(window as unknown as { rfAnalyze: typeof rfAnalyze }).rfAnalyze = rfAnalyze;
