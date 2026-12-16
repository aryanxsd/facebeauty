import { describe, expect, it } from "vitest";
import { parseLeadForm } from "./lead-schema";

const ID = "3f0e6c2a-8b9d-4c1e-9f2a-1b2c3d4e5f60";
const fd = (o: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(o)) f.append(k, v);
  return f;
};

describe("parseLeadForm", () => {
  it("accepts an email with consent and normalises it", () => {
    expect(
      parseLeadForm(fd({ routineId: ID, channel: "email", contact: " A@B.COM ", consent: "yes" })),
    ).toEqual({ ok: true, routineId: ID, channel: "email", contact: "a@b.com" });
  });

  it("accepts an Indian WhatsApp number", () => {
    const r = parseLeadForm(
      fd({ routineId: ID, channel: "whatsapp", contact: "98765 43210", consent: "yes" }),
    );
    expect(r).toMatchObject({ ok: true, contact: "+919876543210" });
  });

  it("requires an explicit consent tick", () => {
    expect(parseLeadForm(fd({ routineId: ID, channel: "email", contact: "a@b.com" }))).toEqual({
      ok: false,
      error: "consent",
    });
  });

  it("reports a bad contact for the chosen channel", () => {
    expect(
      parseLeadForm(fd({ routineId: ID, channel: "whatsapp", contact: "123", consent: "yes" })),
    ).toEqual({ ok: false, error: "whatsapp" });
    expect(
      parseLeadForm(fd({ routineId: ID, channel: "email", contact: "nope", consent: "yes" })),
    ).toEqual({ ok: false, error: "email" });
  });

  it("rejects a bad routine id or channel", () => {
    expect(
      parseLeadForm(fd({ routineId: "x", channel: "email", contact: "a@b.com", consent: "yes" })),
    ).toMatchObject({ ok: false, error: "invalid" });
    expect(
      parseLeadForm(fd({ routineId: ID, channel: "sms", contact: "a@b.com", consent: "yes" })),
    ).toMatchObject({ ok: false, error: "invalid" });
  });
});
