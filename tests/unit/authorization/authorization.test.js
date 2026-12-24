import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  PERMISSIONS,
  ROLE_PERMISSIONS,
  isKnownPermission,
} from "../../../apps/api/src/modules/authorization/authorization.constants.js";

describe("authorization permission catalog", () => {
  it("exports a non-empty permission map", () => {
    assert.ok(Object.keys(PERMISSIONS).length > 0);
  });

  it("every role assignment references known permissions", () => {
    for (const names of Object.values(ROLE_PERMISSIONS)) {
      for (const name of names) {
        assert.equal(isKnownPermission(name), true, `unknown permission: ${name}`);
      }
    }
  });

  it("isKnownPermission returns false for unknown names", () => {
    assert.equal(isKnownPermission("does:not:exist"), false);
  });
});