import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  resolveSkillLevel,
  maxConsecutiveDayStreak,
  SKILL_MIN_SOLVED,
} from "../../apps/api/src/modules/profile/profile.service.js";

describe("resolveSkillLevel", () => {
  it("stays fundamental below minimum samples", () => {
    assert.equal(resolveSkillLevel(0, 100), "fundamental");
    assert.equal(resolveSkillLevel(SKILL_MIN_SOLVED - 1, 100), "fundamental");
  });

  it("maps accuracy to levels at/above minimum samples", () => {
    assert.equal(resolveSkillLevel(SKILL_MIN_SOLVED, 49), "fundamental");
    assert.equal(resolveSkillLevel(SKILL_MIN_SOLVED, 50), "intermediate");
    assert.equal(resolveSkillLevel(SKILL_MIN_SOLVED, 75), "intermediate");
    assert.equal(resolveSkillLevel(SKILL_MIN_SOLVED, 76), "advanced");
  });
});

describe("maxConsecutiveDayStreak", () => {
  it("handles empty and single days", () => {
    assert.equal(maxConsecutiveDayStreak([]), 0);
    assert.equal(maxConsecutiveDayStreak(["2026-10-01"]), 1);
  });

  it("handles consecutive and gapped days", () => {
    assert.equal(maxConsecutiveDayStreak(["2026-10-01", "2026-10-02", "2026-10-03"]), 3);
    assert.equal(maxConsecutiveDayStreak(["2026-10-01", "2026-10-03", "2026-10-04"]), 2);
  });
});