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

## 2026-12-16 · Photo helper (phase 2)

- **Self-hosted MediaPipe.** `face_landmarker.task` (float16 v1, 3.7 MB) is committed under
  `apps/web/public/mediapipe/` and checked against a pinned SHA-256. The WASM runtime (~15 MB) is
  copied from `node_modules` before `dev`/`build` and is gitignored. MediaPipe Tasks is Apache-2.0;
  TODO confirm the model card's licence before launch.
- **Lazy loading.** The model and runtime load only after the user taps "Use camera" or "Upload a
  photo" (e2e-tested). Home and the rest of the questionnaire don't load them.
- **No image leaves memory.** Frames go into detached canvases that are wiped after analysis; the
  camera stream is stopped the moment the photo is taken; the file input is cleared at once. The only
  server calls are a `photo_used`/`photo_skipped` event with no image. E2E tests intercept every
  request during the photo step and assert same-origin only and no image bytes.
- **Runtime bands are ITA bands, not Monk bands.** The app can't know a person's Monk band, so hints
  are switched per measured ITA band (Chardon thresholds). The eval reports by both, see EVAL.md.
- **Quality gate is relative where it matters.** "Too dark" is based on crushed pixels, not low
  lightness, and uneven light uses a relative cheek difference, so deep skin isn't rejected for being
  deep (unit-tested).
- **Hint config.** Defaults in `packages/skin/src/config.ts`, overridable per band with the server env
  `SKIN_HINTS_OFF` (passed to the page as a prop, so env is still read only in `src/env.ts`).
- **Hints are uncalibrated and ON by default.** The brief asks for hints that can be switched off once
  the eval shows a problem. No real-face eval has run yet. **Open question for Priyanshu:** ship with
  hints on, or set `SKIN_HINTS_OFF=dark_circles:*;spots_redness:*;shine:*` until the eval passes?
  My recommendation is off until evaluated.
- **No face fixture in the repo.** We didn't download any face images. The real-face e2e test runs only
  if a consented photo is placed at `apps/web/e2e/fixtures/face.jpg` (gitignored).
- **Content-Security-Policy (phase 3)** must allow `'wasm-unsafe-eval'` for MediaPipe and keep
  `connect-src 'self'`.

## 2026-12-16 · Launch readiness (phase 3)

- **Photo hints off by default.** `SKIN_HINTS_OFF` unset = every hint off (Priyanshu's call, 16 Dec).
  With every hint off, the photo step is hidden entirely so no face is processed for nothing. Set
  `SKIN_HINTS_OFF=none` (or a per-band spec from the eval) to turn hints on.
- **Leads.** Stored only with an explicit consent tick; the consent wording has a version
  (`leads.consentVersion`) saved with each lead. Contacts are normalised (lowercase email,
  `+91XXXXXXXXXX`) so `pnpm leads:delete` finds every copy however it is typed. Nothing is sent
  yet: how routines reach people (by hand or a provider) is a pre-launch decision.
- **Stats page.** `/internal/stats`, password from `STATS_PASSWORD`, HMAC-signed 12-hour cookie
  scoped to `/internal`, constant-time password check, login rate-limited. Click rate = product
  clicks / routines shown. Purchases are by report date and are not split by source (affiliate reports
  don't carry our src codes).
- **Rate limiting** is in-memory per server instance (fixed window). Prefers host-set client-IP
  headers (Cloudflare, Netlify). Looser on multi-instance hosts; revisit with a shared store if needed.
- **CSP** keeps `connect-src 'self'` (nothing can be sent elsewhere) and allows `'wasm-unsafe-eval'`
  for MediaPipe. It uses `script-src 'unsafe-inline'` because Next.js inlines hydration scripts; a
  nonce-based CSP is a later improvement. No CSP violations during the photo flow (e2e-checked).
- **Lighthouse (home, mobile, local production build):** accessibility 100, best practices 100,
  SEO 100. Performance varied 79–92 across three runs (median 83): Total Blocking Time swings
  300–830 ms from React hydration under 4× CPU throttling on a busy laptop. Home ships only framework
  JavaScript (~140 KB gzipped, under the 200 KB budget). **Not confirmed ≥ 90**; re-measure on the
  deployed site with PageSpeed Insights (pre-launch checklist).

## 2026-12-16 · Product images and exact links

- Products can have a photo (`image`, `image_credit` CSV columns), served from our own
  `/products/` folder so the CSP stays `img-src 'self'` and no third party sees visitors. Remote
  image URLs are rejected. An image needs a credit, and import fails if the file is missing.
- No photos are included yet: we only use images we have the right to use (own photos, brand
  permission, or affiliate-programme terms). Never copied from store pages. Cards show a neutral tile
  until then.
- Exact product-page URLs for 6 of 7 products were found with a web search on 16 Dec 2026 (no store
  pages fetched by code). Each is marked "verify" in the CSV notes; the Cetaphil cleanser still points
  to the store home page.

## 2026-12-17 · Store comparison without scraping

- Each pick now carries every suitable, fresh, in-stock seller of the same product and size,
  cheapest first (`RoutinePick.sellers`). The engine already picks the cheapest seller; cards list the
  rest with direct links (all through `/go`). Optional "only shop from" filter
  (`Profile.allowedStoreIds`).
- Priyanshu asked for scraping of stores and their photos; declined. Scraping breaks store and
  affiliate-programme terms (risking the income source), and store photos are the brands'.
  Instead: candidate listings found by web search go into `data/candidates/` (unverified, never
  shown), and `pnpm catalog:verify` opens each page in the owner's browser to type the real price.
- No openly-licensed photos of the exact products were found (Wikimedia had other products only), so
  cards keep the illustrated packs until photos are shot or licensed.

## 2026-12-16 · Hosting: not Vercel Hobby

Vercel Hobby is non-commercial; this site earns affiliate commission. Plan for Netlify (native
Next.js support) or Cloudflare (via OpenNext). Decide in phase 3, ask before deploying. Status: open.
