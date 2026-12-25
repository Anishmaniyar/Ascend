import assert from "node:assert/strict";
import {
  checkRateLimit,
  resetRateLimitMemory,
} from "../../../apps/api/src/shared/rateLimit/rateLimit.service.js";
import {
  rateLimit,
  RATE_LIMIT_POLICIES,
} from "../../../apps/api/src/middleware/rateLimit.middleware.js";

import { disconnectRedis } from "../../../apps/api/src/cache/redis.client.js";

import { describe, it, beforeEach, after } from "node:test";

describe("rate limiter", () => {
  beforeEach(() => resetRateLimitMemory());

  after(async () => {
    await disconnectRedis();
  });

  it("allows requests up to the limit and blocks after", async () => {
    const key = `test:rl:${Date.now()}`;
    const first = await checkRateLimit({ key, limit: 2, windowMs: 60_000 });
    const second = await checkRateLimit({ key, limit: 2, windowMs: 60_000 });
    const third = await checkRateLimit({ key, limit: 2, windowMs: 60_000 });

    assert.equal(first.allowed, true);
    assert.equal(first.remaining, 1);
    assert.equal(second.allowed, true);
    assert.equal(second.remaining, 0);
    assert.equal(third.allowed, false);
    assert.ok(third.retryAfterMs > 0);
  });

  it("tracks separate keys independently", async () => {
    const a = await checkRateLimit({ key: `test:rl:a:${Date.now()}`, limit: 1, windowMs: 60_000 });
    const b = await checkRateLimit({ key: `test:rl:b:${Date.now()}`, limit: 1, windowMs: 60_000 });
    assert.equal(a.allowed, true);
    assert.equal(b.allowed, true);
  });

  it("defines policies for abuse-sensitive endpoints", () => {
    for (const name of [
      "AUTH_REGISTER",
      "AUTH_LOGIN",
      "AUTH_REFRESH",
      "AUTH_LOGOUT",
      "ANSWER_SUBMIT",
      "TEST_COMPLETE",
      "CONTEST_ATTEMPT",
      "CONTEST_REGISTER",
      "DISCUSSION_CREATE",
      "COMMENT_CREATE",
    ]) {
      const p = RATE_LIMIT_POLICIES[name];
      assert.ok(p, `missing policy ${name}`);
      assert.ok(p.limit > 0);
      assert.ok(p.windowMs > 0);
      assert.ok(["ip", "user"].includes(p.scope));
    }
  });

  it("middleware returns 429 with Retry-After when limit exceeded", async () => {
    const policy = { name: `test-mw-${Date.now()}`, scope: "ip", limit: 1, windowMs: 60_000 };
    const mw = rateLimit(policy);

    const makeRes = () => {
      const headers = {};
      return {
        headers,
        statusCode: 200,
        body: null,
        setHeader(k, v) {
          headers[k] = v;
        },
        status(code) {
          this.statusCode = code;
          return this;
        },
        json(payload) {
          this.body = payload;
          return this;
        },
      };
    };

    const req = { ip: "127.0.0.1", user: null };
    const res1 = makeRes();
    let next1 = false;
    await mw(req, res1, () => {
      next1 = true;
    });
    assert.equal(next1, true);

    const res2 = makeRes();
    let next2 = false;
    await mw(req, res2, () => {
      next2 = true;
    });
    assert.equal(next2, false);
    assert.equal(res2.statusCode, 429);
    assert.equal(res2.body.success, false);
    assert.ok(Number(res2.headers["Retry-After"]) >= 1);
    assert.equal(res2.headers["X-RateLimit-Limit"], "1");
  });
});
