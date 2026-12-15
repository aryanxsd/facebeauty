import { z } from "zod";

const dbEnvSchema = z.object({
  DATABASE_URL: z.string().url().startsWith("postgres"),
});

export type DbEnv = z.infer<typeof dbEnvSchema>;

/** Parses DB env lazily so importing the schema never needs a database. */
export function getDbEnv(source: Record<string, string | undefined> = process.env): DbEnv {
  const parsed = dbEnvSchema.safeParse(source);
  if (!parsed.success) {
    throw new Error(`Invalid database env: ${z.prettifyError(parsed.error)}`);
  }
  return parsed.data;
}

/** Hard rule: migrations run only against a local database unless explicitly allowed. */
export function isLocalDatabaseUrl(url: string): boolean {
  const host = new URL(url).hostname;
  return host === "localhost" || host === "127.0.0.1" || host === "::1" || host === "[::1]";
}
