import assert from "node:assert/strict";

const {
  buildInitials,
  currentStreakFromDates,
  maxConsecutiveDayStreak,
  resolveSkillLevel,
} = await import("../../../apps/api/src/modules/profile/profile.service.js");

import { describe, it } from "node:test";

describe("profile helpers", () => {
  it("buildInitials uses display name", () => {
    assert.equal(buildInitials("Alice Bob", "fallback"), "AB");
  });

  it("buildInitials falls back to name", () => {
    assert.equal(buildInitials(null, "Charlie"), "C");
  });

  it("buildInitials returns ? for empty", () => {
    assert.equal(buildInitials("", ""), "?");
  });

  it("currentStreakFromDates returns 0 for empty", () => {
    assert.equal(currentStreakFromDates([]), 0);
  });

  it("maxConsecutiveDayStreak returns 0 for empty", () => {
    assert.equal(maxConsecutiveDayStreak([]), 0);
  });

  it("resolveSkillLevel fundamental when few solved", () => {
    assert.equal(resolveSkillLevel(5, 90), "fundamental");
  });

  it("resolveSkillLevel advanced when high accuracy", () => {
    assert.equal(resolveSkillLevel(15, 90), "advanced");
  });
});