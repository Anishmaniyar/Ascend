import cors from "cors";
import { env } from "../config/env.js";

export function registerCors(app) {
  app.use(
    cors({
      origin: env.corsOrigin,
      credentials: true,
    }),
  );
}
