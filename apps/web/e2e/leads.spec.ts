import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { expect, test } from "@playwright/test";
import postgres from "postgres";
import { E2E_DATABASE_URL } from "../playwright.config";
import { completeQuestionnaire, expectNoSeriousA11yIssues } from "./helpers";

const repoRoot = fileURLToPath(new URL("../../..", import.meta.url));

// Each test looks like a different visitor, so the lead form's rate limit (5/min per IP) counts
// only that test's own submissions.
test.beforeEach(async ({ page }) => {
  const n = () => Math.floor(Math.random() * 250) + 1;
  await page.setExtraHTTPHeaders({ "x-forwarded-for": `198.51.${n()}.${n()}` });
});

test("send-me-this-routine needs consent, stores the contact, and deleting it removes it", async ({
  page,
}, testInfo) => {
  // Unique per attempt, so a retry never sees an earlier attempt's lead.
  const tag = `e2e${testInfo.retry}x${Date.now()}`;
  const contact = `lead.test+${tag}@example.com`;
  await completeQuestionnaire(page, {
    skinType: /^Oily/,
    concerns: [/Oil control/],
    sensitive: "No",
    derm: "none",
    budget: "₹999",
  });
  const routineId = page.url().split("/").pop() ?? "";

  const form = page.getByRole("region", { name: "Send me this routine" });
  await expect(form).toBeVisible();
  await expectNoSeriousA11yIssues(page);

  await form.getByLabel("Your email address").fill(`  Lead.Test+${tag}@Example.COM `);
  await form.getByRole("button", { name: "Send me this routine" }).click();
  await expect(form.getByRole("alert")).toHaveText("Please tick the box to agree.");

  await form
    .getByRole("checkbox", { name: /I agree that RoutineFit can store my email address/ })
    .check();
  await form.getByRole("button", { name: "Send me this routine" }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "We've saved your request" }),
  ).toBeVisible({ timeout: 15_000 });

  const sql = postgres(E2E_DATABASE_URL, { max: 1, onnotice: () => {} });
  try {
    const leads =
      await sql`select channel, consent_text_version, routine_request_id from leads where contact = ${contact}`;
    expect(leads).toHaveLength(1);
    expect(leads[0]).toMatchObject({
      channel: "email",
      consent_text_version: "2026-12-16-v1",
      routine_request_id: routineId,
    });
    const ev =
      await sql`select count(*)::int as n from events where name = 'lead_saved' and routine_request_id = ${routineId}`;
    expect(ev[0]?.n).toBe(1);

    // Deletion request, typed differently from how it was entered.
    const out = execSync(
      `pnpm exec tsx packages/db/src/cli/leads-delete.ts "LEAD.TEST+${tag.toUpperCase()}@example.com"`,
      {
        cwd: repoRoot,
        env: { ...process.env, DATABASE_URL: E2E_DATABASE_URL },
        encoding: "utf8",
      },
    );
    expect(out).toContain("Deleted 1 lead(s).");
    expect(await sql`select 1 from leads where contact = ${contact}`).toHaveLength(0);
    // The anonymous routine stays.
    expect(await sql`select 1 from routine_requests where id = ${routineId}`).toHaveLength(1);
  } finally {
    await sql.end();
  }
});

test("WhatsApp numbers are checked", async ({ page }) => {
  await completeQuestionnaire(page, {
    skinType: /^Dry/,
    concerns: [],
    sensitive: "No",
    derm: "none",
    budget: "₹1,999",
  });
  const form = page.getByRole("region", { name: "Send me this routine" });
  await form.getByRole("radio", { name: "WhatsApp" }).check();
  await form.getByLabel("Your WhatsApp number (India)").fill("12345");
  await form.getByRole("checkbox", { name: /WhatsApp number/ }).check();
  await form.getByRole("button", { name: "Send me this routine" }).click();
  await expect(form.getByRole("alert")).toHaveText("Please enter a 10-digit Indian mobile number.");
});
