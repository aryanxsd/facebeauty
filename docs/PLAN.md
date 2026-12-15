# RoutineFit — Plan

Working name: RoutineFit. Owner: Priyanshu Aryan. Status: Phase 0 (setup).

## 1. What I understand we are building

A mobile-first web app for India. An adult user answers a few questions (skin type, ranked concerns,
sensitivity, monthly budget in INR), can optionally use a face photo that is processed **only on their
device** to pre-fill "possible" answers, and gets a morning and night routine:

- cleanser, moisturiser, sunscreen (SPF 30+), plus at most one targeted product (serum or spot);
- real products from a curated catalog, compared across stores, each with price, store link and the
  date the price was checked;
- a total that never exceeds the budget, or, when the budget cannot cover the three basics, an honest
  "over budget" message with the cheapest suitable basic routine and its real total.

The product's edge is the **cross-store, fixed-budget routine with plain reasons** — not face scanning.
The budget engine and catalog are the core; the photo is a helper, never the authority.

## 2. Phases

| Phase | Scope                                                                                                                                                                   | Stops for "go"      |
| ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- |
| 0     | Monorepo, packages, CLAUDE.md, docs, env, Docker Postgres, Drizzle schema + first migration, banned-words test, CI                                                      | yes                 |
| 1     | CSV import + seed + staleness report, budget engine, dermatologist rules, questionnaire, results, `/go/[offerId]`, marketing pages, Playwright + axe                    | yes                 |
| 2     | On-device photo helper (consent, camera/upload, quality gate, region measures, hints, prefill), eval script, EVAL.md, no-image-network test                             | yes                 |
| 3     | Leads with consent, `/internal/stats`, conversions CSV import, privacy/disclaimer, error pages, rate limiting, security headers + CSP, Lighthouse, pre-launch checklist | yes, then no deploy |
| 4     | Plan only: feed/API sources, accounts, Hindi, mobile app                                                                                                                | —                   |

## 3. Open questions for Priyanshu

1. **Sample routine profiles.** `docs/reference/draft-site.html` is not in the repo, so I don't have the
   exact profiles behind the three sample routines. From the seed prices I believe they are:
   - Rs 462 (budget 499, oily/combination): Himalaya Neem 50 ml (95) + NIVEA Soft Light (143) + Minimalist SPF 50 30 g (224)
   - Rs 961 (budget 999): Himalaya Neem 100 ml (189) + Pond's Super Light Gel (176) + Minimalist SPF 50 50 g (359) + Minimalist Niacinamide 10 ml (237)
   - Rs 1,876 (budget 1,999, dry/normal): Cetaphil Cleanser (349) + Cetaphil Cream (629) + Minimalist SPF 50 50 g (359) + Minimalist Niacinamide 30 ml (539)

   Please confirm, and tell me the skin type and concerns for the Rs 961 one. Note: at budget 499 the
   Pond's gel (176) would also fit (95+176+224 = 495), so the engine only picks NIVEA if the profile
   or product tags favour it. I will need either the draft site or your confirmation of the product tags
   (skin types / concerns) so the fixtures are honest rather than reverse-engineered.

2. **Product tags.** Skin types, concerns, fragrance-free and key ingredients for the seed products are
   product facts. I will fill only what the product name itself states (e.g. "10% Niacinamide", "SPF 50")
   and leave the rest as conservative defaults with `TODO verify` in `notes`. Please check them against
   the packs before launch.
3. **Draft site.** If you have `draft-site.html`, drop it in `docs/reference/` before Phase 1 so I can
   reuse its copy, page list and palette.
4. **Git remote.** There is no remote yet. "CI green on a test branch" needs a GitHub repo — tell me
   the repo to push to (I won't push without your OK).
5. **Brand name.** "RoutineFit" is a working name; strings live in one file so it can be renamed.

## 4. Risks and corrections to the brief

- **MediaPipe also loads WASM from a CDN by default.** Self-hosting only the `.task` model is not enough;
  `FilesetResolver.forVisionTasks()` must point at WASM files copied into `/public` too, otherwise a
  third party (jsDelivr) sees the user's request. Plan: copy both the WASM bundle and the model at build
  time and set CSP `connect-src 'self'` so any accidental CDN call fails loudly.
- **TypeScript version.** npm `latest` is TypeScript 7 (native compiler), but `typescript-eslint` and
  `eslint-config-next` require `< 6.1`. Pinning TypeScript 6.0.x. Logged in DECISIONS.md.
- **ESLint 10** is out, but `eslint-plugin-react` (used by `eslint-config-next`) is safest on ESLint 9.
  Pinning ESLint 9.
- **Hosting Next.js on Netlify/Cloudflare.** Netlify supports Next.js App Router natively (free tier,
  commercial use allowed — confirm current terms before launch). Cloudflare needs the OpenNext adapter;
  middleware/route handlers that use Node-only APIs (e.g. the `postgres` driver over TCP) need care.
  Plan: keep DB access in server route handlers and use a driver that works in both (Neon serverless
  driver or Supabase pooler) when we pick the host.
- **Photo accuracy on darker skin.** Treated as a known limitation: hints are "possible", gated per
  Monk-scale band by config, and switched off where agreement is poor (EVAL.md).
- **DPDP Act.** India's Digital Personal Data Protection Act 2023 and its Rules have staged commencement
  dates. I will not state legal specifics as fact; the privacy page is a plain-English draft marked for
  lawyer review.
- **Affiliate programs.** Some networks require prior sales before API access; v1 uses manual CSV only.
  Links go to source pages until real affiliate links exist.
- **Stale prices.** Seed prices were checked 13 Dec 2026; with a 14-day stale limit they will be hidden
  from routines after 27 Dec 2026. Tests use a fixed "now" so they don't break over time; the live app
  will correctly show "no fresh offers" until prices are rechecked.
- **Money** is integer paise everywhere; display formatting is the only place rupees appear.

## 5. Pre-launch checklist (filled in Phase 3)

To be written in Phase 3: recheck all prices, sign up to affiliate programs, real company/contact
details, lawyer review of privacy and disclaimer, choose and approve host, rotate stats password.
