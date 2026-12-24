// Shared BullMQ connection configuration.
// Queues are opt-in: if QUEUES_ENABLED is not "true" or Redis is unreachable,
// enqueue attempts fail cleanly instead of blocking user-facing requests.

const parseRedisUrl = (url) => {
  try {
    const u = new URL(url);
    const opts = {
      host: u.hostname || "localhost",
      port: Number(u.port) || 6379,
    };
    if (u.password) opts.password = decodeURIComponent(u.password);
    if (u.username) opts.username = decodeURIComponent(u.username);
    const dbPath = u.pathname.replace(/^\//, "");
    if (dbPath) opts.db = Number(dbPath);
    if (u.protocol === "rediss:") opts.tls = {};
    return opts;
  } catch {
    return { host: "localhost", port: 6379 };
  }
};

export const getRedisConnection = () => {
  if (process.env.REDIS_URL) return parseRedisUrl(process.env.REDIS_URL);
  const conn = {
    host: process.env.REDIS_HOST || "localhost",
    port: Number(process.env.REDIS_PORT) || 6379,
  };
  if (process.env.REDIS_PASSWORD) conn.password = process.env.REDIS_PASSWORD;
  return conn;
};

export const isQueuesEnabled = () =>
  String(process.env.QUEUES_ENABLED || "").toLowerCase() === "true";

export class QueueDisabledError extends Error {
  constructor() {
    super("Background queues are disabled");
    this.statusCode = 503;
  }
}
