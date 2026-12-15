# Decisions

Format: date · decision · why · status.

## 2026-12-16 · TypeScript 6.0.x, not 7

npm `latest` is TypeScript 7 (the native compiler). `typescript-eslint` 8.x and `eslint-config-next`
16.5 declare `typescript < 6.1`. Pinned `~6.0.3`. Revisit when typescript-eslint supports 7.
Status: done (no switch from the brief, which said only "TypeScript strict").

## 2026-12-16 · ESLint 9, not 10

`eslint-config-next` pulls in `eslint-plugin-react`, which is safest on ESLint 9. Flat config at the
repo root; Next.js rules are scoped to `apps/web`. Status: done.

## 2026-12-16 · Local ports: Postgres 5442, Playwright 3210

Ports 5432/5433 (other local Postgres containers) and 3100 (another app) are already in use on the
dev laptop. Status: done.

## 2026-12-16 · Postgres driver `postgres` (postgres.js) for local dev

Works with drizzle-orm and Docker Postgres. When we pick a host (Netlify/Cloudflare) and DB (Neon or
Supabase), we may need Neon's serverless driver or Supabase's pooler for edge/serverless runtimes.
Will propose before switching. Status: open.

## 2026-12-16 · Banned-words allowlist for negations

The disclaimer must say the app "does not diagnose, treat or cure", which contains banned words. The
check strips a tiny allowlist of exact negating phrases (`ALLOWED_PHRASES` in
`packages/core/src/banned-words.ts`) before scanning. Anything else still fails. Status: done.

## 2026-12-16 · MediaPipe WASM must be self-hosted too (phase 2)

`FilesetResolver.forVisionTasks()` loads WASM from a CDN unless pointed at a local path. We will copy
the WASM bundle and the `.task` model into `apps/web/public/mediapipe/` and lock `connect-src` to
`'self'` in the CSP. Status: planned.

## 2026-12-16 · Hosting: not Vercel Hobby

Vercel Hobby is non-commercial; this site earns affiliate commission. Plan for Netlify (native
Next.js support) or Cloudflare (via OpenNext). Decide in phase 3, ask before deploying. Status: open.
