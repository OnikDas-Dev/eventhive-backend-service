import dotenv from "dotenv";

if (!process.env.VERCEL) {
  dotenv.config({ quiet: true });
}

function cleanEnvValue(value: string | undefined): string | undefined {
  if (!value) {
    return undefined;
  }

  const trimmed = value.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    const unquoted = trimmed.slice(1, -1).trim();
    return unquoted || undefined;
  }

  return trimmed || undefined;
}

function parsePort(rawPort: string | undefined): number {
  const cleaned = cleanEnvValue(rawPort);
  const parsed = Number(cleaned);

  if (Number.isInteger(parsed) && parsed > 0) {
    return parsed;
  }

  return 8000;
}

function parseNodeEnv(
  rawNodeEnv: string | undefined
): "development" | "production" | "test" {
  const cleaned = cleanEnvValue(rawNodeEnv);

  if (
    cleaned === "development" ||
    cleaned === "production" ||
    cleaned === "test"
  ) {
    return cleaned;
  }

  return process.env.VERCEL ? "production" : "development";
}

const databaseUrl = cleanEnvValue(process.env.DATABASE_URL) ?? "";
const jwtSecret = cleanEnvValue(process.env.JWT_SECRET) ?? "";
const jwtExpiresIn = cleanEnvValue(process.env.JWT_EXPIRES_IN) ?? "7d";

if (!databaseUrl) {
  console.warn("Warning: DATABASE_URL is not set in environment variables");
}

if (!jwtSecret) {
  console.warn("Warning: JWT_SECRET is not set in environment variables");
}

export const env = {
  NODE_ENV: parseNodeEnv(process.env.NODE_ENV),
  PORT: parsePort(process.env.PORT),
  DATABASE_URL: databaseUrl,
  JWT_SECRET: jwtSecret,
  JWT_EXPIRES_IN: jwtExpiresIn,
};
