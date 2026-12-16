import { expect, test } from "@playwright/test";
import { expectNoSeriousA11yIssues } from "./helpers";

const PAGES = [
  { path: "/", h1: "A simple skincare routine that fits your budget" },
  { path: "/how-it-works", h1: "How it works" },
  { path: "/sample-routines", h1: "Sample routines" },
  { path: "/get-my-routine", h1: "Get my routine" },
  { path: "/about", h1: "About RoutineFit" },
  { path: "/faq", h1: "Frequently asked questions" },
  { path: "/privacy", h1: "Privacy" },
  { path: "/disclaimer", h1: "Disclaimer" },
];

for (const p of PAGES) {
  test(`${p.path} renders with no serious accessibility issues`, async ({ page }) => {
    await page.goto(p.path);
    await expect(page.getByRole("heading", { level: 1, name: p.h1 })).toBeVisible();
    await expectNoSeriousA11yIssues(page);
  });
}

test("sample routines show the three live totals", async ({ page }) => {
  await page.goto("/sample-routines");
  await expect(page.getByTestId("routine-total")).toHaveText(["₹462", "₹961", "₹1,876"]);
});

test("unknown pages return 404", async ({ page }) => {
  const res = await page.goto("/nope");
  expect(res?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
});

test("security headers are set, including a CSP that keeps connections on our own origin", async ({
  request,
}) => {
  const res = await request.get("/");
  const h = res.headers();
  expect(h["content-security-policy"]).toContain("connect-src 'self'");
  expect(h["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(h["content-security-policy"]).toContain("'wasm-unsafe-eval'");
  expect(h["content-security-policy"]).not.toContain("'unsafe-eval'");
  expect(h["x-frame-options"]).toBe("DENY");
  expect(h["x-content-type-options"]).toBe("nosniff");
  expect(h["permissions-policy"]).toContain("camera=(self)");
  expect(h["x-powered-by"]).toBeUndefined();
});
