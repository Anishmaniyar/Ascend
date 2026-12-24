import cors from "cors";
import { env } from "../config/env.js";

export function registerCors(app) {
  const allowed = String(env.corsOrigin || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const allowAll = allowed.includes("*");

  const originCheck = allowAll
    ? true
    : (origin, callback) => {
        // Same-origin / server-to-server requests have no Origin header.
        if (!origin) return callback(null, true);
        return callback(null, allowed.includes(origin));
      };

  app.use(
    cors({
      origin: originCheck,
      credentials: true,
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    }),
  );
}
