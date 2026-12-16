import { z } from "zod";
import { CONCERNS, DERM_FLAGS, SKIN_TYPES, rupeesToPaise, type Profile } from "@routinefit/core";

export const MIN_BUDGET_RUPEES = 100;
export const MAX_BUDGET_RUPEES = 50000;

/** Validates the questionnaire FormData. Pure, so it is unit-tested. */
export const questionnaireSchema = z
  .object({
    ageConfirmed: z.literal("yes"),
    skinType: z.enum(SKIN_TYPES),
    concerns: z
      .array(z.enum(CONCERNS))
      .max(3)
      .refine((a) => new Set(a).size === a.length, "duplicate concern"),
    sensitive: z.enum(["yes", "no"]),
    dermFlags: z
      .array(z.enum(DERM_FLAGS))
      .refine((a) => new Set(a).size === a.length, "duplicate flag"),
    dermNone: z.enum(["yes", "no"]),
    budgetRupees: z.coerce.number().int().min(MIN_BUDGET_RUPEES).max(MAX_BUDGET_RUPEES),
    usedPhoto: z.enum(["yes", "no"]).default("no"),
    stores: z.array(z.coerce.number().int().positive()).max(30).default([]),
    src: z.string().optional(),
  })
  .refine(
    (v) => (v.dermNone === "yes") !== v.dermFlags.length > 0,
    "Choose either 'None of these' or at least one option",
  );

export type QuestionnaireInput = z.infer<typeof questionnaireSchema>;

export function formDataToQuestionnaire(fd: FormData) {
  return questionnaireSchema.safeParse({
    ageConfirmed: fd.get("ageConfirmed"),
    skinType: fd.get("skinType"),
    concerns: fd.getAll("concerns"),
    sensitive: fd.get("sensitive"),
    dermFlags: fd.getAll("dermFlags"),
    dermNone: fd.get("dermNone") ?? "no",
    budgetRupees: fd.get("budgetRupees"),
    usedPhoto: fd.get("usedPhoto") ?? undefined,
    stores: fd.getAll("stores"),
    src: fd.get("src") ?? undefined,
  });
}

export function toProfile(q: QuestionnaireInput): Profile {
  return {
    skinType: q.skinType,
    concerns: q.concerns,
    sensitive: q.sensitive === "yes",
    budgetPaise: rupeesToPaise(q.budgetRupees),
    dermFlags: q.dermFlags,
    ...(q.stores.length ? { allowedStoreIds: q.stores } : {}),
  };
}
