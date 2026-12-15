import { defineConfig } from "drizzle-kit";

export default defineConfig({
  schema: "./src/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url:
      process.env.DATABASE_URL ??
      "postgres://routinefit:routinefit_local@localhost:5442/routinefit",
  },
  strict: true,
  verbose: true,
});
