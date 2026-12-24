// Validates that committed environment examples and config files contain the
// keys the applications and Docker stack require. Used by CI.
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const failures = [];

const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");

const requireKeys = (file, keys) => {
  const text = read(file);
  for (const key of keys) {
    if (!new RegExp(`^${key}=`, "m").test(text)) {
      failures.push(`${file}: missing key ${key}`);
    }
  }
};

requireKeys("docker/.env.example", [
  "POSTGRES_USER",
  "POSTGRES_PASSWORD",
  "POSTGRES_DB",
  "JWT_ACCESS_SECRET",
  "JWT_REFRESH_SECRET",
  "GOOGLE_CALLBACK_URL",
  "FRONTEND_URL",
  "CORS_ORIGIN",
  "NEXT_PUBLIC_API_URL",
  "QUEUES_ENABLED",
]);

requireKeys("apps/api/.env.example", [
  "NODE_ENV",
  "PORT",
  "DB_DRIVER",
  "DATABASE_URL",
  "DIRECT_URL",
  "JWT_ACCESS_SECRET",
  "JWT_REFRESH_SECRET",
  "FRONTEND_URL",
  "CORS_ORIGIN",
  "GOOGLE_CLIENT_ID",
  "GOOGLE_CLIENT_SECRET",
  "GOOGLE_CALLBACK_URL",
  "REDIS_HOST",
  "REDIS_PORT",
  "QUEUES_ENABLED",
]);

requireKeys("apps/web/.env.example", ["NEXT_PUBLIC_API_URL"]);

const jsonFiles = [
  "package.json",
  "apps/api/package.json",
  "apps/web/package.json",
  "apps/web/jsconfig.json",
];
for (const file of jsonFiles) {
  try {
    JSON.parse(read(file));
  } catch (err) {
    failures.push(`${file}: invalid JSON (${err.message})`);
  }
}

if (failures.length > 0) {
  console.error("Configuration validation failed:");
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}

console.log("Configuration files are valid.");
