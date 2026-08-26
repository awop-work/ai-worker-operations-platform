import assert from "node:assert/strict";
import test from "node:test";

import {
  ApplicationSessionConfigurationError,
  assertEnvironment,
  assertIdentifier,
  assertTimestamp,
  parseMaterial,
} from "../../src/auth/auth-input-validation.js";

function assertConfigurationError(action: () => unknown): void {
  assert.throws(action, (error: unknown) => {
    assert.ok(error instanceof ApplicationSessionConfigurationError);
    assert.equal(error.code, "AUTH_SESSION_CONFIGURATION_INVALID");
    assert.equal(error.name, "ApplicationSessionConfigurationError");
    return true;
  });
}

test("shared identifier and environment validation preserve the existing boundary", () => {
  assert.equal(assertIdentifier("identifier"), "identifier");
  assert.equal(assertEnvironment("production"), "production");

  for (const value of [
    undefined,
    null,
    "",
    " identifier",
    "identifier ",
    "identifier\u0000",
    "x".repeat(513),
  ]) {
    assertConfigurationError(() => assertIdentifier(value));
  }

  assertConfigurationError(() => assertEnvironment("test environment"));
});

test("shared timestamp validation returns a defensive copy and stable errors", () => {
  const input = new Date("2026-08-25T00:00:00.000Z");
  const validated = assertTimestamp(input);

  assert.notStrictEqual(validated, input);
  assert.equal(validated.getTime(), input.getTime());

  for (const value of [new Date(Number.NaN), null, "2026-08-25T00:00:00.000Z"]) {
    assertConfigurationError(() => assertTimestamp(value));
  }
});

test("shared opaque material parsing preserves null handling and exact string bounds", () => {
  assert.equal(parseMaterial("opaque-material"), "opaque-material");

  for (const value of [
    undefined,
    null,
    "",
    " opaque-material",
    "opaque-material ",
    "opaque\u0000material",
    "x".repeat(513),
  ]) {
    assert.equal(parseMaterial(value), null);
  }
});
