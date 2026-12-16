// Browser-only. Loads MediaPipe Face Landmarker from OUR origin (never a CDN) on first use.
// Hard rule 1: the image is passed in memory to WASM running in this tab; nothing is sent anywhere.
import type { Landmark } from "./geometry";

export const MEDIAPIPE_BASE = "/mediapipe";

interface Detector {
  detect(source: CanvasImageSource): { faceLandmarks: Landmark[][] };
}

let detectorPromise: Promise<Detector> | null = null;

/** Lazy: the ~15 MB runtime and model load only when the user picks the photo step. */
export function loadFaceLandmarker(base = MEDIAPIPE_BASE): Promise<Detector> {
  detectorPromise ??= (async () => {
    const { FaceLandmarker, FilesetResolver } = await import("@mediapipe/tasks-vision");
    const fileset = await FilesetResolver.forVisionTasks(`${base}/wasm`);
    const lm = await FaceLandmarker.createFromOptions(fileset, {
      baseOptions: { modelAssetPath: `${base}/face_landmarker.task`, delegate: "CPU" },
      runningMode: "IMAGE",
      numFaces: 2, // 2, so we can tell the user when more than one face is in the photo
      outputFaceBlendshapes: false,
      outputFacialTransformationMatrixes: false,
    });
    return {
      detect: (source: CanvasImageSource) => ({
        faceLandmarks: lm.detect(source as HTMLCanvasElement).faceLandmarks,
      }),
    };
  })().catch((err: unknown) => {
    detectorPromise = null; // allow a retry
    throw err;
  });
  return detectorPromise;
}
