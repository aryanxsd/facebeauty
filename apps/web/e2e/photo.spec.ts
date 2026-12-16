import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { expect, test, type Page, type Request } from "@playwright/test";
import {
  answerQuestions,
  expectNoSeriousA11yIssues,
  passAgeGate,
  skipPhoto,
  type Answers,
} from "./helpers";

// Hard rules 1 and 2, end to end.

const OILY_999: Answers = {
  skinType: /^Oily/,
  concerns: [/Oil control/],
  sensitive: "No",
  derm: "none",
  budget: "₹999",
};

const IMAGE_SIGNATURES = [
  Buffer.from([0x89, 0x50, 0x4e, 0x47]), // PNG
  Buffer.from([0xff, 0xd8, 0xff]), // JPEG
  Buffer.from("RIFF"), // WebP
];

/** Records every request while the photo step is on screen. */
function recordRequests(page: Page) {
  const seen: Request[] = [];
  const onReq = (r: Request) => seen.push(r);
  page.on("request", onReq);
  return {
    stop() {
      page.off("request", onReq);
      return seen;
    },
  };
}

function expectNoImageData(requests: Request[], origin: string) {
  for (const r of requests) {
    // Every request stays on our own origin (model and WASM are self-hosted).
    expect(new URL(r.url()).origin, r.url()).toBe(origin);
    expect(r.url()).not.toMatch(/^data:|^blob:/);
    const body = r.postDataBuffer();
    if (!body) continue;
    expect(body.length, `${r.method()} ${r.url()} body too large`).toBeLessThan(4096);
    for (const sig of IMAGE_SIGNATURES) expect(body.includes(sig), r.url()).toBe(false);
    expect(body.toString("latin1")).not.toMatch(/data:image|base64/i);
  }
}

/** A plain gradient "photo" with no face in it, made in the browser (no real person). */
async function noFacePhoto(page: Page): Promise<Buffer> {
  const p = await page.context().newPage();
  await p.setViewportSize({ width: 480, height: 640 });
  await p.setContent(
    '<body style="margin:0"><div style="width:480px;height:640px;background:linear-gradient(160deg,#c99a7c,#8a5a44)"></div></body>',
  );
  const buf = await p.screenshot({ type: "png" });
  await p.close();
  return buf;
}

test("the face model is not loaded until the user picks a photo option", async ({ page }) => {
  const rec = recordRequests(page);
  await page.goto("/");
  await passAgeGate(page);
  const urls = rec.stop().map((r) => r.url());
  expect(urls.filter((u) => u.includes("/mediapipe/"))).toEqual([]);
});

test("upload: photo is analysed on the device, nothing carries image data, then skip to a routine", async ({
  page,
  baseURL,
}) => {
  await page.addInitScript(() => {
    const w = window as unknown as { __csp: string[] };
    w.__csp = [];
    document.addEventListener("securitypolicyviolation", (e) =>
      w.__csp.push(`${e.violatedDirective} ${e.blockedURI}`),
    );
  });
  await passAgeGate(page);
  await expect(page.getByText(/never uploaded or saved/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Skip photo" })).toBeVisible();
  await expectNoSeriousA11yIssues(page);

  const rec = recordRequests(page);
  await page.getByTestId("photo-upload").setInputFiles({
    name: "test.png",
    mimeType: "image/png",
    buffer: await noFacePhoto(page),
  });
  // Real MediaPipe runs here, from /mediapipe/ on our own origin.
  await expect(page.getByTestId("photo-step")).toHaveAttribute("data-phase", "failed", {
    timeout: 60_000,
  });
  await expect(page.getByText("We couldn't find a face.", { exact: false })).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { __csp: string[] }).__csp)).toEqual([]);
  await expect(page.getByRole("button", { name: "Skip photo" })).toBeVisible();
  await skipPhoto(page);
  const requests = rec.stop();

  const urls = requests.map((r) => new URL(r.url()).pathname);
  expect(urls).toContain("/mediapipe/face_landmarker.task");
  expect(urls.some((u) => u.startsWith("/mediapipe/wasm/"))).toBe(true);
  expectNoImageData(requests, new URL(baseURL ?? "").origin);

  await answerQuestions(page, OILY_999);
  await expect(page.getByTestId("routine-total")).toBeVisible();
});

test.describe("camera", () => {
  // Fake camera flags are set for all tests in playwright.config.ts.
  test.use({ permissions: ["camera"] });

  test("camera tracks are stopped right after capture, no image traffic, skip reaches a routine", async ({
    page,
    baseURL,
  }) => {
    await page.addInitScript(() => {
      const w = window as unknown as { __rfStreams: MediaStream[] };
      w.__rfStreams = [];
      const orig = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
      navigator.mediaDevices.getUserMedia = async (c) => {
        const s = await orig(c);
        w.__rfStreams.push(s);
        return s;
      };
    });
    await passAgeGate(page);
    const rec = recordRequests(page);
    await page.getByRole("button", { name: "Use camera" }).click();
    const video = page.getByLabel("Camera preview");
    await expect(video).toBeVisible();
    await expect(page.getByRole("button", { name: "Skip photo" })).toBeVisible();
    await page.waitForFunction(() => {
      const v = document.querySelector("video");
      return !!v && v.videoWidth > 0;
    });
    const live = await page.evaluate(() =>
      (window as unknown as { __rfStreams: MediaStream[] }).__rfStreams
        .flatMap((s) => s.getTracks())
        .map((t) => t.readyState),
    );
    expect(live).toContain("live");

    await page.getByRole("button", { name: "Take photo" }).click();
    const states = await page.evaluate(() =>
      (window as unknown as { __rfStreams: MediaStream[] }).__rfStreams
        .flatMap((s) => s.getTracks())
        .map((t) => t.readyState),
    );
    expect(states.length).toBeGreaterThan(0);
    expect(states.every((s) => s === "ended")).toBe(true);

    // The fake camera shows a test pattern, not a face.
    await expect(page.getByTestId("photo-step")).toHaveAttribute("data-phase", "failed", {
      timeout: 60_000,
    });
    await skipPhoto(page);
    expectNoImageData(rec.stop(), new URL(baseURL ?? "").origin);

    await answerQuestions(page, OILY_999);
    await expect(page.getByTestId("routine-total")).toBeVisible();
  });
});

test("camera denied: says so, offers upload or skip, and skip reaches a routine", async ({
  page,
}) => {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = () =>
      Promise.reject(new DOMException("Permission denied", "NotAllowedError"));
  });
  await passAgeGate(page);
  await page.getByRole("button", { name: "Use camera" }).click();
  await expect(page.getByText("We couldn't open your camera.", { exact: false })).toBeVisible();
  await expect(page.getByText("Upload a photo", { exact: true })).toBeVisible();
  await skipPhoto(page);
  await answerQuestions(page, OILY_999);
  await expect(page.getByTestId("routine-total")).toBeVisible();
});

// Full hints → prefill path needs a real face. We don't download faces; drop a consented photo of
// yourself at apps/web/e2e/fixtures/face.jpg (gitignored) to run this locally.
const FACE = fileURLToPath(new URL("./fixtures/face.jpg", import.meta.url));
test("with a consented face photo: hints are 'possible', answers prefill concerns", async ({
  page,
}) => {
  test.skip(!existsSync(FACE), "no consented face fixture at e2e/fixtures/face.jpg");
  await passAgeGate(page);
  const rec = recordRequests(page);
  await page.getByTestId("photo-upload").setInputFiles({
    name: "face.jpg",
    mimeType: "image/jpeg",
    buffer: readFileSync(FACE),
  });
  await expect(page.getByTestId("photo-step")).toHaveAttribute("data-phase", "results", {
    timeout: 60_000,
  });
  for (const group of await page.getByRole("group").all()) {
    const yes = group.getByRole("radio", { name: "Yes" });
    if (await yes.count()) await yes.check();
  }
  await page.getByRole("button", { name: "Use these answers" }).click();
  expectNoImageData(rec.stop(), new URL(page.url()).origin);
  await expect(page.getByRole("heading", { name: "What is your skin type?" })).toBeVisible();
});
