import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const envPath = path.resolve(__dirname, "../../../apps/api/.env");
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (!m) continue;
    let val = m[2];
    if (val.startsWith('"') && val.endsWith('"')) val = val.slice(1, -1);
    if (process.env[m[1]] === undefined) process.env[m[1]] = val;
  }
}

const {
  parseDurationToMs,
  getRefreshLifetimeMs,
  generateAccessToken,
  verifyAccessToken,
  generateRefreshToken,
  hashRefreshToken,
} = await import("../../../apps/api/src/modules/auth/token.service.js");

const jwt = await import("../../../apps/api/node_modules/jsonwebtoken/index.js");

import { describe, it } from "node:test";

describe("parseDurationToMs", () => {
  it("parses minutes, hours, days, seconds", () => {
    assert.equal(parseDurationToMs("15m", 0), 15 * 60 * 1000);
    assert.equal(parseDurationToMs("2h", 0), 2 * 3600 * 1000);
    assert.equal(parseDurationToMs("7d", 0), 7 * 24 * 3600 * 1000);
    assert.equal(parseDurationToMs("30s", 0), 30 * 1000);
  });

  it("accepts bare numbers as seconds", () => {
    assert.equal(parseDurationToMs(5, 0), 5000);
  });

  it("falls back on invalid input", () => {
    assert.equal(parseDurationToMs("abc", 123), 123);
    assert.equal(parseDurationToMs(null, 123), 123);
    assert.equal(parseDurationToMs(undefined, 123), 123);
  });
});

describe("getRefreshLifetimeMs", () => {
  it("returns a positive lifetime", () => {
    assert.ok(getRefreshLifetimeMs() > 0);
  });
});

describe("access token", () => {
  it("generates and verifies a token carrying id and email", () => {
    const user = { id: "user-1", email: "a@example.com" };
    const token = generateAccessToken(user);
    assert.equal(typeof token, "string");
    const decoded = verifyAccessToken(token);
    assert.equal(decoded.id, user.id);
    assert.equal(decoded.email, user.email);
  });

  it("rejects a tampered token with 401", () => {
    const token = generateAccessToken({ id: "u", email: "e@x.com" });
    const tampered = token.slice(0, -4) + "aaaa";
    assert.throws(() => verifyAccessToken(tampered), (err) => {
      assert.equal(err.statusCode, 401);
      return true;
    });
  });

  it("rejects a malformed token with 401", () => {
    assert.throws(() => verifyAccessToken("not.a.token"), (err) => {
      assert.equal(err.statusCode, 401);
      return true;
    });
  });

  it("rejects an empty token with 401", () => {
    assert.throws(() => verifyAccessToken(""), (err) => {
      assert.equal(err.statusCode, 401);
      return true;
    });
  });
});

describe("access token expiry", () => {
  it("rejects an expired access token with 401", async () => {
    const { env } = await import("../../../apps/api/src/config/env.js");
    const expired = jwt.default.sign(
      { id: "u", email: "e@x.com" },
      env.jwt.accessSecret,
      { expiresIn: "-1s" },
    );
    assert.throws(() => verifyAccessToken(expired), (err) => {
      assert.equal(err.statusCode, 401);
      return true;
    });
  });
});

describe("refresh token", () => {
  it("generates an opaque token and a matching hash", () => {
    const { token, tokenHash, expiresAt } = generateRefreshToken();
    assert.equal(typeof token, "string");
    assert.ok(token.length > 0);
    assert.equal(hashRefreshToken(token), tokenHash);
    assert.ok(expiresAt instanceof Date);
    assert.ok(expiresAt.getTime() > Date.now());
  });

  it("produces unique tokens", () => {
    const a = generateRefreshToken();
    const b = generateRefreshToken();
    assert.notEqual(a.token, b.token);
    assert.notEqual(a.tokenHash, b.tokenHash);
  });
});