import pino from "pino";
import { env } from "../../config/env.js";

export const logger = pino({
  name: "ascend",
  level: env.logLevel ?? "info",

  base: {
    service: "ascend-api",
    environment: env.nodeEnv ?? "development",
  },

  redact: {
    paths: [
      "password",
      "token",
      "accessToken",
      "refreshToken",
      "tokenHash",
      "id_token",
      "code",
      "clientSecret",
      "secret",
      "apiKey",
      "authorization",
      "cookie",
      "access_token",
      "headers.authorization",
      "headers.cookie",
      "payload.password",
      "payload.token",
      "payload.secret",
      "payload.email",
      "payload.phone",
      "email",
      "*.email",
      "req.headers.authorization",
      "req.headers.cookie",
      "req.cookies.access_token",
      "req.cookies.refresh_token",
    ],
    censor: "[REDACTED]",
  },

  ...(process.env.LOG_PRETTY === "true"
    ? {
        transport: {
          target: "pino-pretty",
          options: {
            colorize: true,
            translateTime: "SYS:standard",
            ignore: "pid,hostname",
          },
        },
      }
    : {}),
});
