import "dotenv/config";
import { createApp } from "./app.js";
import { env } from "./config/env.js";
import { startServer } from "./bootstrap/lifecycle.js";

startServer({ createApp, host: env.host, port: env.port });
