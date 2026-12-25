import assert from "node:assert/strict";
import {
  withCacheAside,
  invalidateCacheKey,
  getCacheMetrics,
  resetCacheMetrics,
  CACHE_VERSION,
  CACHE_KEYS,
  disconnectRedis,
} from "../../../apps/api/src/cache/redis.client.js";

import { describe, it, before, after } from "node:test";

describe("redis cache-aside", () => {
  before(() => resetCacheMetrics());

  it("cache miss fetches and caches; second call is a hit", async () => {
    const key = `test:v${CACHE_VERSION}:miss-hit:${Date.now()}`;
    let calls = 0;
    const fetchFn = async () => {
      calls++;
      return { value: 42 };
    };

    const first = await withCacheAside(key, fetchFn, 30, false);
    assert.equal(first.hit, false);
    assert.deepEqual(first.data, { value: 42 });
    assert.equal(calls, 1);

    const second = await withCacheAside(key, fetchFn, 30, false);
    assert.equal(second.hit, true);
    assert.equal(second.fromCache, true);
    assert.deepEqual(second.data, { value: 42 });
    assert.equal(calls, 1);
  });

  it("invalidation forces a refetch", async () => {
    const key = `test:v${CACHE_VERSION}:invalidate:${Date.now()}`;
    let calls = 0;
    const fetchFn = async () => ({ n: ++calls });

    await withCacheAside(key, fetchFn, 30, false);
    await invalidateCacheKey(key);
    const after = await withCacheAside(key, fetchFn, 30, false);

    assert.equal(after.hit, false);
    assert.equal(calls, 2);
  });

  it("propagates fetch errors without retrying", async () => {
    const key = `test:v${CACHE_VERSION}:error:${Date.now()}`;
    let calls = 0;
    const fetchFn = async () => {
      calls++;
      throw new Error("db failure");
    };

    await assert.rejects(() => withCacheAside(key, fetchFn, 30, false), /db failure/);
    assert.equal(calls, 1);
  });

  it("tracks hit and miss metrics", async () => {
    resetCacheMetrics();
    const key = `test:v${CACHE_VERSION}:metrics:${Date.now()}`;
    const fetchFn = async () => ({ ok: true });

    await withCacheAside(key, fetchFn, 30, false);
    await withCacheAside(key, fetchFn, 30, false);

    const metrics = getCacheMetrics();
    assert.equal(metrics.misses, 1);
    assert.equal(metrics.hits, 1);
  });

  it("cache keys are versioned", () => {
    const key = CACHE_KEYS.QUESTION_DETAIL("abc");
    assert.ok(key.includes(CACHE_VERSION));
  });

  after(async () => {
    await disconnectRedis();
  });
});
