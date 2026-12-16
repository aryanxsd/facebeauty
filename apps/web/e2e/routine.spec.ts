import { expect, test } from "@playwright/test";
import { completeQuestionnaire, expectNoSeriousA11yIssues } from "./helpers";

test.describe("questionnaire → routine (mobile)", () => {
  test("oily skin, ₹999: full routine within budget, disclosures, no stale or prescription items", async ({
    page,
  }) => {
    await completeQuestionnaire(
      page,
      {
        skinType: /^Oily/,
        concerns: [/Oil control/, /Acne-prone skin/],
        sensitive: "No",
        derm: "none",
        budget: "₹999",
      },
      "/get-my-routine?src=e2e",
    );

    await expect(page.getByRole("heading", { level: 1, name: "Your routine" })).toBeVisible();
    await expect(page.getByTestId("routine-total")).toHaveText("₹961");
    await expect(page.getByTestId("routine-money-left")).toHaveText("₹38");
    await expect(page.getByRole("heading", { name: "Morning" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Night" })).toBeVisible();
    await expect(page.getByText("Minimalist 10% Niacinamide").first()).toBeVisible();

    // Price comparison: same product at two stores, cheapest first and picked.
    const sellers = page.getByRole("list", { name: "Prices at each store" });
    await expect(sellers).toHaveCount(1);
    const sellerLinks = sellers.getByRole("link");
    await expect(sellerLinks).toHaveCount(2);
    await expect(sellerLinks.nth(0)).toHaveAccessibleName("Minimalist, ₹237");
    await expect(sellerLinks.nth(1)).toHaveAccessibleName("Test Pharmacy, ₹299");
    await expect(sellerLinks.nth(1)).toHaveAttribute("rel", "sponsored nofollow noopener");
    await expect(page.getByText("Compared 2 stores")).toBeVisible();
    await expect(page.getByText("Save ₹62 vs Test Pharmacy")).toBeVisible();
    await expect(page.getByText(/Price checked/).first()).toBeVisible();
    await expect(page.getByText(/Some links are affiliate links/)).toBeVisible();
    await expect(page.getByText(/not medical advice/).first()).toBeVisible();

    // Hard rules 4 and 6: fixtures that must never show.
    await expect(page.getByText("E2E Fixture")).toHaveCount(0);
    await expect(page.getByText("Prescription-Only Test Gel")).toHaveCount(0);
    await expect(page.getByText("Stale Test Sunscreen")).toHaveCount(0);

    // Hard rule 8: product links carry rel="sponsored nofollow noopener" and go through /go.
    const links = page.getByRole("link", { name: /^View at / });
    expect(await links.count()).toBeGreaterThan(0);
    for (const link of await links.all()) {
      await expect(link).toHaveAttribute("rel", "sponsored nofollow noopener");
      await expect(link).toHaveAttribute("href", /^\/go\/\d+\?r=[0-9a-f-]{36}$/);
    }

    await expectNoSeriousA11yIssues(page);
  });

  test("dermatologist answers show the message and no targeted product", async ({ page }) => {
    await completeQuestionnaire(page, {
      skinType: /^Dry/,
      concerns: [/Dark spots/],
      sensitive: "No",
      derm: [/A mole or spot that bleeds/],
      budget: "₹1,999",
    });
    await expect(
      page.getByRole("alert").filter({ hasText: "Please see a dermatologist" }),
    ).toBeVisible();
    await expect(page.getByText(/Niacinamide/)).toHaveCount(0);
    await expect(page.getByText("Cetaphil Gentle Skin Cleanser").first()).toBeVisible();
    await expect(page.getByText("Minimalist SPF 50 Sunscreen").first()).toBeVisible();
    await expectNoSeriousA11yIssues(page);
  });

  test("a budget too small for the basics says so and shows the real total", async ({ page }) => {
    await page.goto("/get-my-routine");
    const next = page.getByRole("button", { name: "Continue" });
    await page.getByLabel("I am 18 or older").check();
    await next.click();
    await page.getByRole("button", { name: "Skip photo" }).click();
    await page.getByRole("radio", { name: /^Oily/ }).check();
    await next.click();
    await next.click(); // no concerns
    await page.getByRole("radio", { name: "No", exact: true }).check();
    await next.click();
    await page.getByRole("checkbox", { name: "None of these" }).check();
    await next.click();
    await page.getByRole("radio", { name: "Another amount (₹)" }).check();
    await page.getByRole("spinbutton", { name: "Another amount (₹)" }).fill("300");
    await page.getByRole("button", { name: "Show my routine" }).click();
    await page.waitForURL(/\/routine\//);
    await expect(page.getByText("Your budget can't cover the basics right now")).toBeVisible();
    await expect(page.getByTestId("routine-total")).toHaveText("₹462");
  });

  test("validation: can't continue without confirming age", async ({ page }) => {
    await page.goto("/get-my-routine");
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "18 or older" })).toHaveText(
      "Please confirm you are 18 or older.",
    );
  });

  test("/go logs the click and 302-redirects to the store page", async ({ page, request }) => {
    await completeQuestionnaire(page, {
      skinType: /^Combination/,
      concerns: [/Dryness/],
      sensitive: "No",
      derm: "none",
      budget: "₹499",
    });
    await expect(page.getByTestId("routine-total")).toHaveText("₹462");
    const href = await page
      .getByRole("link", { name: /^View at / })
      .first()
      .getAttribute("href");
    expect(href).toBeTruthy();
    const res = await request.get(href ?? "", { maxRedirects: 0 });
    expect(res.status()).toBe(302);
    expect(res.headers()["location"]).toMatch(/^https:\/\//);

    const missing = await request.get("/go/999999", { maxRedirects: 0 });
    expect(missing.status()).toBe(404);
    const junk = await request.get("/go/abc", { maxRedirects: 0 });
    expect(junk.status()).toBe(404);
  });
});
