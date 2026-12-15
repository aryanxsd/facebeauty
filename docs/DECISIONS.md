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

## 2026-12-16 · Budget engine objective (phase 1)

Per step, keep the top 6 candidates (one offer per product) by fit, then price per ml/g. Search
every combination exhaustively. Among combinations within budget, choose lexicographically:
(1) highest basic-step fit, (2) includes the targeted product, (3) targeted fit, (4) lowest sum of
price per ml/g (better value, so bigger packs win when they fit), (5) offer ids. Fit = 3/2/1 points for
the 1st/2nd/3rd concern a product matches, +2 fragrance-free when sensitive, +1 preferred store.
The targeted product is for the highest-ranked allowed concern that has a suitable product.
If nothing fits: cheapest basic set, status `over_budget`, real total shown. Status: done.

## 2026-12-16 · Sample routine profiles are assumptions (phase 1)

The draft site wasn't provided, so the three sample routines use these profiles, which reproduce the
brief's totals with the current tags: ₹462 = combination, [dryness], ₹499; ₹961 = oily,
[oil_control, acne_prone], ₹999; ₹1,876 = dry, [dark_spots, dryness], ₹1,999. A _normal_-skin profile
at ₹1,999 gives a different (cheaper) routine, because NIVEA is tagged for normal skin. Product tags
are first guesses marked TODO verify. Status: needs confirmation.

## 2026-12-16 · Dermatologist rule mapping (phase 1)

Any flag shows the "see a dermatologist" message. Targeted products blocked per flag:
painful lumps → acne_prone, oil_control; scarring acne → acne_prone, oil_control, dark_spots;
changing mole/spot → dark_spots; sudden changes or broken skin → all targeted products. Broken skin
also forces gentle (fragrance-free preferred, sensitive-unsuitable excluded) basics. Blocked concerns
never appear as reasons. Conservative on purpose; easy to change in `packages/core/src/derm.ts`.
Status: done, please review.

## 2026-12-16 · Results are stored as a snapshot

`routine_requests.result` stores the full engine output (names, prices, checked dates). The results
page shows what the user was shown, even if prices change later. `/go` always redirects to the
offer's current URL from the catalog. Status: done.

## 2026-12-16 · E2E uses its own database

Playwright runs against `routinefit_e2e` (local or the CI service), created, migrated, emptied and
seeded by `packages/db/src/cli/e2e-setup.ts`. It re-dates seed prices to "now" so tests don't break
when real prices go stale; this happens only in the e2e database, which must be local and end in
`_e2e`. Status: done.

## 2026-12-16 · Hosting: not Vercel Hobby

Vercel Hobby is non-commercial; this site earns affiliate commission. Plan for Netlify (native
Next.js support) or Cloudflare (via OpenNext). Decide in phase 3, ask before deploying. Status: open.
