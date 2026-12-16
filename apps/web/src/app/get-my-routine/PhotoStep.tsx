"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Concern } from "@routinefit/core";
import {
  DEFAULT_HINT_CONFIG,
  analyzeFace,
  applyHintOverrides,
  concernsFromAnswers,
  type Analysis,
  type Hint,
  type HintAnswer,
  type HintId,
  type QualityIssue,
} from "@routinefit/skin";
import { fill, getCopy } from "@/i18n";

// Hard rule 1: the photo never leaves this component's memory. No fetch, no storage, no logging.
// Hard rule 2: "Skip photo" is on every screen; hints are "possible" and need a Yes/No/Not sure.

const MAX_SIDE = 1024;

type Phase =
  | { kind: "consent" }
  | { kind: "loading" }
  | { kind: "camera" }
  | { kind: "blocked" }
  | { kind: "loadError" }
  | { kind: "analysing" }
  | { kind: "failed"; issues: QualityIssue[] }
  | { kind: "results"; analysis: Extract<Analysis, { ok: true }> };

export interface PhotoOutcome {
  concerns: Concern[];
}

interface Props {
  hintsOff: string;
  onDone: (outcome: PhotoOutcome) => void;
  onSkip: () => void;
}

const btn =
  "inline-flex min-h-11 items-center justify-center rounded-md px-4 font-semibold disabled:opacity-60";
const primary = `${btn} bg-brand-dark text-white`;
const secondary = `${btn} border border-brand-dark text-brand-dark`;

/** Draws a source into a fresh, detached canvas (downscaled), runs the face model, and wipes it. */
async function analyseSource(
  source: CanvasImageSource,
  width: number,
  height: number,
  hintsOff: string,
): Promise<Analysis> {
  const scale = Math.min(1, MAX_SIDE / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("no 2d context");
  try {
    ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
    const { loadFaceLandmarker } = await import("@routinefit/skin/landmarker");
    const detector = await loadFaceLandmarker();
    const faces = detector.detect(canvas).faceLandmarks;
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const { config } = applyHintOverrides(DEFAULT_HINT_CONFIG, hintsOff);
    return analyzeFace(pixels, faces, config);
  } finally {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    canvas.width = 0;
    canvas.height = 0;
  }
}

export function PhotoStep({ hintsOff, onDone, onSkip }: Props) {
  const copy = getCopy();
  const p = copy.quiz.photo;
  const [phase, setPhase] = useState<Phase>({ kind: "consent" });
  const [answers, setAnswers] = useState<Partial<Record<HintId, HintAnswer>>>({});
  const [error, setError] = useState<string | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  }, []);

  // Leaving the step (or the page) always stops the camera and drops any file reference.
  useEffect(
    () => () => {
      stopCamera();
      if (fileRef.current) fileRef.current.value = "";
    },
    [stopCamera],
  );

  useEffect(() => {
    if (phase.kind === "camera" && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
    }
  }, [phase.kind]);

  const finish = (a: Analysis) => {
    if (a.ok) {
      setAnswers({});
      setPhase({ kind: "results", analysis: a });
    } else setPhase({ kind: "failed", issues: a.issues });
  };

  async function openCamera() {
    setError(null);
    setPhase({ kind: "loading" });
    // Warm the model up while the camera opens. Failure is handled when analysing.
    void import("@routinefit/skin/landmarker").then((m) => m.loadFaceLandmarker()).catch(() => {});
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error("no camera api");
      streamRef.current = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      setPhase({ kind: "camera" });
    } catch {
      stopCamera();
      setPhase({ kind: "blocked" });
    }
  }

  async function capture() {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const w = video.videoWidth;
    const h = video.videoHeight;
    // Freeze one frame into a detached canvas, then stop the camera straight away.
    const frame = document.createElement("canvas");
    frame.width = w;
    frame.height = h;
    frame.getContext("2d")?.drawImage(video, 0, 0, w, h);
    stopCamera();
    setPhase({ kind: "analysing" });
    try {
      finish(await analyseSource(frame, w, h, hintsOff));
    } catch {
      setPhase({ kind: "loadError" });
    } finally {
      frame.width = 0;
      frame.height = 0;
    }
  }

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ""; // drop the reference to the file straight away
    if (!file) return;
    setError(null);
    setPhase({ kind: "analysing" });
    let bitmap: ImageBitmap | null = null;
    try {
      bitmap = await createImageBitmap(file); // decoded locally, honours EXIF orientation
      finish(await analyseSource(bitmap, bitmap.width, bitmap.height, hintsOff));
    } catch {
      setPhase({ kind: "failed", issues: ["no_face"] });
    } finally {
      bitmap?.close();
    }
  }

  function skip() {
    stopCamera();
    onSkip();
  }

  const questionHints = useMemo<Hint[]>(
    () => (phase.kind === "results" ? phase.analysis.hints.filter((h) => h.concern !== null) : []),
    [phase],
  );

  function applyAnswers() {
    if (phase.kind !== "results") return;
    if (questionHints.some((h) => !answers[h.id])) {
      setError(p.answerError);
      return;
    }
    onDone({ concerns: concernsFromAnswers(phase.analysis.hints, answers) });
  }

  const pickButtons = (
    <div className="flex flex-wrap gap-3">
      <button type="button" className={primary} onClick={openCamera}>
        {p.useCamera}
      </button>
      <label className={`${secondary} cursor-pointer`}>
        {p.upload}
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={onFile}
          data-testid="photo-upload"
        />
      </label>
    </div>
  );

  const skipButton = (
    <button type="button" className={secondary} onClick={skip}>
      {p.skip}
    </button>
  );

  return (
    <div className="flex flex-col gap-4" data-testid="photo-step" data-phase={phase.kind}>
      {phase.kind === "consent" && (
        <>
          <ul className="flex list-disc flex-col gap-2 pl-5">
            {p.consent.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          <p>
            <Link href="/privacy" className="font-medium text-brand-dark underline" target="_blank">
              {p.privacyLink}
            </Link>
          </p>
          {pickButtons}
        </>
      )}

      {phase.kind === "loading" && <p aria-live="polite">{p.loading}</p>}

      {phase.kind === "camera" && (
        <>
          <h3 className="text-lg font-semibold">{p.cameraHeading}</h3>
          <p className="text-muted">{p.cameraTips}</p>
          <video
            ref={videoRef}
            aria-label={p.videoLabel}
            autoPlay
            playsInline
            muted
            className="aspect-[3/4] w-full max-w-sm -scale-x-100 rounded-lg bg-black object-cover"
          />
          <button type="button" className={primary} onClick={capture}>
            {p.capture}
          </button>
        </>
      )}

      {phase.kind === "blocked" && (
        <>
          <p role="status">{p.cameraBlocked}</p>
          {pickButtons}
        </>
      )}

      {phase.kind === "loadError" && <p role="status">{p.loadError}</p>}

      {phase.kind === "analysing" && <p aria-live="polite">{p.analysing}</p>}

      {phase.kind === "failed" && (
        <>
          <h3 className="text-lg font-semibold">{p.failedHeading}</h3>
          <ul role="status" className="flex list-disc flex-col gap-1 pl-5">
            {phase.issues.map((i) => (
              <li key={i}>{p.issues[i]}</li>
            ))}
          </ul>
          <p className="font-medium">{p.retry}</p>
          {pickButtons}
        </>
      )}

      {phase.kind === "results" && (
        <>
          <h3 className="text-lg font-semibold">{p.resultsHeading}</h3>
          <p>{p.resultsIntro}</p>
          {phase.analysis.measures.band && (
            <p className="text-sm text-muted">
              {fill(p.tone, { band: p.bands[phase.analysis.measures.band] })}
            </p>
          )}
          {!phase.analysis.hintsEnabled && <p>{p.hintsOffForPhoto}</p>}
          {phase.analysis.hintsEnabled && phase.analysis.hints.length === 0 && <p>{p.noHints}</p>}
          {questionHints.map((h) => (
            <fieldset key={h.id} className="rounded-md border border-black/15 bg-white p-3">
              <legend className="px-1 font-medium">
                {p.hints[h.id]}{" "}
                {h.experimental && <span className="text-sm">{p.experimental}</span>}
              </legend>
              <div className="flex flex-wrap gap-2">
                {(["yes", "no", "not_sure"] as const).map((v) => (
                  <label
                    key={v}
                    className="flex min-h-11 cursor-pointer items-center gap-2 rounded-md border border-black/15 px-3 has-[:checked]:border-brand-dark has-[:checked]:bg-brand/10"
                  >
                    <input
                      type="radio"
                      name={`hint-${h.id}`}
                      className="size-5"
                      checked={answers[h.id] === v}
                      onChange={() => {
                        setAnswers((a) => ({ ...a, [h.id]: v }));
                        setError(null);
                      }}
                    />
                    {p.answer[v]}
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
          {phase.analysis.hints.some((h) => h.id === "shine") && (
            <p className="rounded-md bg-white p-3">
              {p.hints.shine}. <span className="text-muted">{p.shineNote}</span>
            </p>
          )}
          <button type="button" className={primary} onClick={applyAnswers}>
            {p.useAnswers}
          </button>
        </>
      )}

      {error && (
        <p role="alert" className="font-medium text-red-800">
          {error}
        </p>
      )}

      {/* Hard rule 2: always visible. */}
      <div>{skipButton}</div>
    </div>
  );
}
