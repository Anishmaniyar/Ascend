import pino from "pino";
import { env } from "../../config/env.js";

const isDevelopment = env.nodeEnv === "development";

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
      "req.headers.authorization",
      "req.headers.cookie",
      "req.cookies.access_token",
      "req.cookies.refresh_token",
    ],
    censor: "[REDACTED]",
  },

  ...(isDevelopment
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
