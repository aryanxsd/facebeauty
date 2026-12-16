import { describe, expect, it } from "vitest";
import { RateLimiter, clientIp } from "./rate-limit";

describe("RateLimiter", () => {
  it("allows up to the limit per window, then blocks until the window resets", () => {
    let t = 0;
    const rl = new RateLimiter(3, 1000, () => t);
    expect([1, 2, 3].map(() => rl.hit("a").ok)).toEqual([true, true, true]);
    const blocked = rl.hit("a");
    expect(blocked.ok).toBe(false);
    expect(blocked.retryAfterSec).toBe(1);
    expect(rl.hit("b").ok).toBe(true); // other keys unaffected
    t = 1000;
    expect(rl.hit("a").ok).toBe(true);
  });

  it("never grows past maxKeys", () => {
    let t = 0;
    const rl = new RateLimiter(1, 1000, () => t, 3);
    ["a", "b", "c", "d", "e"].forEach((k) => rl.hit(k));
    t = 5000;
    expect(rl.hit("z").ok).toBe(true);
  });
});

describe("clientIp", () => {
  const h = (o: Record<string, string>) => new Headers(o);
  it("uses the first x-forwarded-for address", () => {
    expect(clientIp(h({ "x-forwarded-for": "1.2.3.4, 10.0.0.1" }))).toBe("1.2.3.4");
    expect(clientIp(h({ "x-real-ip": "5.6.7.8" }))).toBe("5.6.7.8");
    expect(clientIp(h({}))).toBe("unknown");
    expect(clientIp(h({ "cf-connecting-ip": "9.9.9.9", "x-forwarded-for": "6.6.6.6" }))).toBe(
      "9.9.9.9",
    );
    expect(clientIp(h({ "x-nf-client-connection-ip": "8.8.8.8" }))).toBe("8.8.8.8");
  });
});
