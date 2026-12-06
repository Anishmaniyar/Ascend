import { createClient as createRedis } from "redis";
import { logger } from "../shared/logger/logger.js";

let client = null;
let connecting = null;
let redisDisabled = false;
let fallbackClient = null;

const metrics = {
  hits: 0,
  misses: 0,
  errors: 0,
  stampedeEvents: 0,
};

// ---------------------------------------------------------------------------
// Cache key + TTL definitions (named exports so `import { CACHE_KEYS }` works)
// ---------------------------------------------------------------------------

export const CACHE_TTL = Object.freeze({
  USER_PROFILE: 300,
  USER_STATS: 300,
  PRACTICE_HISTORY: 300,
  ATTEMPTED_QUESTIONS: 300,
  CURRICULUM_TREE: 3600,
  QUESTIONS_BY_SUBTOPIC: 300,
});

export const CACHE_STAMPEDE = Object.freeze({
  LOCK_TTL: 30_000,
});

export const CACHE_KEYS = Object.freeze({
  USER_PROFILE: (userId) => `cache:user:profile:${userId}`,
  USER_STATS: (userId) => `cache:user:stats:${userId}`,
  PRACTICE_HISTORY: (userId) => `cache:user:practice-history:${userId}`,
  ATTEMPTED_QUESTIONS: (userId) => `cache:user:attempted:${userId}`,
  CURRICULUM_TREE: "cache:curriculum:tree",
  QUESTIONS_BY_SUBTOPIC: (subtopicId, filters = {}) => {
    const { difficulty, companyName, search, cursor, limit, sortBy, sortOrder } =
      filters || {};
    const parts = [`cache:questions:subtopic:${subtopicId}`];
    if (difficulty) parts.push(`d:${difficulty}`);
    if (companyName) parts.push(`c:${companyName}`);
    if (search) parts.push(`s:${search}`);
    if (cursor) parts.push(`cur:${cursor}`);
    if (limit) parts.push(`l:${limit}`);
    if (sortBy) parts.push(`sb:${sortBy}`);
    if (sortOrder) parts.push(`so:${sortOrder}`);
    return parts.join(":");
  },
});

// ---------------------------------------------------------------------------
// In-memory fallback used when Redis is unavailable. Keeps the API working
// (cache always misses -> DB fallback) without requiring a local Redis server.
// ---------------------------------------------------------------------------

const createMemoryClient = () => {
  const store = new Map();
  const timers = new Map();

  const clearTimer = (key) => {
    if (timers.has(key)) {
      clearTimeout(timers.get(key));
      timers.delete(key);
    }
  };

  return {
    isOpen: true,
    on() {},
    async connect() {
      return this;
    },
    async quit() {
      return "OK";
    },
    async disconnect() {
      return "OK";
    },
    async get(key) {
      const entry = store.get(key);
      return entry ? entry.value : null;
    },
    async set(key, value, ...args) {
      let ttlMs = null;
      let onlyIfAbsent = false;
      for (let i = 0; i < args.length; i++) {
        const flag = String(args[i]).toUpperCase();
        if (flag === "EX") {
          ttlMs = Number(args[i + 1]) * 1000;
          i++;
        } else if (flag === "PX") {
          ttlMs = Number(args[i + 1]);
          i++;
        } else if (flag === "NX") {
          onlyIfAbsent = true;
        }
      }
      if (onlyIfAbsent && store.has(key)) return null;
      clearTimer(key);
      store.set(key, { value: String(value) });
      if (ttlMs) {
        const t = setTimeout(() => store.delete(key), ttlMs);
        if (typeof t.unref === "function") t.unref();
        timers.set(key, t);
      }
      return "OK";
    },
    async del(...keys) {
      let count = 0;
      for (const key of keys) {
        if (store.delete(key)) count++;
        clearTimer(key);
      }
      return count;
    },
    async mGet(...keys) {
      return keys.map((key) => {
        const entry = store.get(key);
        return entry ? entry.value : null;
      });
    },
    async keys(pattern) {
      const escaped = pattern
        .replace(/[.+^${}()|[\]\\]/g, "\\$&")
        .replace(/\*/g, ".*")
        .replace(/\?/g, ".");
      const regex = new RegExp(`^${escaped}$`);
      return [...store.keys()].filter((key) => regex.test(key));
    },
  };
};

const getFallbackClient = () => {
  if (!fallbackClient) fallbackClient = createMemoryClient();
  return fallbackClient;
};

// ---------------------------------------------------------------------------
// Redis client
// ---------------------------------------------------------------------------

const buildRedisOptions = () => {
  if (process.env.REDIS_URL) {
    return { url: process.env.REDIS_URL };
  }
  return {
    socket: {
      host: process.env.REDIS_HOST || "localhost",
      port: Number(process.env.REDIS_PORT) || 6379,
    },
  };
};

const connectWithTimeout = (redisClient, ms) =>
  Promise.race([
    redisClient.connect(),
    new Promise((_, reject) => {
      const t = setTimeout(
        () => reject(new Error("Redis connect timeout")),
        ms,
      );
      if (typeof t.unref === "function") t.unref();
    }),
  ]);

export const getRedisClient = async () => {
  if (redisDisabled) return getFallbackClient();
  if (client && client.isOpen) return client;
  if (connecting) return connecting;

  connecting = (async () => {
    let redisClient;
    try {
      redisClient = createRedis(buildRedisOptions());
      redisClient.on("error", (err) => {
        try {
          logger.debug({ error: err.message }, "Redis client error");
        } catch {
          /* logger not ready - ignore */
        }
      });
      await connectWithTimeout(redisClient, 2000);
      client = redisClient;
      return client;
    } catch (err) {
      redisDisabled = true;
      try {
        logger.warn(
          { error: err.message },
          "Redis unavailable; using in-memory cache fallback",
        );
      } catch {
        /* logger not ready - ignore */
      }
      try {
        if (redisClient) {
          if (typeof redisClient.destroy === "function") {
            redisClient.destroy();
          } else if (typeof redisClient.disconnect === "function") {
            await redisClient.disconnect();
          }
        }
      } catch {
        /* ignore cleanup errors */
      }
      client = getFallbackClient();
      return client;
    }
  })();

  try {
    return await connecting;
  } finally {
    connecting = null;
  }
};

export const disconnectRedis = async () => {
  if (client && client !== fallbackClient && client.isOpen) {
    try {
      await client.quit();
    } catch {
      /* ignore */
    }
  }
  client = null;
};

// ---------------------------------------------------------------------------
// Cache-aside helpers
// ---------------------------------------------------------------------------

// Decorator-style cache-aside wrapper for async functions
export const withCacheAside = async (
  cacheKey,
  fetchFn,
  ttl = CACHE_TTL.USER_PROFILE,
  stampedeProtection = true,
) => {
  const redis = await getRedisClient();

  try {
    // Check cache first
    const cached = await redis.get(cacheKey);

    if (cached !== null) {
      metrics.hits++;
      const data = JSON.parse(cached);
      return { data, fromCache: true, hit: true };
    }

    metrics.misses++;

    // Cache stampede protection: use a mutex/lock key to prevent
    // concurrent requests all hitting the DB at once after a cache miss
    if (stampedeProtection) {
      const lockKey = `${cacheKey}:lock`;
      const lockId = `${Date.now()}-${Math.random().toString(36).slice(2)}`;

      // Try to acquire the lock
      const acquired = await redis.set(
        lockKey,
        lockId,
        "PX",
        CACHE_STAMPEDE.LOCK_TTL,
        "NX",
      );

      if (!acquired) {
        // Another request is fetching; wait briefly and return stale value
        // if it becomes available, otherwise fall through to fetch.
        metrics.stampedeEvents++;
        await new Promise((resolve) => setTimeout(resolve, 50));
        const retryCached = await redis.get(cacheKey);
        if (retryCached !== null) {
          metrics.hits++;
          const data = JSON.parse(retryCached);
          return { data, fromCache: true, hit: true };
        }
      }

      try {
        // Execute fetch function
        const data = await fetchFn();

        // Store in cache
        await redis.set(cacheKey, JSON.stringify(data), "EX", ttl);

        return { data, fromCache: false, hit: false };
      } finally {
        // Always try to release lock even if fetch failed
        try {
          const currentLock = await redis.get(lockKey);
          if (currentLock === lockId) {
            await redis.del(lockKey);
          }
        } catch {
          // Ignore lock release errors
        }
      }
    } else {
      // No stampede protection - just fetch directly
      const data = await fetchFn();

      // Store in cache
      await redis.set(cacheKey, JSON.stringify(data), "EX", ttl);

      return { data, fromCache: false, hit: false };
    }
  } catch (error) {
    metrics.errors++;
    logger.warn(
      { error: error.message, cacheKey },
      "Redis error, falling back to DB",
    );
    const data = await fetchFn();
    return { data, fromCache: false, hit: false, redisError: true };
  }
};

// Batch cache-aside for multiple keys
export const withBatchCacheAside = async (
  keys,
  fetchFns,
  ttl = CACHE_TTL.USER_PROFILE,
) => {
  const redis = await getRedisClient();

  try {
    // Get all cached values
    const cachedValues = await redis.mGet(...keys);

    const results = {};
    const missingKeys = [];

    keys.forEach((key, i) => {
      if (cachedValues[i] !== null) {
        results[key] = {
          data: JSON.parse(cachedValues[i]),
          fromCache: true,
          hit: true,
        };
      } else {
        results[key] = {
          fromCache: false,
          hit: false,
          key,
        };
        missingKeys.push(i);
      }
    });

    // Fetch missing keys in parallel
    if (missingKeys.length > 0) {
      const fetchPromises = missingKeys.map((i) => fetchFns[i]());
      const missingResults = await Promise.all(fetchPromises);

      // Store missing data in cache
      const cacheOperations = [];
      missingKeys.forEach((idx, i) => {
        const key = keys[idx];
        const data = missingResults[i];
        cacheOperations.push(redis.set(key, JSON.stringify(data), "EX", ttl));
        results[key] = {
          data,
          fromCache: false,
          hit: false,
        };
      });

      await Promise.all(cacheOperations);
    }

    return results;
  } catch (error) {
    logger.warn({ error: error.message }, "Redis error in batch cache-aside");
    const results = {};
    keys.forEach((key, i) => {
      results[key] = {
        fromCache: false,
        hit: false,
        redisError: true,
        data: (async () => await fetchFns[i])(),
      };
    });
    return results;
  }
};

// Invalidate specific cache key
export const invalidateCacheKey = async (key) => {
  const redis = await getRedisClient();
  await redis.del(key);
};

// Invalidate multiple cache keys
export const invalidateCacheKeys = async (keys) => {
  const redis = await getRedisClient();
  await redis.del(...keys);
};

// Invalidate pattern (keys matching glob pattern)
export const invalidateCachePattern = async (pattern) => {
  const redis = await getRedisClient();
  const keys = await redis.keys(pattern);
  if (keys.length > 0) {
    await redis.del(...keys);
  }
};

// Cache warming utility
export const warmCache = async (warmupFns) => {
  const redis = await getRedisClient();

  const promises = [];

  for (const { key, value, ttl } of warmupFns) {
    promises.push(
      redis.set(key, JSON.stringify(value), "EX", ttl).catch((err) => {
        logger.warn(
          { error: err.message },
          `Failed to warm cache key: ${key}`,
        );
      }),
    );
  }

  await Promise.all(promises);
};

// Get cache metrics
export const getCacheMetrics = () => ({ ...metrics });

// Reset cache metrics
export const resetCacheMetrics = () => {
  Object.assign(metrics, {
    hits: 0,
    misses: 0,
    errors: 0,
    stampedeEvents: 0,
  });
};

export default {
  getRedisClient,
  disconnectRedis,
  CACHE_KEYS,
  CACHE_TTL,
  CACHE_STAMPEDE,
  withCacheAside,
  withBatchCacheAside,
  invalidateCacheKey,
  invalidateCacheKeys,
  invalidateCachePattern,
  warmCache,
  getCacheMetrics,
  resetCacheMetrics,
};
