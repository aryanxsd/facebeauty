import { expect, it } from "vitest";
import { MONK_BANDS } from "./bands";

it("has 10 bands", () => {
  expect(MONK_BANDS).toHaveLength(10);
});
