// Centralized environment config.
// Nothing outside this file should read process.env directly.
// Flow: process.env -> env (here) -> services -> controllers
//
// NOTE: console.error + process.exit(1) is allowed ONLY here on boot
// validation failure — logger doesn't exist yet (it imports this file).

import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  LOG_LEVEL: z
    .enum(["trace", "debug", "info", "warn", "error", "fatal", "silent"])
    .default("info"),
  PORT: z.coerce.number().default(5000),
  HOST: z.string().optional().default("0.0.0.0"),
  // Driver adapter selection: `neon` (serverless, production default) or
  // `pg` (standard driver for local Docker / self-hosted Postgres).
  DB_DRIVER: z.enum(["neon", "pg"]).default("neon"),
  DATABASE_URL: z.string().optional().default(""),
  DIRECT_URL: z.string().optional().default(""),
  METRICS_ENABLED: z.enum(["true", "false"]).default("true"),
  // When set, /metrics requires `Authorization: Bearer <token>`.
  METRICS_TOKEN: z.string().optional().default(""),
  GOOGLE_CLIENT_ID: z.string().optional().default(""),
  GOOGLE_CLIENT_SECRET: z.string().optional().default(""),
  GOOGLE_CALLBACK_URL: z
    .string()
    .optional()
    .default("http://localhost:5000/api/v1/auth/google/callback"),
  JWT_ACCESS_SECRET: z.string().optional().default(""),
  JWT_REFRESH_SECRET: z.string().optional().default(""),
  JWT_ACCESS_EXPIRES_IN: z.string().optional().default("15m"),
  JWT_REFRESH_EXPIRES_IN: z.string().optional().default("7d"),
  FRONTEND_URL: z.string().optional().default("http://localhost:3000"),
  CORS_ORIGIN: z.string().optional().default("*"),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("Invalid environment configuration:", parsed.error.flatten().fieldErrors);
  process.exit(1);
}

const e = parsed.data;

if (e.NODE_ENV === "production" && e.CORS_ORIGIN === "*") {
  console.error(
    "Invalid environment configuration: CORS_ORIGIN must not be '*' when credentials are enabled",
  );
  process.exit(1);
}

export const env = Object.freeze({
  nodeEnv: e.NODE_ENV,
  logLevel: e.LOG_LEVEL,
  port: e.PORT,
  host: e.HOST,
  google: Object.freeze({
    // OAuth client credentials (NOT "API keys").
    // clientSecret must stay server-side, never expose to the frontend.
    clientId: e.GOOGLE_CLIENT_ID,
    clientSecret: e.GOOGLE_CLIENT_SECRET,
    callbackUrl: e.GOOGLE_CALLBACK_URL,
  }),
  jwt: Object.freeze({
    accessSecret: e.JWT_ACCESS_SECRET,
    refreshSecret: e.JWT_REFRESH_SECRET,
    accessExpiresIn: e.JWT_ACCESS_EXPIRES_IN,
    refreshExpiresIn: e.JWT_REFRESH_EXPIRES_IN,
  }),
  // Where the Google callback redirects after issuing the session.
  // No tokens are ever placed in this URL.
  frontendUrl: e.FRONTEND_URL.replace(/\/$/, ""),
  corsOrigin: e.CORS_ORIGIN,
  dbDriver: e.DB_DRIVER,
  databaseUrl: e.DATABASE_URL,
  directUrl: e.DIRECT_URL,
  metricsEnabled: e.METRICS_ENABLED === "true",
  metricsToken: e.METRICS_TOKEN,
});

export const isGoogleConfigured = () => {
  return Boolean(env.google.clientId && env.google.clientSecret);
};
