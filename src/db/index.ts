import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL is required");
}

const globalForDb = globalThis as typeof globalThis & {
  __arenaNextJsPostgresqlPool?: Pool;
};

export const pool =
  globalForDb.__arenaNextJsPostgresqlPool ??
  new Pool({
    connectionString: databaseUrl,
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.__arenaNextJsPostgresqlPool = pool;
}

export const db = drizzle(pool);

// Keep Wake Rush leaderboard storage isolated from any other app tables.
let scoresTableReady: Promise<unknown> | undefined;
export function ensureScoresTable() {
  scoresTableReady ??= pool.query(`
    CREATE TABLE IF NOT EXISTS wake_scores (
      id uuid PRIMARY KEY,
      name varchar(16) NOT NULL,
      level integer NOT NULL CHECK (level BETWEEN 1 AND 100),
      stars integer NOT NULL CHECK (stars >= level AND stars <= level * 3)
    )
  `);
  return scoresTableReady;
}
