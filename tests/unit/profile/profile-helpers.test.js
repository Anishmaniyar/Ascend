import assert from "node:assert/strict";

const {
  buildInitials,
  currentStreakFromDates,
  maxConsecutiveDayStreak,
  resolveSkillLevel,
  SKILL_MIN_SOLVED,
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

  it("resolveSkillLevel stays fundamental below minimum samples", () => {
    assert.equal(resolveSkillLevel(0, 100), "fundamental");
    assert.equal(resolveSkillLevel(SKILL_MIN_SOLVED - 1, 100), "fundamental");
  });

  it("resolveSkillLevel maps accuracy to levels at/above minimum samples", () => {
    assert.equal(resolveSkillLevel(SKILL_MIN_SOLVED, 49), "fundamental");
    assert.equal(resolveSkillLevel(SKILL_MIN_SOLVED, 50), "intermediate");
    assert.equal(resolveSkillLevel(SKILL_MIN_SOLVED, 75), "intermediate");
    assert.equal(resolveSkillLevel(SKILL_MIN_SOLVED, 76), "advanced");
  });

  it("maxConsecutiveDayStreak handles single day and consecutive/gapped days", () => {
    assert.equal(maxConsecutiveDayStreak(["2026-10-01"]), 1);
    assert.equal(
      maxConsecutiveDayStreak(["2026-10-01", "2026-10-02", "2026-10-03"]),
      3,
    );
    assert.equal(
      maxConsecutiveDayStreak(["2026-10-01", "2026-10-03", "2026-10-04"]),
      2,
    );
  });
});