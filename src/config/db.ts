import { Pool } from "pg";
import { env } from "./env.js";

export const pool = new Pool({
  connectionString: env.DATABASE_URL || undefined,
});

pool.on("error", (err: Error) => {
  console.error("Unexpected PostgreSQL pool error:", err);
});

export async function testDatabaseConnection(): Promise<void> {
  if (!env.DATABASE_URL) {
    throw new Error("DATABASE_URL is not configured");
  }
  await pool.query("SELECT 1");
}
