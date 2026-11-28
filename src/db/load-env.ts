// Loads .env.local for scripts that run outside Next (drizzle-kit, the seed).
// Next loads it automatically for the app itself. A missing file is fine when
// DATABASE_URL is already set in the environment (e.g. CI).

import { existsSync } from "node:fs";

export const missingDatabaseUrlMessage =
  "DATABASE_URL is not set. Add your Neon connection string to .env.local (see .env.example).";

export function loadEnv(): string | undefined {
  if (existsSync(".env.local")) process.loadEnvFile(".env.local");
  return process.env.DATABASE_URL || undefined;
}
