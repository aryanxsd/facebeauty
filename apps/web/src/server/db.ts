import "server-only";
import { createDb, type Db } from "@routinefit/db";
import { getServerEnv } from "@/env";

const globalForDb = globalThis as unknown as { routinefitDb?: Db };

/** One pooled connection per server process (survives dev hot reloads). */
export function getDb(): Db {
  if (!globalForDb.routinefitDb) {
    globalForDb.routinefitDb = createDb(getServerEnv().DATABASE_URL).db;
  }
  return globalForDb.routinefitDb;
}
