import assert from "node:assert/strict";
import {
  OUTBOX_EVENT_TYPES,
  MAX_OUTBOX_ATTEMPTS,
  processOutboxEvent,
  applyXpAwardedProjection,
} from "../../../apps/api/src/modules/queues/outbox.service.js";
import { LEADERBOARD_KEYS } from "../../../apps/api/src/modules/leaderboard/leaderboard.keys.js";

import { describe, it } from "node:test";

describe("transactional outbox", () => {
  it("defines stable event types and retry limit", () => {
    assert.equal(OUTBOX_EVENT_TYPES.XP_AWARDED, "XP_AWARDED");
    assert.ok(MAX_OUTBOX_ATTEMPTS > 0);
  });

  it("rejects unknown event types", async () => {
    await assert.rejects(
      () => processOutboxEvent({ eventType: "UNKNOWN", payload: {} }),
      /Unknown outbox event type/,
    );
  });

  it("projection is a no-op without a userId", async () => {
    const result = await applyXpAwardedProjection({});
    assert.equal(result, undefined);
  });

  it("leaderboard keys are stable and consistent", () => {
    assert.equal(LEADERBOARD_KEYS.global(), "leaderboard:global");
    assert.match(LEADERBOARD_KEYS.weekly(), /^leaderboard:weekly:\d{4}-W\d{2}$/);
    assert.match(LEADERBOARD_KEYS.monthly(), /^leaderboard:monthly:\d{4}-\d{2}$/);
  });
});
