import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { collectStrings, findBannedWords } from "@routinefit/core";
import { en } from "./en";

// Hard rule 3: no medical claims in user-facing copy.

const SRC = fileURLToPath(new URL("..", import.meta.url));

function listUiFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return listUiFiles(full);
    return /\.(tsx|ts)$/.test(name) && !/\.test\.tsx?$/.test(name) ? [full] : [];
  });
}

describe("banned words in user-facing copy", () => {
  it("copy dictionary has no banned words", () => {
    const hits = collectStrings(en).flatMap(({ path, text }) =>
      findBannedWords(text).map((h) => `${path}: "${h.match}"`),
    );
    expect(hits).toEqual([]);
  });

  it("no UI source file contains a banned word in a string or JSX text", () => {
    // Belt and braces: catches copy written inline instead of in en.ts.
    const hits: string[] = [];
    for (const file of listUiFiles(SRC)) {
      const source = readFileSync(file, "utf8")
        .replace(/\/\*[\s\S]*?\*\//g, "") // block comments
        .replace(/^\s*\/\/.*$/gm, ""); // line comments
      for (const h of findBannedWords(source)) {
        hits.push(`${relative(SRC, file)}: "${h.match}"`);
      }
    }
    expect(hits).toEqual([]);
  });
});
