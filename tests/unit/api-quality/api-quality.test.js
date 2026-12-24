import assert from "node:assert/strict";
import crypto from "node:crypto";
import { errorHandler } from "../../../apps/api/src/middleware/error.middleware.js";
import { contestAttemptValidation } from "../../../apps/api/src/modules/contests/contest.validator.js";
import { createCommentValidation } from "../../../apps/api/src/modules/discussions/discussion.validator.js";

import { describe, it } from "node:test";

const makeRes = () => ({
  locals: {},
  statusCode: null,
  body: null,
  status(code) {
    this.statusCode = code;
    return this;
  },
  send(payload) {
    this.body = payload;
    return this;
  },
});

describe("error handler", () => {
  it("maps malformed JSON body to 400", () => {
    const res = makeRes();
    errorHandler(
      { status: 400, type: "entity.parse.failed", message: "Unexpected token" },
      { method: "POST", originalUrl: "/api/v1/discussions", headers: {} },
      res,
      () => {},
    );
    assert.equal(res.statusCode, 400);
    assert.equal(res.body.success, false);
    assert.equal(res.body.message, "Malformed JSON request body");
  });

  it("maps Prisma P2002 to 409", () => {
    const res = makeRes();
    errorHandler(
      { name: "PrismaClientKnownRequestError", code: "P2002" },
      { method: "POST", originalUrl: "/api/v1/x", headers: {} },
      res,
      () => {},
    );
    assert.equal(res.statusCode, 409);
    assert.equal(res.body.message, "Resource already exists");
  });

  it("masks internal error messages on 500", () => {
    const res = makeRes();
    errorHandler(
      { statusCode: 500, message: "secret database detail" },
      { method: "GET", originalUrl: "/api/v1/x", headers: {} },
      res,
      () => {},
    );
    assert.equal(res.statusCode, 500);
    assert.equal(res.body.message, "Internal Server Error");
  });
});

describe("write endpoint validation", () => {
  it("accepts a valid contest attempt body", () => {
    const id = crypto.randomUUID();
    const parsed = contestAttemptValidation.parse({
      params: { id },
      body: { questionId: crypto.randomUUID(), selectedOptionId: crypto.randomUUID() },
    });
    assert.equal(parsed.params.id, id);
  });

  it("rejects a contest attempt with invalid ids", () => {
    assert.throws(() =>
      contestAttemptValidation.parse({
        params: { id: crypto.randomUUID() },
        body: { questionId: "not-a-uuid", selectedOptionId: "nope" },
      }),
    );
  });

  it("rejects an empty comment", () => {
    assert.throws(() => createCommentValidation.parse({ body: { content: "   " } }));
  });

  it("accepts a valid comment", () => {
    const parsed = createCommentValidation.parse({ body: { content: "Hello" } });
    assert.equal(parsed.body.content, "Hello");
  });
});
