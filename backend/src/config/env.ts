import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

function requireEnv(key: string): string {
  const val = process.env[key];
  if (!val) throw new Error(`Missing required environment variable: ${key}`);
  return val;
}

function parseIntEnv(key: string, defaultValue: number): number {
  const raw = process.env[key];
  if (!raw) return defaultValue;

  const parsed = parseInt(raw, 10);
  if (Number.isNaN(parsed) || parsed < 0) {
    throw new Error(
      `Environment variable ${key} must be a non-negative integer`,
    );
  }

  return parsed;
}

function parseBooleanEnv(key: string, defaultValue: boolean): boolean {
  const raw = process.env[key];
  if (!raw) return defaultValue;

  return ["1", "true", "yes", "on"].includes(raw.toLowerCase());
}

function parseCsvEnv(key: string): string[] {
  const raw = process.env[key];
  if (!raw) return [];

  return raw
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function parseTrustProxy(): boolean | number {
  const raw = process.env.TRUST_PROXY;
  if (!raw) return false;

  if (["true", "yes", "on", "1"].includes(raw.toLowerCase())) return true;
  if (["false", "no", "off", "0"].includes(raw.toLowerCase())) return false;

  const parsed = parseInt(raw, 10);
  if (Number.isNaN(parsed) || parsed < 0) {
    throw new Error(
      "Environment variable TRUST_PROXY must be boolean-like or a non-negative integer",
    );
  }

  return parsed;
}

function parseFloatRangeEnv(
  key: string,
  defaultValue: number,
  min: number,
  max: number,
): number {
  const raw = process.env[key];
  if (!raw) return defaultValue;

  const parsed = parseFloat(raw);
  if (Number.isNaN(parsed) || parsed < min || parsed > max) {
    throw new Error(
      `Environment variable ${key} must be a number between ${min} and ${max}`,
    );
  }

  return parsed;
}

export const env = {
  NODE_ENV: process.env.NODE_ENV || "development",
  PORT: parseInt(process.env.PORT || "4000", 10),
  DATABASE_URL: requireEnv("DATABASE_URL"),
  JWT_SECRET: requireEnv("JWT_SECRET"),
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || "7d",
  TRUST_PROXY: parseTrustProxy(),
  MAX_JSON_BODY_KB: parseIntEnv("MAX_JSON_BODY_KB", 100),
  CORS_ORIGINS: parseCsvEnv("CORS_ORIGINS"),
  CORS_CREDENTIALS: parseBooleanEnv("CORS_CREDENTIALS", true),
  CORS_ALLOW_NO_ORIGIN: parseBooleanEnv("CORS_ALLOW_NO_ORIGIN", true),
  RATE_LIMIT_WINDOW_MS: parseIntEnv("RATE_LIMIT_WINDOW_MS", 15 * 60 * 1000),
  RATE_LIMIT_MAX: parseIntEnv("RATE_LIMIT_MAX", 300),
  AUTH_RATE_LIMIT_WINDOW_MS: parseIntEnv(
    "AUTH_RATE_LIMIT_WINDOW_MS",
    15 * 60 * 1000,
  ),
  AUTH_RATE_LIMIT_MAX: parseIntEnv("AUTH_RATE_LIMIT_MAX", 25),
  REDIS_ENABLED: parseBooleanEnv("REDIS_ENABLED", false),
  REDIS_URL: process.env.REDIS_URL || "redis://localhost:6379",
  REDIS_KEY_PREFIX: process.env.REDIS_KEY_PREFIX || "fnbhq:",
  REDIS_CONNECT_TIMEOUT_MS: parseIntEnv("REDIS_CONNECT_TIMEOUT_MS", 2_000),
  REDIS_FAILURE_BACKOFF_MS: parseIntEnv("REDIS_FAILURE_BACKOFF_MS", 10_000),
  CACHE_DEFAULT_TTL_SEC: parseIntEnv("CACHE_DEFAULT_TTL_SEC", 120),
  CACHE_L1_TTL_SEC: parseIntEnv("CACHE_L1_TTL_SEC", 30),
  CACHE_L1_MAX_ITEMS: parseIntEnv("CACHE_L1_MAX_ITEMS", 2_000),
  CACHE_TTL_JITTER_RATIO: parseFloatRangeEnv(
    "CACHE_TTL_JITTER_RATIO",
    0.15,
    0,
    0.9,
  ),
  CACHE_INVALIDATION_SCAN_COUNT: parseIntEnv(
    "CACHE_INVALIDATION_SCAN_COUNT",
    250,
  ),
};
