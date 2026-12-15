import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { parseEnv } from "node:util";
import type { NextConfig } from "next";

// The monorepo keeps one .env at the root. Load it without overriding variables already set
// (so CI and Playwright can pass their own).
const rootEnv = resolve(import.meta.dirname, "../../.env");
if (existsSync(rootEnv)) {
  for (const [k, v] of Object.entries(parseEnv(readFileSync(rootEnv, "utf8")))) {
    if (process.env[k] === undefined) process.env[k] = v;
  }
}

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  transpilePackages: ["@routinefit/core", "@routinefit/skin", "@routinefit/db"],
  // Security headers and CSP are added in phase 3.
};

export default nextConfig;
