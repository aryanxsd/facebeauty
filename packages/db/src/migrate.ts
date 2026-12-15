import { fileURLToPath } from "node:url";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { createDb } from "./client";
import { getDbEnv, isLocalDatabaseUrl } from "./env";

// Hard rule (CLAUDE.md): never run migrations against a non-local database without explicit approval.
// To migrate a hosted DB, the owner sets ALLOW_REMOTE_MIGRATE=yes by hand.
async function main() {
  const { DATABASE_URL } = getDbEnv();
  if (!isLocalDatabaseUrl(DATABASE_URL) && process.env.ALLOW_REMOTE_MIGRATE !== "yes") {
    throw new Error("Refusing to migrate a non-local database. Set ALLOW_REMOTE_MIGRATE=yes.");
  }
  const { db, close } = createDb(DATABASE_URL);
  try {
    await migrate(db, { migrationsFolder: fileURLToPath(new URL("../drizzle", import.meta.url)) });
    console.log("Migrations applied.");
  } finally {
    await close();
  }
}

main().catch((err: unknown) => {
  console.error(err);
  process.exit(1);
});
