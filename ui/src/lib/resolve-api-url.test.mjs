import assert from "node:assert/strict";
import test from "node:test";

import { resolveApiUrl } from "./resolve-api-url.ts";

function withNodeEnv(nodeEnv, fn) {
  const previous = process.env.NODE_ENV;
  process.env.NODE_ENV = nodeEnv;
  try {
    fn();
  } finally {
    process.env.NODE_ENV = previous;
  }
}

test("resolveApiUrl defaults to same-origin /api", () => {
  withNodeEnv("development", () => {
    assert.equal(resolveApiUrl(""), "http://localhost:3000/api");
  });
});

test("resolveApiUrl keeps an absolute URL outside production", () => {
  withNodeEnv("development", () => {
    assert.equal(
      resolveApiUrl("", "http://localhost:2024"),
      "http://localhost:2024",
    );
  });
});

test("resolveApiUrl forces same-origin /api in production when given an absolute URL", () => {
  withNodeEnv("production", () => {
    assert.equal(
      resolveApiUrl("", "https://hike-api.example"),
      "http://localhost:3000/api",
    );
    assert.equal(
      resolveApiUrl("https://hike-api.example", undefined),
      "http://localhost:3000/api",
    );
    assert.equal(resolveApiUrl("", "/api"), "http://localhost:3000/api");
  });
});
