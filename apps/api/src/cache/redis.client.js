import { createClient as createRedis } from "redis";

let client = null;
let metrics = {
  hits: 0,
  misses: 0,
  errors: 0,
  stampedeEvents: 0,
};

// Decorator-style cache-aside wrapper for async functions
export const withCacheAside = async (
  cacheKey,
  fetchFn,
  ttl = CACHE_TTL.USER_PROFILE,
  stampedeProtection = true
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
      const acquired = await redis.set(lockKey, lockId, "PX", CACHE_STAMPEDE.LOCK_TTL, "NX");

      if (!acquired) {
        // Another request is fetching; wait briefly and return stale "miss"
        // so the original request can proceed after it releases the lock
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

        // Release lock
        const currentLock = await redis.get(lockKey);
        if (currentLock === lockId) {
          await redis.del(lockKey);
        }

        return { data, fromCache: false, hit: false };
      } finally {
        // Always try to release lock even if fetch failed
        try {
          const currentLock = await redis.get(lockKey);
          if (currentLock === lockId) {
            await redis.del(lockKey);
          }
        } catch (e) {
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
    logger.warn({ error: error.message, cacheKey }, "Redis error, falling back to DB");
    const data = await fetchFn();
    return { data, fromCache: false, hit: false, redisError: true };
  }
};

// Batch cache-aside for multiple keys
export const withBatchCacheAside = async (
  keys,
  fetchFns,
  ttl = CACHE_TTL.USER_PROFILE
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
        data: (async () => await fetchFns[i]())(),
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
        logger.warn({ error: err.message }, `Failed to warm cache key: ${key}`);
      })
    );
  }

  await Promise.all(promises);
};

// Get cache metrics
export const getCacheMetrics = () => ({ ...metrics });

// Reset cache metrics
export const resetCacheMetrics = () => {
  Object.assign(metrics, { hits: 0, misses: 0, errors: 0, stampedeEvents: 0 });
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