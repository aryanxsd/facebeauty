import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";
import { getDbEnv } from "./env";

export type Db = ReturnType<typeof createDb>["db"];

export function createDb(url: string = getDbEnv().DATABASE_URL) {
  const sql = postgres(url, { max: 5 });
  return { db: drizzle(sql, { schema }), close: () => sql.end() };
}
