import { expect, test } from "@playwright/test";
import { answerQuestions } from "./helpers";

// Runs against the server with SKIN_HINTS_OFF unset (the production default: every hint off).

test("with every hint off, the photo step is not offered and no face model loads", async ({
  page,
}) => {
  const mediapipe: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("/mediapipe/")) mediapipe.push(r.url());
  });

  await page.goto("/get-my-routine");
  await expect(page.getByText("Step 1 of 6")).toBeVisible();
  await page.getByLabel("I am 18 or older").check();
  await page.getByRole("button", { name: "Continue" }).click();

  await expect(page.getByRole("heading", { name: "What is your skin type?" })).toBeVisible();
  await expect(page.getByText("Step 2 of 6")).toBeVisible();
  await expect(page.getByRole("button", { name: "Skip photo" })).toHaveCount(0);

  // Back goes straight to the age step.
  await page.getByRole("button", { name: "Back" }).click();
  await expect(page.getByRole("heading", { name: "Before we start" })).toBeVisible();
  await page.getByRole("button", { name: "Continue" }).click();

  await answerQuestions(page, {
    skinType: /^Oily/,
    concerns: [],
    sensitive: "No",
    derm: "none",
    budget: "₹999",
  });
  await expect(page.getByTestId("routine-total")).toBeVisible();
  expect(mediapipe).toEqual([]);
});
