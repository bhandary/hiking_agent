import assert from "node:assert/strict";
import test from "node:test";

import {
  isE2ETestAuthEnabled,
  isGoogleSignInAllowed,
  missingAuthEnv,
  parseAllowedEmails,
} from "./auth-config.ts";

test("parseAllowedEmails splits, trims, and lowercases", () => {
  assert.deepEqual(parseAllowedEmails(" Ada@Gmail.com, bob@example.com "), [
    "ada@gmail.com",
    "bob@example.com",
  ]);
  assert.deepEqual(parseAllowedEmails(""), []);
  assert.deepEqual(parseAllowedEmails(undefined), []);
});

test("isGoogleSignInAllowed requires a verified email", () => {
  assert.equal(
    isGoogleSignInAllowed({ email: "hiker@gmail.com", email_verified: true }),
    true,
  );
  assert.equal(
    isGoogleSignInAllowed({ email: "hiker@gmail.com", email_verified: false }),
    false,
  );
  assert.equal(isGoogleSignInAllowed({ email: "hiker@gmail.com" }), false);
  assert.equal(
    isGoogleSignInAllowed({ email_verified: true, email: "" }),
    false,
  );
  assert.equal(isGoogleSignInAllowed(undefined), false);
});

test("isGoogleSignInAllowed allows any verified account when AUTH_ALLOWED_EMAILS is unset", () => {
  assert.equal(
    isGoogleSignInAllowed(
      { email: "anyone@gmail.com", email_verified: true },
      "",
    ),
    true,
  );
  assert.equal(
    isGoogleSignInAllowed(
      { email: "anyone@gmail.com", email_verified: true },
      undefined,
    ),
    true,
  );
});

test("isGoogleSignInAllowed fails closed when AUTH_ALLOWED_EMAILS has no valid emails", () => {
  assert.equal(
    isGoogleSignInAllowed(
      { email: "anyone@gmail.com", email_verified: true },
      " , ",
    ),
    false,
  );
  assert.equal(
    isGoogleSignInAllowed(
      { email: "anyone@gmail.com", email_verified: true },
      ",",
    ),
    false,
  );
});

test("isGoogleSignInAllowed matches AUTH_ALLOWED_EMAILS case-insensitively", () => {
  const allowed = "Hiker@Gmail.com, other@example.com";
  assert.equal(
    isGoogleSignInAllowed(
      { email: "hiker@gmail.com", email_verified: true },
      allowed,
    ),
    true,
  );
  assert.equal(
    isGoogleSignInAllowed(
      { email: "stranger@gmail.com", email_verified: true },
      allowed,
    ),
    false,
  );
});

test("missingAuthEnv names unset required variables only", () => {
  assert.deepEqual(
    missingAuthEnv({
      AUTH_SECRET: "placeholder",
      AUTH_GOOGLE_ID: "",
      AUTH_GOOGLE_SECRET: "   ",
    }),
    ["AUTH_GOOGLE_ID", "AUTH_GOOGLE_SECRET"],
  );
  assert.deepEqual(
    missingAuthEnv({
      AUTH_SECRET: "placeholder",
      AUTH_GOOGLE_ID: "id",
      AUTH_GOOGLE_SECRET: "secret",
    }),
    [],
  );
});

test("isE2ETestAuthEnabled is off in production and when unset", () => {
  assert.equal(
    isE2ETestAuthEnabled({ NODE_ENV: "development", E2E_TEST_AUTH: "1" }),
    true,
  );
  assert.equal(
    isE2ETestAuthEnabled({ NODE_ENV: "production", E2E_TEST_AUTH: "1" }),
    false,
  );
  assert.equal(isE2ETestAuthEnabled({ NODE_ENV: "development" }), false);
  assert.equal(
    isE2ETestAuthEnabled({ NODE_ENV: "test", E2E_TEST_AUTH: "1" }),
    true,
  );
});
