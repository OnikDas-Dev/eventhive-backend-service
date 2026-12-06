import type { Server } from "node:http";
import { app } from "./app.js";
import { pool, testDatabaseConnection } from "./config/db.js";
import { env } from "./config/env.js";

let server: Server | undefined;

async function startServer(): Promise<void> {
  try {
    await testDatabaseConnection();
    console.log("PostgreSQL connected successfully");

    server = app.listen(env.PORT, () => {
      console.log(`EventHive Backend Service listening on port ${env.PORT}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    await pool.end().catch(() => undefined);
    process.exit(1);
  }
}

async function shutdown(signal: string): Promise<void> {
  console.log(`Received ${signal}. Shutting down gracefully...`);

  if (!server) {
    await pool.end().catch(() => undefined);
    process.exit(0);
  }

  server.close(async (closeErr) => {
    if (closeErr) {
      console.error("Error closing HTTP server:", closeErr);
      process.exit(1);
    }
    try {
      await pool.end();
      process.exit(0);
    } catch (poolErr) {
      console.error("Error closing PostgreSQL pool:", poolErr);
      process.exit(1);
    }
  });
}

if (!process.env.VERCEL) {
  process.on("SIGINT", () => {
    void shutdown("SIGINT");
  });

  process.on("SIGTERM", () => {
    void shutdown("SIGTERM");
  });

  void startServer();
}

export { app };
export default app;
