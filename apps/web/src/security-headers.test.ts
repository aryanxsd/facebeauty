import { describe, expect, it } from "vitest";
import { contentSecurityPolicy, securityHeaders } from "../security-headers";

describe("security headers", () => {
  const prod = contentSecurityPolicy(false);

  it("only lets pages talk to our own origin", () => {
    expect(prod).toContain("connect-src 'self';");
    expect(prod).toContain("default-src 'self'");
    expect(prod).toContain("frame-ancestors 'none'");
    expect(prod).toContain("object-src 'none'");
  });

  it("allows WebAssembly for the on-device photo helper but no eval in production", () => {
    expect(prod).toContain("'wasm-unsafe-eval'");
    expect(prod).not.toContain("'unsafe-eval'");
    expect(contentSecurityPolicy(true)).toContain("'unsafe-eval'");
  });

  it("sets HSTS only in production and limits camera to our own pages", () => {
    const keys = (dev: boolean) => securityHeaders(dev).map((h) => h.key);
    expect(keys(false)).toContain("Strict-Transport-Security");
    expect(keys(true)).not.toContain("Strict-Transport-Security");
    const pp = securityHeaders(false).find((h) => h.key === "Permissions-Policy")?.value;
    expect(pp).toContain("camera=(self)");
    expect(pp).toContain("microphone=()");
  });
});
