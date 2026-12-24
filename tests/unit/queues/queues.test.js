import assert from "node:assert/strict";
import {
  getRedisConnection,
  isQueuesEnabled,
  QueueDisabledError,
} from "../../../apps/api/src/modules/queues/connection.js";
import { enqueueBadgeEvaluation } from "../../../apps/api/src/modules/queues/jobs.js";
import { JOB_TYPES, QUEUE_NAMES } from "../../../apps/api/src/modules/queues/queue.constants.js";

import { describe, it, beforeEach, afterEach } from "node:test";

describe("background queues configuration", () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    delete process.env.REDIS_URL;
    delete process.env.REDIS_HOST;
    delete process.env.REDIS_PORT;
    delete process.env.QUEUES_ENABLED;
  });

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it("parses REDIS_URL with password and db", () => {
    process.env.REDIS_URL = "redis://:secret@redis.example.com:6380/2";
    const conn = getRedisConnection();
    assert.equal(conn.host, "redis.example.com");
    assert.equal(conn.port, 6380);
    assert.equal(conn.password, "secret");
    assert.equal(conn.db, 2);
  });

  it("defaults to localhost:6379", () => {
    const conn = getRedisConnection();
    assert.equal(conn.host, "localhost");
    assert.equal(conn.port, 6379);
  });

  it("uses REDIS_HOST and REDIS_PORT", () => {
    process.env.REDIS_HOST = "cache.internal";
    process.env.REDIS_PORT = "7000";
    const conn = getRedisConnection();
    assert.equal(conn.host, "cache.internal");
    assert.equal(conn.port, 7000);
  });

  it("queues are disabled unless QUEUES_ENABLED is true", () => {
    assert.equal(isQueuesEnabled(), false);
    process.env.QUEUES_ENABLED = "TRUE";
    assert.equal(isQueuesEnabled(), true);
  });

  it("enqueue fails fast with QueueDisabledError when disabled", async () => {
    await assert.rejects(
      () => enqueueBadgeEvaluation("user-1"),
      (err) => err instanceof QueueDisabledError && err.statusCode === 503,
    );
  });

  it("exports stable job and queue names", () => {
    assert.equal(JOB_TYPES.EVALUATE_BADGE, "evaluate-badge");
    assert.equal(QUEUE_NAMES.BADGE, "badge-evaluation");
    assert.equal(QUEUE_NAMES.EMAIL, "email-processing");
    assert.equal(QUEUE_NAMES.NOTIFICATION, "notification-processing");
  });
});
