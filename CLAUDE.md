# RoutineFit — instructions for coding agents

Budget-fit skincare routine web app for India. Owner: Priyanshu Aryan. Read `docs/PLAN.md` and
`docs/DECISIONS.md` before changing architecture.

## Hard rules (never break these)

1. **Face images never leave the device.** No image upload endpoint exists. Images are never logged,
   never sent to analytics, never written to disk or storage. Stop the camera stream right after capture;
   clear the image from memory when the user leaves the step.
2. **Photo is always optional.** "Skip photo" is visible on every photo screen. Every photo-based
   suggestion is shown as "possible" and must be confirmed or changed by the user before use.
3. **Cosmetic language only.** Never diagnose, treat or cure. Banned in user-facing copy: treat,
   treatment, cure, heal, diagnose, diagnosis, prescription, clinically proven (unless sourced).
   Enforced by `apps/web/src/i18n/copy.test.ts` using `packages/core/src/banned-words.ts`. All copy lives
   in `apps/web/src/i18n/en.ts`.
4. **"See a dermatologist" rules** (code + unit tests in `packages/core`): painful/deep lumps, acne
   that scars, sudden or spreading changes, a mole/spot that bleeds, itches or changes, broken/weeping/very
   irritated skin → show a clear "see a dermatologist" message and no targeted product for that concern.
   Still show gentle cleanser, moisturiser, sunscreen. `is_prescription` products are never shown.
5. **No scraping.** Products and prices come only from manual entry or official feeds/APIs we are
   allowed to use. Never write code that fetches a retailer's pages. A `CatalogSource` with
   `termsChecked: false` must refuse to run.
6. **Never invent data.** No fake prices, reviews, ratings, user counts or testimonials. Every offer
   shows its price-checked date. Offers older than `STALE_OFFER_DAYS` (default 14) are hidden from
   routines and listed by `pnpm catalog:stale`.
7. **Never over budget.** The engine never returns a routine above budget. If the three basics can't
   fit, say so honestly and show the cheapest suitable basic routine with its real total.
8. **Affiliate disclosure** on the results page; affiliate links use `rel="sponsored nofollow noopener"`.
9. **Adults only.** Users confirm they are 18+ before starting.

## Ask Priyanshu before

Creating any cloud account or paid service · entering payment details · deploying anywhere public ·
running migrations against a non-local DB (`migrate.ts` refuses unless `ALLOW_REMOTE_MIGRATE=yes`) ·
deleting data/files outside this repo · pushing to a remote or to main · adding third-party analytics or
tracking · adding any network call that could carry user images · adding a large dependency not in the
plan · downloading datasets. Never make up facts about products, prices, laws or ingredients — leave a
TODO and say so.

## Commands

```
pnpm install            # install (see Windows note below)
pnpm db:up              # local Postgres in Docker on localhost:5442
pnpm db:generate        # drizzle-kit: generate SQL migration from packages/db/src/schema.ts
pnpm db:migrate         # apply migrations (local only)
pnpm db:seed            # import data/catalog.seed.csv
pnpm catalog:import <f> # validate + upsert a catalog CSV (see data/README.md)
pnpm catalog:stale      # offers older than STALE_OFFER_DAYS
pnpm catalog:verify [x] # open candidate store pages, type the price you see, save to the catalog
pnpm leads:delete <x>  # delete a lead by email/phone (or --id <uuid>) on request
pnpm conversions:import <f> # import an affiliate report CSV (network,order_ref,offer_id,amount_inr,commission_inr,reported_at)
pnpm skin:eval [dir]     # photo-hint fairness eval on consented local photos (docs/EVAL.md)
pnpm dev                # Next.js dev server on :3000
pnpm lint               # ESLint (0 warnings allowed)
pnpm typecheck          # tsc in every package
pnpm test               # Vitest across all packages
pnpm build              # next build
pnpm e2e                # Playwright (mobile viewport) + axe; run `pnpm build` first
pnpm format             # Prettier
```

Windows note: if the repo sits in a very long path, Windows' 260-character limit breaks esbuild's
binary. Keep the repo in a short path (e.g. `C:\dev\routinefit`).

## Layout

- `apps/web` — Next.js App Router. Server components by default; client components only for camera
  and form state. Env is read only through `src/env.ts` (server-only).
- `packages/core` — pure TS: types, budget engine, suitability + dermatologist rules, banned words. No I/O
  (ESLint blocks node/fs/http imports).
- `packages/skin` — browser-only photo helper (phase 2). Must never send or store image data.
- `packages/db` — Drizzle schema, migrations, seed, catalog sources, CSV import, staleness report.
- `data/` — catalog CSVs. `docs/` — PLAN, DECISIONS, PRIVACY, EVAL.

## Coding standards

TypeScript strict, no `any`, no non-null assertions without an explaining comment. Money is integer
paise. zod at every boundary (env, forms, CSV, API routes). Accessible UI: labels, visible focus, 44px
tap targets, AA contrast. Home first-load JS < 200 KB; face model loads only on the photo step.
Conventional commits, small commits.
