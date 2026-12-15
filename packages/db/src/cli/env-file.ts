import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { parseEnv } from "node:util";

/** Loads the repo-root .env into process.env without overriding variables already set. */
export function loadRootEnv(): void {
  const file = resolve(import.meta.dirname, "../../../../.env");
  if (!existsSync(file)) return;
  for (const [k, v] of Object.entries(parseEnv(readFileSync(file, "utf8")))) {
    if (process.env[k] === undefined) process.env[k] = v;
  }
}

export function staleDaysFromEnv(): number {
  const n = Number(process.env.STALE_OFFER_DAYS ?? "14");
  if (!Number.isInteger(n) || n <= 0)
    throw new Error("STALE_OFFER_DAYS must be a positive integer");
  return n;
}
