import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { E2E_DATABASE_URL } from "../playwright.config";

export default function globalSetup() {
  const repoRoot = fileURLToPath(new URL("../../..", import.meta.url));
  execSync("pnpm exec tsx packages/db/src/cli/e2e-setup.ts", {
    cwd: repoRoot,
    stdio: "inherit",
    env: { ...process.env, E2E_DATABASE_URL },
  });
}
