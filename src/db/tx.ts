import "server-only";

import { Pool } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-serverless";

import { missingDatabaseUrlMessage } from "@/db/load-env";
import * as schema from "@/db/schema";

// Write-path client. The HTTP driver in src/db/index.ts can't run interactive
// transactions or SELECT ... FOR UPDATE, which stock reservation and webhook
// processing need, so those go through a WebSocket Pool instead. Node 22+
// provides the global WebSocket the driver uses. Catalogue reads keep using
// src/db/index.ts.

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error(missingDatabaseUrlMessage);

export const txDb = drizzle(new Pool({ connectionString: databaseUrl }), {
  schema,
});

export type Tx = Parameters<Parameters<typeof txDb.transaction>[0]>[0];
