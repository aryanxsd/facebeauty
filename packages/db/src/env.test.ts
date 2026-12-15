import { describe, expect, it } from "vitest";
import { getDbEnv, isLocalDatabaseUrl } from "./env";

describe("db env", () => {
  it("accepts a postgres url", () => {
    expect(getDbEnv({ DATABASE_URL: "postgres://u:p@localhost:5432/db" }).DATABASE_URL).toContain(
      "localhost",
    );
  });

  it("rejects a missing url", () => {
    expect(() => getDbEnv({})).toThrow(/Invalid database env/);
  });

  it("detects local hosts", () => {
    expect(isLocalDatabaseUrl("postgres://u:p@localhost:5432/db")).toBe(true);
    expect(isLocalDatabaseUrl("postgres://u:p@127.0.0.1/db")).toBe(true);
    expect(isLocalDatabaseUrl("postgres://u:p@ep-x.neon.tech/db")).toBe(false);
  });
});
