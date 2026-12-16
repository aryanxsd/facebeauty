import { describe, expect, it } from "vitest";
import {
  analyzeFace,
  checkQuality,
  concernsFromAnswers,
  deriveHints,
  type Measures,
} from "./analyze";
import { depthBand, ita, srgbToLab } from "./color";
import {
  ALL_HINTS_OFF,
  DEFAULT_HINT_CONFIG,
  anyHintEnabled,
  applyHintOverrides,
  resolveHintSpec,
} from "./config";
import { faceGeometry } from "./geometry";
import { SIZE, TONES, landmarks, paint, solidImage, type RGB } from "./test-face";

const shade = (rgb: RGB, f: number): RGB => [rgb[0] * f, rgb[1] * f, rgb[2] * f];

describe("colour maths", () => {
  it("converts known sRGB values to CIELAB", () => {
    const white = srgbToLab(255, 255, 255);
    expect(white.L).toBeCloseTo(100, 1);
    expect(Math.abs(white.a)).toBeLessThan(0.5);
    expect(Math.abs(white.b)).toBeLessThan(0.5);
    expect(srgbToLab(0, 0, 0).L).toBeCloseTo(0, 5);
    const red = srgbToLab(255, 0, 0);
    expect(red.L).toBeCloseTo(53.24, 1);
    expect(red.a).toBeCloseTo(80.09, 0);
    expect(red.b).toBeCloseTo(67.2, 0);
  });

  it("computes ITA and broad depth bands (Chardon thresholds)", () => {
    expect(ita({ L: 70, a: 10, b: 15 })).toBeCloseTo(53.13, 1);
    expect(ita({ L: 70, a: 10, b: 0.5 })).toBeNull();
    expect(depthBand(60)).toBe("very_light");
    expect(depthBand(50)).toBe("light");
    expect(depthBand(30)).toBe("intermediate");
    expect(depthBand(20)).toBe("tan");
    expect(depthBand(0)).toBe("brown");
    expect(depthBand(-40)).toBe("dark");
  });
});

describe("quality gate", () => {
  it.each(Object.entries(TONES))("passes a clean, even photo for %s skin", (_name, tone) => {
    const r = analyzeFace(solidImage(tone), [landmarks()]);
    expect(r.ok, JSON.stringify(r)).toBe(true);
  });

  it("does not call deep skin 'too dark'", () => {
    const { issues } = checkQuality(solidImage(TONES.veryDeep), [landmarks()]);
    expect(issues).not.toContain("too_dark");
  });

  it("reports no face and multiple faces", () => {
    expect(checkQuality(solidImage(TONES.medium), []).issues).toEqual(["no_face"]);
    expect(checkQuality(solidImage(TONES.medium), [landmarks(), landmarks()]).issues).toEqual([
      "multiple_faces",
    ]);
  });

  it("reports a face that is too small or cut off", () => {
    expect(checkQuality(solidImage(TONES.medium), [landmarks({ scale: 0.3 })]).issues).toContain(
      "too_far",
    );
    expect(checkQuality(solidImage(TONES.medium), [landmarks({ dx: 0.3 })]).issues).toContain(
      "face_cut_off",
    );
  });

  it("reports a turned or tilted head", () => {
    expect(checkQuality(solidImage(TONES.medium), [landmarks({ noseDx: 0.06 })]).issues).toContain(
      "not_facing_forward",
    );
    expect(checkQuality(solidImage(TONES.medium), [landmarks({ roll: 0.12 })]).issues).toContain(
      "not_facing_forward",
    );
  });

  it("reports very dark, blown-out and unevenly lit photos", () => {
    expect(checkQuality(solidImage([3, 3, 3]), [landmarks()]).issues).toContain("too_dark");
    expect(checkQuality(solidImage([255, 255, 255]), [landmarks()]).issues).toContain("too_bright");
    const img = solidImage(TONES.medium);
    paint(img, { x: SIZE / 2, y: 0, w: SIZE / 2, h: SIZE }, shade(TONES.medium, 0.45));
    expect(checkQuality(img, [landmarks()]).issues).toContain("uneven_light");
  });

  it("reports black-and-white or strongly tinted photos as a filter", () => {
    expect(checkQuality(solidImage([150, 150, 150]), [landmarks()]).issues).toContain(
      "colour_filter",
    );
    expect(checkQuality(solidImage([90, 130, 210]), [landmarks()]).issues).toContain(
      "colour_filter",
    );
  });
});

describe("hints", () => {
  function withDarkUnderEyes(tone: RGB, factor: number) {
    const img = solidImage(tone);
    const lms = landmarks();
    const g = faceGeometry(lms, SIZE, SIZE);
    paint(img, g.regions.leftUnderEye, shade(tone, factor));
    paint(img, g.regions.rightUnderEye, shade(tone, factor));
    return { img, lms };
  }

  it("an even face gives no hints", () => {
    const r = analyzeFace(solidImage(TONES.medium), [landmarks()]);
    expect(r.ok && r.hints).toEqual([]);
  });

  it.each([
    ["light", TONES.light],
    ["deep", TONES.deep],
  ] as const)("darker under-eyes give a possible dark-circles hint (%s skin)", (_n, tone) => {
    const { img, lms } = withDarkUnderEyes(tone, 0.8);
    const r = analyzeFace(img, [lms]);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.hints.map((h) => h.id)).toContain("dark_circles");
  });

  it("a hint switched off for a band by config is not shown for that band", () => {
    const { img, lms } = withDarkUnderEyes(TONES.deep, 0.8);
    const on = analyzeFace(img, [lms]);
    if (!on.ok || on.measures.band === null) throw new Error("expected ok");
    const band = on.measures.band;
    const off = {
      ...DEFAULT_HINT_CONFIG,
      dark_circles: {
        ...DEFAULT_HINT_CONFIG.dark_circles,
        enabledBands: DEFAULT_HINT_CONFIG.dark_circles.enabledBands.filter((b) => b !== band),
      },
    };
    const r = analyzeFace(img, [lms], off);
    expect(r.ok && r.hints.map((h) => h.id)).not.toContain("dark_circles");
    // Other bands are unaffected.
    const light = withDarkUnderEyes(TONES.light, 0.8);
    const lr = analyzeFace(light.img, [light.lms], off);
    if (lr.ok && lr.measures.band !== band) {
      expect(lr.hints.map((h) => h.id)).toContain("dark_circles");
    }
  });

  it("the env-style override switches hints off per band", () => {
    const { config, ignored } = applyHintOverrides(
      DEFAULT_HINT_CONFIG,
      "dark_circles:brown,dark; spots_redness:* ; bogus:x; shine:purple",
    );
    expect(config.dark_circles.enabledBands).not.toContain("brown");
    expect(config.dark_circles.enabledBands).not.toContain("dark");
    expect(config.dark_circles.enabledBands).toContain("light");
    expect(config.spots_redness.enabledBands).toEqual([]);
    expect(config.shine.enabledBands).toHaveLength(6);
    expect(ignored).toEqual(["bogus", "shine:purple"]);
    expect(applyHintOverrides(DEFAULT_HINT_CONFIG, undefined).config).toBe(DEFAULT_HINT_CONFIG);
  });

  it("small redder spots give an experimental spots hint", () => {
    const img = solidImage(TONES.medium);
    const lms = landmarks();
    const g = faceGeometry(lms, SIZE, SIZE);
    for (const r of [g.regions.leftCheek, g.regions.rightCheek, g.regions.forehead]) {
      for (let i = 0; i < 3; i++) {
        paint(img, { x: r.x + 4 + i * 14, y: r.y + 4 + i * 10, w: 9, h: 9 }, [200, 90, 90]);
      }
    }
    const res = analyzeFace(img, [lms]);
    if (!res.ok) throw new Error(JSON.stringify(res));
    const spots = res.hints.find((h) => h.id === "spots_redness");
    expect(spots?.experimental).toBe(true);
    expect(spots?.concern).toBe("dark_spots");
  });

  it("bright, colourless forehead patches give a shine hint that prefills nothing", () => {
    const img = solidImage(TONES.medium);
    const lms = landmarks();
    const g = faceGeometry(lms, SIZE, SIZE);
    const f = g.regions.forehead;
    paint(img, { x: f.x + f.w / 3, y: f.y + f.h / 3, w: f.w / 3, h: f.h / 4 }, [246, 244, 240]);
    const res = analyzeFace(img, [lms]);
    if (!res.ok) throw new Error(JSON.stringify(res));
    const shine = res.hints.find((h) => h.id === "shine");
    expect(shine).toBeDefined();
    expect(shine?.concern).toBeNull();
  });

  it("no hints when tone can't be measured reliably", () => {
    const m: Measures = {
      tone: { L: 60, a: 2, b: 0.5 },
      itaDeg: null,
      band: null,
      darkCircleDelta: 20,
      spotFraction: 1,
      shineFraction: 1,
    };
    expect(deriveHints(m)).toEqual([]);
  });
});

describe("concernsFromAnswers", () => {
  it("only 'yes' prefills a concern", () => {
    const hints = [
      { id: "dark_circles", experimental: false, concern: "dark_circles" },
      { id: "spots_redness", experimental: true, concern: "dark_spots" },
      { id: "shine", experimental: false, concern: null },
    ] as const;
    expect(
      concernsFromAnswers(hints, { dark_circles: "yes", spots_redness: "not_sure", shine: "yes" }),
    ).toEqual(["dark_circles"]);
    expect(concernsFromAnswers(hints, { spots_redness: "no" })).toEqual([]);
  });
});

describe("hints are off by default", () => {
  it("an unset SKIN_HINTS_OFF switches every hint off for every band", () => {
    const { config } = applyHintOverrides(DEFAULT_HINT_CONFIG, resolveHintSpec(undefined));
    expect(anyHintEnabled(config)).toBe(false);
    expect(resolveHintSpec(undefined)).toBe(ALL_HINTS_OFF);
  });

  it("'none' turns nothing off; a spec turns off only what it names", () => {
    expect(
      anyHintEnabled(applyHintOverrides(DEFAULT_HINT_CONFIG, resolveHintSpec("none")).config),
    ).toBe(true);
    const partial = applyHintOverrides(
      DEFAULT_HINT_CONFIG,
      resolveHintSpec("dark_circles:*;spots_redness:*"),
    ).config;
    expect(anyHintEnabled(partial)).toBe(true);
    expect(partial.shine.enabledBands).toHaveLength(6);
  });

  it("with every hint off, a clean photo reports hintsEnabled=false and no hints", () => {
    const { config } = applyHintOverrides(DEFAULT_HINT_CONFIG, ALL_HINTS_OFF);
    const r = analyzeFace(solidImage(TONES.medium), [landmarks()], config);
    expect(r.ok && r.hintsEnabled).toBe(false);
    expect(r.ok && r.hints).toEqual([]);
  });
});
