import { defineConfig } from "drizzle-kit";

import { loadEnv, missingDatabaseUrlMessage } from "./src/db/load-env";

const databaseUrl = loadEnv();

// `generate` works offline; `migrate`/`studio` need a database.
const command = process.argv[2];
if (!databaseUrl && command !== "generate" && command !== "check") {
  throw new Error(missingDatabaseUrlMessage);
}

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dbCredentials: { url: databaseUrl ?? "" },
  strict: true,
  verbose: true,
});
