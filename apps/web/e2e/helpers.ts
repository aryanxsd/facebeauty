import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

export async function expectNoSeriousA11yIssues(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  const serious = results.violations.filter(
    (v) => v.impact === "serious" || v.impact === "critical",
  );
  expect(serious, JSON.stringify(serious, null, 2)).toEqual([]);
}

export interface Answers {
  skinType: RegExp;
  concerns: RegExp[];
  sensitive: "Yes, it is sensitive" | "No";
  derm: RegExp[] | "none";
  budget: string;
}

/** Walks the whole questionnaire like a user would. */
export async function completeQuestionnaire(page: Page, a: Answers, path = "/get-my-routine") {
  await page.goto(path);
  const next = page.getByRole("button", { name: "Continue" });

  await page.getByLabel("I am 18 or older").check();
  await next.click();

  await page.getByRole("radio", { name: a.skinType }).check();
  await next.click();

  for (const c of a.concerns) await page.getByRole("checkbox", { name: c }).check();
  await next.click();

  await page.getByRole("radio", { name: a.sensitive, exact: true }).check();
  await next.click();

  if (a.derm === "none") await page.getByRole("checkbox", { name: "None of these" }).check();
  else for (const d of a.derm) await page.getByRole("checkbox", { name: d }).check();
  await next.click();

  await page.getByRole("radio", { name: a.budget, exact: true }).check();
  await page.getByRole("button", { name: "Show my routine" }).click();
  await page.waitForURL(/\/routine\/[0-9a-f-]{36}$/);
}
