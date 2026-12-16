/* global console, process */
// Self-hosts MediaPipe so no third party (CDN) ever sees a user's request (hard rule 1).
// - Copies the WASM runtime from node_modules into public/mediapipe/wasm (gitignored, ~15 MB).
// - Verifies the committed face_landmarker.task against a pinned SHA-256.
// Runs automatically before `dev` and `build`.
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const publicDir = join(here, "..", "public", "mediapipe");
const wasmOut = join(publicDir, "wasm");

// Pinned model. Source: https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task
const MODEL_SHA256 = "64184e229b263107bc2b804c6625db1341ff2bb731874b0bcc2fe6544e0bc9ff";
const modelPath = join(publicDir, "face_landmarker.task");

const require = createRequire(import.meta.url);
const pkgDir = dirname(require.resolve("@mediapipe/tasks-vision"));
const wasmSrc = join(pkgDir, "wasm");

mkdirSync(wasmOut, { recursive: true });
for (const f of ["vision_wasm_internal.js", "vision_wasm_internal.wasm"]) {
  copyFileSync(join(wasmSrc, f), join(wasmOut, f));
}

if (!existsSync(modelPath)) {
  console.error(`Missing ${modelPath}. Download it from the URL in this script.`);
  process.exit(1);
}
const sha = createHash("sha256").update(readFileSync(modelPath)).digest("hex");
if (sha !== MODEL_SHA256) {
  console.error(`face_landmarker.task checksum mismatch: ${sha}`);
  process.exit(1);
}
console.log("MediaPipe assets ready (self-hosted).");
