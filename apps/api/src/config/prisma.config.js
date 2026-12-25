// src/config/prisma.config.js
import "dotenv/config";
import { defineConfig } from "prisma/config";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export default defineConfig({
  schema: path.resolve(__dirname, "../../prisma/schema.prisma"),
  datasource: {
    // Prefer the direct (non-pooled) URL for CLI commands like migrate deploy;
    // Neon's pooler cannot safely run migrations.
    url: process.env.DIRECT_URL || process.env.DATABASE_URL || "",
  },
});
