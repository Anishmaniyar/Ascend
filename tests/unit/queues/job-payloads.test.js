import assert from "node:assert/strict";
import {
  validateBadgePayload,
  validateEmailPayload,
  validateNotificationPayload,
} from "../../../apps/api/src/modules/queues/job-payloads.js";
import {
  DEFAULT_JOB_OPTIONS,
  MAX_ATTEMPTS,
} from "../../../apps/api/src/modules/queues/queue.constants.js";

import { describe, it } from "node:test";

describe("job payloads", () => {
  it("accepts a valid badge payload", () => {
    assert.deepEqual(validateBadgePayload({ userId: "u1" }), { userId: "u1" });
  });

  it("rejects a badge payload without userId", () => {
    assert.throws(() => validateBadgePayload({}), /userId/);
    assert.throws(() => validateBadgePayload({ userId: "  " }), /userId/);
  });

  it("accepts a valid email payload", () => {
    const p = validateEmailPayload({ to: "a@b.com", subject: "Hi", template: "welcome" });
    assert.equal(p.to, "a@b.com");
    assert.deepEqual(p.context, {});
  });

  it("rejects an email payload missing fields", () => {
    assert.throws(() => validateEmailPayload({ to: "a@b.com" }), /subject/);
  });

  it("accepts a valid notification payload", () => {
    const p = validateNotificationPayload({ userId: "u1", type: "xp", data: { n: 1 } });
    assert.deepEqual(p, { userId: "u1", type: "xp", data: { n: 1 } });
  });

  it("rejects a notification payload missing type", () => {
    assert.throws(() => validateNotificationPayload({ userId: "u1" }), /type/);
  });
});

describe("job retry configuration", () => {
  it("uses bounded retries with exponential backoff and jitter", () => {
    assert.ok(MAX_ATTEMPTS > 0 && MAX_ATTEMPTS <= 5);
    assert.equal(DEFAULT_JOB_OPTIONS.attempts, MAX_ATTEMPTS);
    assert.equal(DEFAULT_JOB_OPTIONS.backoff.type, "exponential");
    assert.ok(DEFAULT_JOB_OPTIONS.backoff.jitter > 0);
  });
});
