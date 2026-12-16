import { expect, test } from "@playwright/test";
import { expectNoSeriousA11yIssues } from "./helpers";

// Numbers come from the fixed dataset in packages/db/src/cli/e2e-setup.ts (5–10 Jan 2026).
const RANGE = "/internal/stats?from=2026-01-05&to=2026-01-10";
const PASSWORD = "e2e-only-password-not-secret";

const EXPECTED: Record<string, (string | number)[]> = {
  //        starts routines leads clicks rate    used skipped
  alpha: [10, 8, 3, 2, "25.0%", 5, 3],
  beta: [4, 4, 1, 2, "50.0%", 0, 4],
  none: [2, 2, 0, 0, "0.0%", 0, 0],
  total: [16, 14, 4, 4, "28.6%", 5, 7],
};
const COLS = ["starts", "routines", "leads", "clicks", "click-rate", "photo-used", "photo-skipped"];

test("stats page is password-protected and matches the seeded dataset", async ({
  page,
  context,
}) => {
  // Not signed in → login form, no numbers.
  await page.goto(RANGE);
  await expect(page.getByLabel("Password")).toBeVisible();
  await expect(page.getByTestId("stat-total-starts")).toHaveCount(0);

  // A forged cookie doesn't work.
  await context.addCookies([
    { name: "rf_stats", value: "99999999999999.forged", url: "http://localhost:3210/internal" },
  ]);
  await page.goto(RANGE);
  await expect(page.getByLabel("Password")).toBeVisible();
  await context.clearCookies();

  await page.getByLabel("Password").fill("wrong-password");
  await page.getByRole("button", { name: "Show stats" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Wrong password." })).toBeVisible();

  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Show stats" }).click();
  await expect(page.getByRole("button", { name: "Log out" })).toBeVisible();

  await page.goto(RANGE);
  for (const [src, values] of Object.entries(EXPECTED)) {
    for (const [i, col] of COLS.entries()) {
      await expect(page.getByTestId(`stat-${src}-${col}`), `${src} ${col}`).toHaveText(
        String(values[i]),
      );
    }
  }
  await expect(page.getByTestId("stat-purchases")).toHaveText("2");
  await expect(page.getByTestId("stat-sales")).toHaveText("₹800");
  await expect(page.getByTestId("stat-commission")).toHaveText("₹65");
  await expect(page.getByTestId("target-signups-actual")).toHaveText("4");
  await expect(page.getByTestId("target-click-rate-actual")).toHaveText("28.6%");
  await expect(page.getByTestId("target-purchases-actual")).toHaveText("2");
  await expectNoSeriousA11yIssues(page);

  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page.getByLabel("Password")).toBeVisible();
  expect((await context.cookies()).filter((c) => c.name === "rf_stats")).toEqual([]);
  await page.goto(RANGE);
  await expect(page.getByLabel("Password")).toBeVisible();
});
