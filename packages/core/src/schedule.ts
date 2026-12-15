import type { RoutinePick } from "./engine";
import type { Step } from "./types";

// Order of use. Spot products are night only; sunscreen is morning only.
const MORNING: readonly Step[] = ["cleanser", "serum", "moisturiser", "sunscreen"];
const NIGHT: readonly Step[] = ["cleanser", "serum", "spot", "moisturiser"];

export interface Schedule {
  morning: RoutinePick[];
  night: RoutinePick[];
}

export function buildSchedule(picks: readonly RoutinePick[]): Schedule {
  const pick = (steps: readonly Step[]) => steps.flatMap((s) => picks.filter((p) => p.step === s));
  return { morning: pick(MORNING), night: pick(NIGHT) };
}
