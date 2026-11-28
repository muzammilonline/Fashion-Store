import "server-only";

import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";

import { missingDatabaseUrlMessage } from "@/db/load-env";
import * as schema from "@/db/schema";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error(missingDatabaseUrlMessage);

export const db = drizzle(neon(databaseUrl), { schema });
