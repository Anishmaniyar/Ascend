import { getRedisClient } from "../../cache/redis.client.js";
import { logger } from "../logger/logger.js";

// Fixed-window counter. The Lua script makes INCR + first-time PEXPIRE atomic
// across API instances so concurrent requests cannot reset the window.
const LUA_SCRIPT = `
local current = redis.call('INCR', KEYS[1])
if current == 1 then
  redis.call('PEXPIRE', KEYS[1], ARGV[1])
end
local ttl = redis.call('PTTL', KEYS[1])
if ttl < 0 then
  redis.call('PEXPIRE', KEYS[1], ARGV[1])
  ttl = tonumber(ARGV[1])
end
return {current, ttl}
`;

// Per-instance fallback used when Redis is unavailable (limits are still
// enforced, but only per instance until Redis returns).
const memoryStore = new Map();

const memoryCheck = (key, windowMs) => {
  const now = Date.now();
  const entry = memoryStore.get(key);
  if (!entry || entry.resetAt <= now) {
    const resetAt = now + windowMs;
    memoryStore.set(key, { count: 1, resetAt });
    return { count: 1, resetAt, ttlMs: windowMs };
  }
  entry.count += 1;
  return { count: entry.count, resetAt: entry.resetAt, ttlMs: entry.resetAt - now };
};

export const resetRateLimitMemory = () => memoryStore.clear();

export const checkRateLimit = async ({ key, limit, windowMs }) => {
  let redis = null;
  try {
    redis = await getRedisClient();
  } catch {
    redis = null;
  }

  if (redis && typeof redis.eval === "function") {
    try {
      const res = await redis.eval(LUA_SCRIPT, {
        keys: [key],
        arguments: [String(windowMs)],
      });
      const count = Number(res[0]);
      const ttlMs = Number(res[1]) > 0 ? Number(res[1]) : windowMs;
      const allowed = count <= limit;
      return {
        allowed,
        count,
        limit,
        remaining: Math.max(0, limit - count),
        retryAfterMs: allowed ? 0 : ttlMs,
        resetAt: Date.now() + ttlMs,
      };
    } catch (err) {
      logger.warn(
        { error: err?.message, key },
        "Redis rate limit failed; falling back to in-memory limiter",
      );
    }
  }

  const m = memoryCheck(key, windowMs);
  const allowed = m.count <= limit;
  return {
    allowed,
    count: m.count,
    limit,
    remaining: Math.max(0, limit - m.count),
    retryAfterMs: allowed ? 0 : m.ttlMs,
    resetAt: m.resetAt,
  };
};
