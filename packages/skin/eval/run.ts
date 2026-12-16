// pnpm skin:eval [folder]   (default: eval-photos/, which is gitignored)
//
// Fairness check for the photo hints (docs/EVAL.md). Reads consented photos and the person's own
// answers from <folder>/labels.csv, runs the SAME analysis code as the app in a local headless
// Chromium with every non-local request blocked, and writes <folder>/report.md and report.json.
// Photos never leave this machine.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import { build } from "esbuild";
import { z } from "zod";
import { DEPTH_BANDS } from "../src/color";
import { HINT_IDS } from "../src/config";
import {
  bandsToSwitchOff,
  evaluate,
  type EvalReport,
  type EvalRow,
  type Label,
} from "../src/eval-metrics";
import type { HarnessResult } from "./harness";

const here = fileURLToPath(new URL(".", import.meta.url));
const repoRoot = resolve(here, "../../..");
const mediapipeDir = join(repoRoot, "apps/web/public/mediapipe");
const ORIGIN = "http://eval.local";

const label = z
  .enum(["yes", "no", "unsure", ""])
  .transform((v): Label => (v === "" ? "unsure" : v));
const rowSchema = z.object({
  file: z.string().min(1),
  monk_band: z.coerce.number().int().min(1).max(10),
  consent: z.literal("yes"),
  dark_circles: label,
  spots_redness: label,
  shine: label,
});

const MIME: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".js": "text/javascript",
  ".wasm": "application/wasm",
  ".task": "application/octet-stream",
};

function readLabels(folder: string) {
  const text = readFileSync(join(folder, "labels.csv"), "utf8").replace(/^\uFEFF/, "");
  const [header, ...lines] = text.split(/\r?\n/).filter((l) => l.trim());
  const keys = (header ?? "").split(",").map((k) => k.trim());
  const rows: z.infer<typeof rowSchema>[] = [];
  const skipped: string[] = [];
  lines.forEach((line, i) => {
    const cells = line.split(",").map((c) => c.trim().toLowerCase());
    const rec = Object.fromEntries(keys.map((k, j) => [k, cells[j] ?? ""]));
    rec.file = line.split(",")[keys.indexOf("file")]?.trim() ?? "";
    const parsed = rowSchema.safeParse(rec);
    if (parsed.success) rows.push(parsed.data);
    else
      skipped.push(`line ${i + 2}: ${parsed.error.issues.map((x) => x.path.join(".")).join(", ")}`);
  });
  return { rows, skipped };
}

function pct(v: number | null | undefined) {
  return v === null || v === undefined ? "–" : `${Math.round(v * 100)}%`;
}

function table(report: EvalReport, groups: string[]): string {
  let md = "| group | photos | passed quality |\n|---|---|---|\n";
  for (const g of groups) {
    const q = report.qualityPassRate[g];
    if (q) md += `| ${g} | ${q.n} | ${pct(q.rate)} |\n`;
  }
  for (const id of HINT_IDS) {
    md += `\n**${id}**\n\n| group | n | agreement | sensitivity | specificity | kappa |\n|---|---|---|---|---|---|\n`;
    for (const g of groups) {
      const s = report.hints[id]?.[g];
      if (s) {
        md += `| ${g} | ${s.n} | ${pct(s.agreement)} | ${pct(s.sensitivity)} | ${pct(s.specificity)} | ${s.kappa?.toFixed(2) ?? "–"} |\n`;
      }
    }
  }
  return md;
}

async function main() {
  const folder = resolve(process.env.INIT_CWD ?? process.cwd(), process.argv[2] ?? "eval-photos");
  if (!existsSync(join(folder, "labels.csv"))) {
    console.error(`No labels.csv in ${folder}. See docs/EVAL.md for the format.`);
    process.exit(2);
  }
  if (!existsSync(join(mediapipeDir, "wasm"))) {
    console.error(
      "Run `pnpm --filter @routinefit/web exec node scripts/mediapipe-assets.mjs` first.",
    );
    process.exit(2);
  }
  const { rows, skipped } = readLabels(folder);
  if (skipped.length)
    console.warn(
      `Skipped ${skipped.length} row(s) (missing consent or bad values):\n  ${skipped.join("\n  ")}`,
    );

  const bundle = await build({
    entryPoints: [join(here, "harness.ts")],
    bundle: true,
    format: "esm",
    write: false,
    platform: "browser",
    target: "es2022",
  });
  const js = bundle.outputFiles[0]?.text ?? "";

  const browser = await chromium.launch();
  const page = await browser.newPage();
  const blocked: string[] = [];
  await page.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== ORIGIN) {
      blocked.push(url.href);
      return route.abort(); // nothing leaves this machine
    }
    if (url.pathname === "/") {
      return route.fulfill({
        contentType: "text/html",
        body: '<script type="module" src="/harness.js"></script>',
      });
    }
    if (url.pathname === "/harness.js")
      return route.fulfill({ contentType: "text/javascript", body: js });
    if (url.pathname.startsWith("/mediapipe/")) {
      const file = join(mediapipeDir, url.pathname.slice("/mediapipe/".length));
      if (existsSync(file)) {
        return route.fulfill({
          contentType: MIME[extname(file)] ?? "application/octet-stream",
          body: readFileSync(file),
        });
      }
    }
    return route.fulfill({ status: 404, body: "" });
  });
  await page.goto(`${ORIGIN}/`);
  await page.waitForFunction(() => "rfAnalyze" in window);

  const byMonk: EvalRow[] = [];
  const byBand: EvalRow[] = [];
  const perPhoto: (HarnessResult & { file: string; monk: number })[] = [];
  for (const r of rows) {
    const path = join(folder, r.file);
    if (!existsSync(path)) {
      console.warn(`missing photo: ${r.file}`);
      continue;
    }
    const mime = MIME[extname(path).toLowerCase()] ?? "image/jpeg";
    const res = await page.evaluate(
      ([b64, m]) =>
        (
          window as unknown as { rfAnalyze: (a: string, b: string) => Promise<HarnessResult> }
        ).rfAnalyze(b64, m),
      [readFileSync(path).toString("base64"), mime] as const,
    );
    perPhoto.push({ ...res, file: r.file, monk: r.monk_band });
    const labels = { dark_circles: r.dark_circles, spots_redness: r.spots_redness, shine: r.shine };
    byMonk.push({ group: `monk-${r.monk_band}`, passedQuality: res.ok, hints: res.hints, labels });
    byBand.push({
      group: res.band ?? "unmeasured",
      passedQuality: res.ok,
      hints: res.hints,
      labels,
    });
  }
  await browser.close();

  const monkGroups = Array.from({ length: 10 }, (_, i) => `monk-${i + 1}`);
  const monkReport = evaluate(byMonk, HINT_IDS);
  const bandReport = evaluate(byBand, HINT_IDS);
  const off = bandsToSwitchOff(bandReport, HINT_IDS, DEPTH_BANDS);
  const suggestion = HINT_IDS.filter((id) => (off[id] ?? []).length)
    .map(
      (id) =>
        `${id}:${(off[id] ?? []).length === DEPTH_BANDS.length ? "*" : (off[id] ?? []).join(",")}`,
    )
    .join(";");

  const md = `# Photo hint eval — ${new Date().toISOString().slice(0, 10)}

Photos: ${perPhoto.length} (rows skipped: ${skipped.length}). Blocked outbound requests: ${blocked.length}.

## By Monk band (self-reported / annotated)

${table(monkReport, monkGroups)}

## By measured depth band (what the app's config switches on/off)

${table(bandReport, [...DEPTH_BANDS, "unmeasured"])}

## Suggested config

Hints with fewer than 10 labelled photos, agreement under 70% or kappa under 0.4 in a band should be
off for that band:

\`\`\`
SKIN_HINTS_OFF=${suggestion}
\`\`\`

Review the Monk-band tables too: if any Monk band does much worse, or fails the quality gate much
more often, treat that as a fairness bug even if the measured-band numbers look fine.
`;
  writeFileSync(join(folder, "report.md"), md);
  writeFileSync(
    join(folder, "report.json"),
    JSON.stringify({ perPhoto, monkReport, bandReport, off }, null, 2),
  );
  console.log(md);
  if (blocked.length)
    console.warn(`Blocked ${blocked.length} outbound request(s):\n  ${blocked.join("\n  ")}`);
}

main().catch((err: unknown) => {
  console.error(err);
  process.exit(1);
});
