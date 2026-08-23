import assert from "node:assert/strict";
import test from "node:test";

import {
  CorrelationContextValidationError,
  parseCorrelationContext,
  validateCorrelationContext,
  type CorrelationContextField,
} from "../../src/shared/correlation-context.js";

function validContext(): Record<string, string> {
  return {
    requestId: "request-1",
    taskId: "task-1",
    executionId: "execution-1",
    operationId: "operation-1",
    sessionId: "session-1",
  };
}

function assertInvalidContext(input: unknown): void {
  assert.throws(
    () => validateCorrelationContext(input),
    (error: unknown) => {
      assert.ok(error instanceof CorrelationContextValidationError);
      assert.equal(error.name, "CorrelationContextValidationError");
      assert.equal(error.message.includes("placeholder"), false);
      return true;
    },
  );
}

test("validates each correlation identifier and returns an immutable context", () => {
  const context = validateCorrelationContext(validContext());

  assert.deepEqual(context, validContext());
  assert.equal(Object.isFrozen(context), true);
  assert.equal(parseCorrelationContext(validContext()).operationId, "operation-1");
});

test("allows an empty context while message-specific required fields remain undecided", () => {
  const context = validateCorrelationContext({});

  assert.deepEqual(context, {});
  assert.equal(Object.isFrozen(context), true);
});

test("rejects unknown fields without echoing an untrusted field or value", () => {
  const input: Record<string, unknown> = {
    ...validContext(),
    authorization: "Bearer placeholder",
  };

  assert.throws(
    () => validateCorrelationContext(input),
    (error: unknown) => {
      assert.ok(error instanceof CorrelationContextValidationError);
      assert.equal(error.code, "INVALID_FIELD");
      assert.equal(error.field, undefined);
      assert.equal(error.message.includes("authorization"), false);
      assert.equal(error.message.includes("Bearer"), false);
      return true;
    },
  );
});

test("rejects empty, control-character, path-like, and credential-like values", () => {
  const fields: readonly CorrelationContextField[] = [
    "requestId",
    "taskId",
    "executionId",
    "operationId",
    "sessionId",
  ];
  const invalidValues: readonly unknown[] = [
    "",
    " ",
    "request\u0000id",
    "/Users/private/repository",
    "~/private/repository",
    "C:\\Users\\private\\repository",
    "Bearer placeholder",
    "secret-token",
    undefined,
    null,
    { value: "nested" },
  ];

  for (const field of fields) {
    for (const invalidValue of invalidValues) {
      const input: Record<string, unknown> = {
        ...validContext(),
        [field]: invalidValue,
      };
      assertInvalidContext(input);
    }
  }
});

test("reuses the shared ID parser boundary for entity identifiers", () => {
  for (const field of ["taskId", "executionId", "operationId"] as const) {
    const input: Record<string, unknown> = {
      [field]: "",
    };
    assertInvalidContext(input);
  }

  const context = validateCorrelationContext({
    taskId: "task-1",
    executionId: "execution-1",
    operationId: "operation-1",
  });

  assert.equal(context.taskId, "task-1");
  assert.equal(context.executionId, "execution-1");
  assert.equal(context.operationId, "operation-1");
});

test("normalizes hostile inspection failures to a stable safe error", () => {
  const throwingInput = new Proxy(
    {},
    {
      ownKeys() {
        throw new Error("placeholder");
      },
    },
  );

  assertInvalidContext(throwingInput);
});
