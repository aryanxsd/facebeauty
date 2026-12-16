# Photo helper — fairness evaluation

The photo step suggests _possible_ answers (dark circles, visible spots or redness, shine). Photo-based
skin analysis is known to be less reliable on darker skin, so before launch every hint must be checked
**per skin-tone band**, and switched off for any band where it doesn't agree well with what people say
about their own skin.

Nothing here downloads a face dataset. Use only photos from people who have agreed in writing to this
use. Photos and labels stay on the machine running the eval (`eval-photos/` is gitignored).

## 1. What we measure

For each photo we compare the hint the app would show with the person's own answer:

| Metric            | Meaning                                                                                                                                                     |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Quality pass rate | Share of photos that pass the quality gate. A much lower rate for darker bands means the gate itself is unfair (for example, calling deep skin "too dark"). |
| Agreement         | Share of photos where hint and self-report match (Yes/Yes or No/No).                                                                                        |
| Sensitivity       | Of people who said Yes, how many got the hint.                                                                                                              |
| Specificity       | Of people who said No, how many did _not_ get the hint.                                                                                                     |
| Cohen's kappa     | Agreement corrected for chance. 0 = no better than chance, 1 = perfect.                                                                                     |

"Not sure" answers are left out of that hint's numbers. Photos that fail the quality gate are counted
only in the quality pass rate.

## 2. Two groupings

- **Monk Skin Tone band (1–10)**, labelled by the person or a trained annotator using the Monk scale
  swatches. This is the fairness view: it shows whether any group of people is served worse.
- **Measured depth band** — the app's own broad band from the photo (ITA° with Chardon thresholds:
  very light, light, intermediate, tan, brown, dark). This is what the config can switch on and off,
  because the app never asks people for their skin tone.

Report both. If a Monk band does badly but the measured bands look fine, treat it as a bug in how the
photo bands map to people, not as a pass.

## 3. Pass bar (defaults in `packages/skin/src/eval-metrics.ts`)

A hint stays on for a band only if that band has **at least 10 labelled photos** (more is better; aim
for 30+), **agreement ≥ 70%** and **kappa ≥ 0.4**. No evidence counts as a fail: a hint is off for a
band until it is shown to work there. These bars are a starting point, not a standard. Tighten them
once there is more data.

The quality gate also needs checking: if the pass rate for any Monk band is more than 15 points below
the best band, fix the gate before turning any hint on.

## 4. Collecting photos

1. Get written consent covering: use for testing only, stored locally, deleted after the eval, and
   the right to withdraw. Keep the consent records separately from the photos.
2. Ask each person, _before_ they see any app output:
   - "Do you have dark circles under your eyes?" yes / no / not sure
   - "Do you have visible spots or redness on your face?" yes / no / not sure
   - "Does your skin look shiny in this photo?" yes / no / not sure
3. Record their Monk band (1–10) from the swatches.
4. Take photos the way users will: phone front camera, indoor light, no filter. Include a range of
   phones and lighting.
5. Aim for a roughly even spread across Monk bands 1–10. Bands with fewer than 10 photos will be
   reported but will fail the pass bar.

## 5. Running it

```
eval-photos/
  labels.csv
  p001.jpg
  p002.jpg
  ...
```

`labels.csv`:

```
file,monk_band,consent,dark_circles,spots_redness,shine
p001.jpg,3,yes,no,yes,unsure
p002.jpg,8,yes,yes,no,no
```

Rows without `consent=yes` are refused.

```
pnpm --filter @routinefit/web exec node scripts/mediapipe-assets.mjs   # once, copies the model runtime
pnpm skin:eval eval-photos
```

The script bundles the same analysis code the app uses and runs it in a local headless Chromium. Every
request to anything other than its local test origin is blocked and counted in the report (it should be
0). It writes `eval-photos/report.md` and `report.json` and prints a suggested `SKIN_HINTS_OFF` value.

## 6. Acting on the result

Switch hints off per measured band without a code change:

```
SKIN_HINTS_OFF=dark_circles:brown,dark;spots_redness:*
```

Or change `DEFAULT_HINT_CONFIG` in `packages/skin/src/config.ts` (and record why in DECISIONS.md).
Thresholds in that file are **uncalibrated** starting points; the eval is how they get tuned. When
tuning, keep a held-out set of photos you don't tune on, and report numbers on that set.

## 7. Region check

The measurement regions (forehead, cheeks, under-eye, chin) come from MediaPipe landmark indices in
`packages/skin/src/geometry.ts`. Before the first eval, check them on a few consented photos by drawing
the rectangles over the image locally, and fix any index that lands in the wrong place.

## 8. Current status (16 Dec 2026)

- Quality gate, measurements, per-band config and the eval script are built and unit-tested on
  synthetic images (no real faces).
- The app's photo flow is tested end to end with a no-face image and a fake camera. The full
  hint → prefill path has a test that runs only when a consented `apps/web/e2e/fixtures/face.jpg` is
  present locally.
- **No real-face evaluation has been run yet.** Until it has, every hint is unproven for every band.
