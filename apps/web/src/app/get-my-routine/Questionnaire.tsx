"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import {
  CONCERNS,
  DERM_FLAGS,
  SKIN_TYPES,
  type Concern,
  type DermFlag,
  type SkinType,
} from "@routinefit/core";
import { fill, getCopy } from "@/i18n";
import {
  createRoutine,
  logPhotoChoice,
  startQuestionnaire,
  type QuizState,
} from "@/server/actions";
import { PhotoStep, type PhotoOutcome } from "./PhotoStep";

const BUDGET_PRESETS = [499, 999, 1999, 2999] as const;
const MIN_BUDGET = 100;
const MAX_BUDGET = 50000;
const STEP_COUNT = 7;
const PHOTO_STEP = 1;

const primary = "btn-primary";
const secondary = "btn-secondary";
const option = "choice";

function SubmitButton() {
  const { pending } = useFormStatus();
  const copy = getCopy();
  return (
    <button type="submit" className={primary} disabled={pending}>
      {pending ? copy.quiz.budget.submitting : copy.quiz.budget.submit}
    </button>
  );
}

export function Questionnaire({
  src,
  hintsOff,
  photoEnabled,
  stores,
}: {
  src: string | null;
  hintsOff: string;
  photoEnabled: boolean;
  stores: readonly { id: number; name: string }[];
}) {
  const [onlyStores, setOnlyStores] = useState<number[]>([]);
  // When the photo step is switched off it is simply jumped over.
  const shownSteps = photoEnabled ? STEP_COUNT : STEP_COUNT - 1;
  const shownIndex = (s: number) => (photoEnabled || s < PHOTO_STEP ? s : s - 1);
  const copy = getCopy();
  const q = copy.quiz;
  const [state, formAction] = useActionState<QuizState, FormData>(createRoutine, { error: null });

  const [step, setStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [age, setAge] = useState(false);
  const [skinType, setSkinType] = useState<SkinType | null>(null);
  const [concerns, setConcerns] = useState<Concern[]>([]);
  const [sensitive, setSensitive] = useState<"yes" | "no" | null>(null);
  const [dermFlags, setDermFlags] = useState<DermFlag[]>([]);
  const [dermNone, setDermNone] = useState(false);
  const [budget, setBudget] = useState<string>("");
  const [customBudget, setCustomBudget] = useState("");
  const [usedPhoto, setUsedPhoto] = useState(false);
  const [prefilled, setPrefilled] = useState(false);

  function onPhotoDone(outcome: PhotoOutcome) {
    setUsedPhoto(true);
    if (outcome.concerns.length > 0) {
      setConcerns((cur) => [...new Set([...cur, ...outcome.concerns])].slice(0, 3));
      setPrefilled(true);
    }
    void logPhotoChoice("photo_used", src);
    setStep(PHOTO_STEP + 1);
  }

  function onPhotoSkip() {
    setUsedPhoto(false);
    void logPhotoChoice("photo_skipped", src);
    setStep(PHOTO_STEP + 1);
  }

  const headingRef = useRef<HTMLHeadingElement>(null);
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    headingRef.current?.focus();
  }, [step]);

  const budgetValue = budget === "custom" ? customBudget : budget;
  const budgetNumber = Number(budgetValue);
  const budgetValid =
    budgetValue !== "" &&
    Number.isInteger(budgetNumber) &&
    budgetNumber >= MIN_BUDGET &&
    budgetNumber <= MAX_BUDGET;

  function next() {
    const checks: Record<number, [boolean, string]> = {
      0: [age, q.age.error],
      2: [skinType !== null, q.skinType.error],
      4: [sensitive !== null, q.sensitive.error],
      5: [dermNone || dermFlags.length > 0, q.derm.error],
    };
    const check = checks[step];
    if (check && !check[0]) {
      setError(check[1]);
      return;
    }
    setError(null);
    if (step === 0) void startQuestionnaire(src);
    setStep((s) => {
      const n = Math.min(s + 1, STEP_COUNT - 1);
      return n === PHOTO_STEP && !photoEnabled ? n + 1 : n;
    });
  }

  function back() {
    setError(null);
    setStep((s) => {
      const n = Math.max(s - 1, 0);
      return n === PHOTO_STEP && !photoEnabled ? n - 1 : n;
    });
  }

  function toggleConcern(c: Concern) {
    setError(null);
    setConcerns((cur) => {
      if (cur.includes(c)) return cur.filter((x) => x !== c);
      if (cur.length >= 3) {
        setError(q.concerns.max);
        return cur;
      }
      return [...cur, c];
    });
  }

  function toggleDerm(f: DermFlag) {
    setError(null);
    setDermNone(false);
    setDermFlags((cur) => (cur.includes(f) ? cur.filter((x) => x !== f) : [...cur, f]));
  }

  const headings = [
    q.age.heading,
    q.photo.heading,
    q.skinType.heading,
    q.concerns.heading,
    q.sensitive.heading,
    q.derm.heading,
    q.budget.heading,
  ];

  const errorId = "quiz-error";
  const shownError =
    error ?? (state.error === "rate" ? copy.errors.tooMany : state.error ? q.serverError : null);

  return (
    <form
      action={formAction}
      noValidate
      onSubmit={(e) => {
        if (!budgetValid) {
          e.preventDefault();
          setError(q.budget.error);
        }
      }}
      className="flex flex-col gap-5"
    >
      {/* Hidden answers: the server re-validates everything with zod. */}
      <input type="hidden" name="ageConfirmed" value={age ? "yes" : "no"} />
      {skinType && <input type="hidden" name="skinType" value={skinType} />}
      {concerns.map((c) => (
        <input key={c} type="hidden" name="concerns" value={c} />
      ))}
      {sensitive && <input type="hidden" name="sensitive" value={sensitive} />}
      {dermFlags.map((f) => (
        <input key={f} type="hidden" name="dermFlags" value={f} />
      ))}
      <input type="hidden" name="dermNone" value={dermNone ? "yes" : "no"} />
      <input type="hidden" name="budgetRupees" value={budgetValue} />
      <input type="hidden" name="usedPhoto" value={usedPhoto ? "yes" : "no"} />
      {onlyStores.map((id) => (
        <input key={id} type="hidden" name="stores" value={id} />
      ))}
      {src && <input type="hidden" name="src" value={src} />}

      <div className="flex flex-col gap-2">
        <p className="text-sm font-semibold text-muted">
          {fill(q.progress, { current: shownIndex(step) + 1, total: shownSteps })}
        </p>
        <div
          className="h-3 overflow-hidden rounded-full border-2 border-ink bg-white"
          aria-hidden="true"
        >
          <div
            className="h-full rounded-full bg-lime transition-[width] duration-500"
            style={{ width: `${((shownIndex(step) + 1) / shownSteps) * 100}%` }}
          />
        </div>
      </div>

      <fieldset
        key={step}
        className="flex animate-rise flex-col gap-3"
        aria-describedby={shownError ? errorId : undefined}
      >
        <legend className="mb-2">
          <h2
            ref={headingRef}
            tabIndex={-1}
            className="text-3xl font-extrabold leading-tight outline-none"
          >
            {headings[step]}
          </h2>
        </legend>

        {step === 0 && (
          <>
            <p>{q.age.body}</p>
            <label className={option}>
              <input
                type="checkbox"
                className="mt-1 size-5"
                checked={age}
                onChange={(e) => {
                  setAge(e.target.checked);
                  setError(null);
                }}
              />
              <span>{q.age.checkbox}</span>
            </label>
          </>
        )}

        {step === PHOTO_STEP && (
          <PhotoStep hintsOff={hintsOff} onDone={onPhotoDone} onSkip={onPhotoSkip} />
        )}

        {step === 2 && (
          <>
            <p className="text-muted">{q.skinType.help}</p>
            {SKIN_TYPES.map((t) => (
              <label key={t} className={option}>
                <input
                  type="radio"
                  name="skinTypeChoice"
                  className="mt-1 size-5"
                  checked={skinType === t}
                  onChange={() => {
                    setSkinType(t);
                    setError(null);
                  }}
                />
                <span>
                  <span className="block font-medium">{q.skinType.options[t].label}</span>
                  <span className="block text-sm text-muted">{q.skinType.options[t].hint}</span>
                </span>
              </label>
            ))}
          </>
        )}

        {step === 3 && (
          <>
            <p className="text-muted">{q.concerns.help}</p>
            {prefilled && <p className="sticker bg-lime">{q.photo.prefilled}</p>}
            {CONCERNS.map((c) => {
              const rank = concerns.indexOf(c);
              return (
                <label key={c} className={option}>
                  <input
                    type="checkbox"
                    className="mt-1 size-5"
                    checked={rank >= 0}
                    onChange={() => toggleConcern(c)}
                  />
                  <span className="flex-1">{copy.labels.concern[c]}</span>
                  {rank >= 0 && (
                    <span className="rounded-full bg-ink px-2 text-sm font-bold text-white">
                      {fill(q.concerns.rank, { n: rank + 1 })}
                    </span>
                  )}
                </label>
              );
            })}
          </>
        )}

        {step === 4 && (
          <>
            <p className="text-muted">{q.sensitive.help}</p>
            {(["yes", "no"] as const).map((v) => (
              <label key={v} className={option}>
                <input
                  type="radio"
                  name="sensitiveChoice"
                  className="mt-1 size-5"
                  checked={sensitive === v}
                  onChange={() => {
                    setSensitive(v);
                    setError(null);
                  }}
                />
                <span>{v === "yes" ? q.sensitive.yes : q.sensitive.no}</span>
              </label>
            ))}
          </>
        )}

        {step === 5 && (
          <>
            <p className="text-muted">{q.derm.help}</p>
            {DERM_FLAGS.map((f) => (
              <label key={f} className={option}>
                <input
                  type="checkbox"
                  className="mt-1 size-5"
                  checked={dermFlags.includes(f)}
                  onChange={() => toggleDerm(f)}
                />
                <span>{q.derm.options[f]}</span>
              </label>
            ))}
            <label className={option}>
              <input
                type="checkbox"
                className="mt-1 size-5"
                checked={dermNone}
                onChange={(e) => {
                  setDermNone(e.target.checked);
                  if (e.target.checked) setDermFlags([]);
                  setError(null);
                }}
              />
              <span>{q.derm.none}</span>
            </label>
          </>
        )}

        {step === 6 && (
          <>
            <p className="text-muted">{q.budget.help}</p>
            {BUDGET_PRESETS.map((b) => (
              <label key={b} className={option}>
                <input
                  type="radio"
                  name="budgetChoice"
                  className="mt-1 size-5"
                  checked={budget === String(b)}
                  onChange={() => {
                    setBudget(String(b));
                    setError(null);
                  }}
                />
                <span>₹{b.toLocaleString("en-IN")}</span>
              </label>
            ))}
            <label className={option}>
              <input
                type="radio"
                name="budgetChoice"
                className="mt-1 size-5"
                checked={budget === "custom"}
                onChange={() => {
                  setBudget("custom");
                  setError(null);
                }}
              />
              <span>{q.budget.custom}</span>
            </label>
            {budget === "custom" && (
              <div className="flex flex-col gap-1">
                <label htmlFor="custom-budget" className="font-medium">
                  {q.budget.custom}
                </label>
                <input
                  id="custom-budget"
                  type="number"
                  inputMode="numeric"
                  min={MIN_BUDGET}
                  max={MAX_BUDGET}
                  step={1}
                  value={customBudget}
                  onChange={(e) => {
                    setCustomBudget(e.target.value);
                    setError(null);
                  }}
                  aria-describedby="custom-budget-help"
                  className="min-h-12 rounded-2xl border-2 border-ink bg-white px-4 text-lg"
                />
                <p id="custom-budget-help" className="text-sm text-muted">
                  {q.budget.customHelp}
                </p>
              </div>
            )}
            {stores.length > 1 && (
              <fieldset className="mt-4 flex flex-col gap-2">
                <legend className="font-display text-xl font-extrabold">
                  {q.budget.storesHeading}
                </legend>
                <p className="text-sm text-muted">{q.budget.storesHelp}</p>
                <div className="flex flex-wrap gap-2">
                  {stores.map((st) => (
                    <label
                      key={st.id}
                      className="flex min-h-11 cursor-pointer items-center gap-2 rounded-full border-2 border-ink/20 bg-white px-4 font-semibold has-[:checked]:border-ink has-[:checked]:bg-lime"
                    >
                      <input
                        type="checkbox"
                        className="size-4 accent-brand-dark"
                        checked={onlyStores.includes(st.id)}
                        onChange={() =>
                          setOnlyStores((cur) =>
                            cur.includes(st.id) ? cur.filter((x) => x !== st.id) : [...cur, st.id],
                          )
                        }
                      />
                      {st.name}
                    </label>
                  ))}
                </div>
              </fieldset>
            )}
          </>
        )}
      </fieldset>

      <p id={errorId} role="alert" className="min-h-6 font-medium text-red-800">
        {shownError}
      </p>

      <div className="flex gap-3">
        {step > 0 && (
          <button type="button" className={secondary} onClick={back}>
            {copy.common.back}
          </button>
        )}
        {step === PHOTO_STEP ? null : step < STEP_COUNT - 1 ? (
          <button type="button" className={primary} onClick={next}>
            {copy.common.continue}
          </button>
        ) : (
          <SubmitButton />
        )}
      </div>
    </form>
  );
}
