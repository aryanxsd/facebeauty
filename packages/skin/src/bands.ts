/**
 * 10-band grouping used for fairness evaluation (Monk Skin Tone scale has 10 tones).
 * Bands are only used to group eval results and to switch hints off per band by config.
 */
export const MONK_BANDS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;
export type MonkBand = (typeof MONK_BANDS)[number];
