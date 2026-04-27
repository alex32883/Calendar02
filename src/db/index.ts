import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";
import type { LibSQLDatabase } from "drizzle-orm/libsql";
import path from "path";
import * as schema from "./schema";

type Db = LibSQLDatabase<typeof schema>;

let cached: Db | null = null;
let initPromise: Promise<Db> | null = null;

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

/**
 * Returns a Drizzle instance and applies SQL migrations from `/drizzle` once
 * (needed on Turso/Vercel if `db:push` was never run against the remote DB).
 */
export async function getDb(): Promise<Db> {
  if (cached) return cached;
  if (!initPromise) {
    initPromise = (async () => {
      const client = createClient({
        url: resolveUrl(),
        authToken: process.env.TURSO_AUTH_TOKEN,
      });
      const db = drizzle(client, { schema });
      // Remote Turso DBs often never ran `db:push`; local file DBs use `db:push` instead.
      if (process.env.TURSO_DATABASE_URL) {
        await migrate(db, {
          migrationsFolder: path.join(process.cwd(), "src", "db", "migrations"),
        });
      }
      cached = db;
      return db;
    })();
  }
  return initPromise;
}
