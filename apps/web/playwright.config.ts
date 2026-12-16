import { defineConfig, devices } from "@playwright/test";

const PORT = 3210;
/** Second server with photo hints at their default (all off), to test that the photo step hides. */
const HINTS_OFF_PORT = 3211;
const sharedEnv = (url: string) => ({
  DATABASE_URL: url,
  STATS_PASSWORD: "e2e-only-password-not-secret",
  STALE_OFFER_DAYS: "14",
});
export const E2E_DATABASE_URL =
  process.env.E2E_DATABASE_URL ??
  "postgres://routinefit:routinefit_local@localhost:5442/routinefit_e2e";

export default defineConfig({
  testDir: "./e2e",
  globalSetup: "./e2e/global-setup.ts",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure",
  },
  projects: [
    // Mobile first: the main project is a low-end Android-sized viewport.
    {
      name: "mobile",
      testIgnore: /hints-off\.spec\.ts/,
      use: {
        ...devices["Pixel 5"],
        // A synthetic test-pattern camera (no real camera or person). Tests that need the camera
        // to fail override getUserMedia themselves.
        launchOptions: {
          args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"],
        },
      },
    },
    {
      name: "mobile-hints-off",
      testMatch: /hints-off\.spec\.ts/,
      use: { ...devices["Pixel 5"], baseURL: `http://localhost:${HINTS_OFF_PORT}` },
    },
  ],
  webServer: [
    {
      // Requires `pnpm build` first. Runs against the throwaway e2e database, never the dev one.
      // Photo hints switched on here so the photo flow can be tested.
      command: `pnpm exec next start -p ${PORT}`,
      url: `http://localhost:${PORT}`,
      reuseExistingServer: false,
      timeout: 60_000,
      env: { ...sharedEnv(E2E_DATABASE_URL), SKIN_HINTS_OFF: "none" },
    },
    {
      command: `pnpm exec next start -p ${HINTS_OFF_PORT}`,
      url: `http://localhost:${HINTS_OFF_PORT}`,
      reuseExistingServer: false,
      timeout: 60_000,
      env: sharedEnv(E2E_DATABASE_URL),
    },
  ],
});
