import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import type { LibSQLDatabase } from "drizzle-orm/libsql";
import * as schema from "./schema";

type Db = LibSQLDatabase<typeof schema>;

let cached: Db | null = null;

function resolveUrl(): string {
  const url = process.env.TURSO_DATABASE_URL;
  if (url) return url;
  if (process.env.VERCEL === "1" || process.env.NODE_ENV === "production") {
    throw new Error(
      "Missing TURSO_DATABASE_URL. Add a Turso database and set TURSO_DATABASE_URL and TURSO_AUTH_TOKEN in Vercel project settings.",
    );
  }
  return "file:./local.db";
}

export function getDb(): Db {
  if (cached) return cached;
  const client = createClient({
    url: resolveUrl(),
    authToken: process.env.TURSO_AUTH_TOKEN,
  });
  cached = drizzle(client, { schema });
  return cached;
}
