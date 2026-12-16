// Agreement between photo hints and the person's own answer, grouped by band. Pure.

export type Label = "yes" | "no" | "unsure";

export interface EvalRow {
  /** Group to report by: a Monk band ("monk-7") or the analyser's measured depth band. */
  group: string;
  /** Did the photo pass the quality gate? */
  passedQuality: boolean;
  /** Hint ids the analyser produced (empty when the photo failed quality). */
  hints: readonly string[];
  /** Self-report per hint id. "unsure" rows are left out of agreement for that hint. */
  labels: Readonly<Record<string, Label>>;
}

export interface Confusion {
  tp: number;
  fp: number;
  tn: number;
  fn: number;
}

export interface HintBandStats extends Confusion {
  n: number;
  agreement: number | null;
  sensitivity: number | null;
  specificity: number | null;
  kappa: number | null;
}

const ratio = (a: number, b: number) => (b === 0 ? null : a / b);

/** Cohen's kappa for a 2×2 table. Null when undefined (e.g. everyone answered the same). */
export function cohensKappa(c: Confusion): number | null {
  const n = c.tp + c.fp + c.tn + c.fn;
  if (n === 0) return null;
  const po = (c.tp + c.tn) / n;
  const pYes = ((c.tp + c.fp) / n) * ((c.tp + c.fn) / n);
  const pNo = ((c.tn + c.fn) / n) * ((c.tn + c.fp) / n);
  const pe = pYes + pNo;
  return pe === 1 ? null : (po - pe) / (1 - pe);
}

export function statsFor(c: Confusion): HintBandStats {
  const n = c.tp + c.fp + c.tn + c.fn;
  return {
    ...c,
    n,
    agreement: ratio(c.tp + c.tn, n),
    sensitivity: ratio(c.tp, c.tp + c.fn),
    specificity: ratio(c.tn, c.tn + c.fp),
    kappa: cohensKappa(c),
  };
}

export interface EvalReport {
  qualityPassRate: Record<string, { n: number; passed: number; rate: number | null }>;
  hints: Record<string, Record<string, HintBandStats>>;
}

export function evaluate(rows: readonly EvalRow[], hintIds: readonly string[]): EvalReport {
  const quality: EvalReport["qualityPassRate"] = {};
  const conf: Record<string, Record<string, Confusion>> = {};
  for (const r of rows) {
    const q = (quality[r.group] ??= { n: 0, passed: 0, rate: null });
    q.n++;
    if (r.passedQuality) q.passed++;
    if (!r.passedQuality) continue; // hints only exist for photos that passed
    for (const id of hintIds) {
      const label = r.labels[id];
      if (label !== "yes" && label !== "no") continue;
      const c = ((conf[id] ??= {})[r.group] ??= { tp: 0, fp: 0, tn: 0, fn: 0 });
      const said = r.hints.includes(id);
      if (said && label === "yes") c.tp++;
      else if (said) c.fp++;
      else if (label === "no") c.tn++;
      else c.fn++;
    }
  }
  for (const q of Object.values(quality)) q.rate = ratio(q.passed, q.n);
  const hints: EvalReport["hints"] = {};
  for (const [id, byBand] of Object.entries(conf)) {
    hints[id] = Object.fromEntries(Object.entries(byBand).map(([band, c]) => [band, statsFor(c)]));
  }
  return { qualityPassRate: quality, hints };
}

export interface EvalThresholds {
  minSamples: number;
  minAgreement: number;
  minKappa: number;
}

export const DEFAULT_EVAL_THRESHOLDS: EvalThresholds = {
  minSamples: 10,
  minAgreement: 0.7,
  minKappa: 0.4,
};

/**
 * Bands where a hint should be switched off: too few samples, or agreement/kappa too low.
 * Not enough evidence counts as failing — a hint stays off until it is shown to work for a band.
 */
export function bandsToSwitchOff(
  report: EvalReport,
  hintIds: readonly string[],
  bands: readonly string[],
  t: EvalThresholds = DEFAULT_EVAL_THRESHOLDS,
): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const id of hintIds) {
    out[id] = bands.filter((b) => {
      const s = report.hints[id]?.[b];
      if (!s || s.n < t.minSamples) return true;
      return (s.agreement ?? 0) < t.minAgreement || (s.kappa ?? -1) < t.minKappa;
    });
  }
  return out;
}
