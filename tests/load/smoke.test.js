import assert from "node:assert/strict";
import { describe, it } from "node:test";

describe("load test placeholder", () => {
  it("runs a basic workload", () => {
    const start = Date.now();
    let sum = 0;
    for (let i = 0; i < 100000; i++) sum += i;
    assert.equal(sum, 4999950000);
    assert.ok(Date.now() - start < 5000);
  });
});