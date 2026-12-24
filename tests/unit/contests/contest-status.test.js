import assert from "node:assert/strict";

const { contestStatus } = await import("../../../apps/api/src/modules/contests/contest.service.js");

import { describe, it } from "node:test";

describe("contestStatus", () => {
  const base = {
    startsAt: new Date("2026-01-01T00:00:00Z"),
    endsAt: new Date("2026-01-02T00:00:00Z"),
  };

  it("upcoming before start", () => {
    assert.equal(contestStatus(base, new Date("2025-12-31T00:00:00Z")), "upcoming");
  });

  it("live within range", () => {
    assert.equal(contestStatus(base, new Date("2026-01-01T12:00:00Z")), "live");
  });

  it("ended after end", () => {
    assert.equal(contestStatus(base, new Date("2026-01-03T00:00:00Z")), "ended");
  });
});