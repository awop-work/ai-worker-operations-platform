import assert from "node:assert/strict";
import test from "node:test";

import {
  LOG_SCHEMA_VERSION,
  REDACTED_LOG_VALUE,
  StructuredLogValidationError,
  createStructuredLog,
  deserializeStructuredLog,
  redactLogAttributes,
  serializeStructuredLog,
  toSafeStructuredLogError,
  validateStructuredLog,
} from "../../src/shared/structured-logging.js";

function correlation() {
  return {
    requestId: "request-1",
    taskId: "task-1",
    executionId: "execution-1",
    operationId: "operation-1",
  };
}

test("structured Log Schema carries level, event, error code, and correlation", () => {
  const log = createStructuredLog({
    level: "info",
    event: "operation.accepted",
    correlation: correlation(),
    attributes: { attempt: 1, retryable: false },
  });

  assert.equal(log.schemaVersion, LOG_SCHEMA_VERSION);
  assert.equal(log.level, "info");
  assert.equal(log.event, "operation.accepted");
  assert.deepEqual(log.correlation, correlation());
  assert.deepEqual(log.attributes, { attempt: 1, retryable: false });
});

test("error Logs require a reason code and serialize deterministically", () => {
  const log = createStructuredLog({
    level: "error",
    event: "operation.rejected",
    errorCode: "INVALID_OPERATION",
    correlation: correlation(),
  });

  assert.throws(
    () =>
      createStructuredLog({
        level: "error",
        event: "operation.rejected",
        correlation: correlation(),
      }),
    (error) => {
      assert.ok(error instanceof StructuredLogValidationError);
      assert.equal(error.code, "MISSING_FIELD");
      assert.equal(error.field, "errorCode");
      return true;
    },
  );

  const serialized = serializeStructuredLog(log);
  assert.deepEqual(deserializeStructuredLog(serialized), log);
});

test("known secret fields are deterministically redacted", () => {
  const input = {
    apiToken: "synthetic-token-value",
    Cookie: "synthetic-cookie-value",
    credential: "synthetic-credential-value",
    normal: "safe-value",
  };

  const first = redactLogAttributes(input);
  const second = redactLogAttributes(input);

  assert.deepEqual(first, second);
  assert.equal(first.apiToken, REDACTED_LOG_VALUE);
  assert.equal(first.Cookie, REDACTED_LOG_VALUE);
  assert.equal(first.credential, REDACTED_LOG_VALUE);
  assert.equal(first.normal, "safe-value");
  assert.doesNotMatch(JSON.stringify(first), /synthetic-(?:token|cookie|credential)-value/);
});

test("local paths and oversized values are redacted without copying payloads", () => {
  const log = createStructuredLog({
    level: "warn",
    event: "artifact.scan.skipped",
    correlation: correlation(),
    attributes: {
      path: "/Users/example/private/repository",
      windowsPath: "C:\\Users\\example\\private\\file.txt",
      oversized: "x".repeat(300),
    },
  });

  assert.deepEqual(log.attributes, {
    path: REDACTED_LOG_VALUE,
    windowsPath: REDACTED_LOG_VALUE,
    oversized: REDACTED_LOG_VALUE,
  });

  assert.throws(
    () =>
      createStructuredLog({
        level: "info",
        event: "artifact.received",
        correlation: correlation(),
        attributes: {
          payload: { body: "synthetic-payload-value" },
        },
      }),
    (error) => {
      assert.ok(error instanceof StructuredLogValidationError);
      assert.equal(error.code, "UNSAFE_LOG_VALUE");
      assert.doesNotMatch(error.message, /synthetic-payload-value/);
      return true;
    },
  );
});

test("unredactable and malformed inputs produce safe errors", () => {
  const exceptionPayload = "synthetic-exception-payload";
  const failure = new Error(exceptionPayload);
  const safeError = toSafeStructuredLogError(failure);

  assert.equal(safeError.code, "REDACTION_FAILED");
  assert.doesNotMatch(safeError.message, new RegExp(exceptionPayload));

  assert.throws(
    () => redactLogAttributes({ details: { exceptionPayload } }),
    (error) => {
      assert.ok(error instanceof StructuredLogValidationError);
      assert.equal(error.code, "REDACTION_FAILED");
      assert.doesNotMatch(error.message, new RegExp(exceptionPayload));
      return true;
    },
  );

  assert.throws(
    () =>
      validateStructuredLog({
        schemaVersion: 1,
        level: "info",
        event: "operation.received",
        correlation: correlation(),
        payload: exceptionPayload,
      }),
    (error) => {
      assert.ok(error instanceof StructuredLogValidationError);
      assert.equal(error.code, "INVALID_FIELD");
      assert.doesNotMatch(error.message, new RegExp(exceptionPayload));
      return true;
    },
  );

  assert.throws(
    () =>
      createStructuredLog({
        level: "info",
        event: "artifact.received",
        correlation: correlation(),
        payload: exceptionPayload,
      }),
    (error) => {
      assert.ok(error instanceof StructuredLogValidationError);
      assert.equal(error.code, "INVALID_FIELD");
      assert.doesNotMatch(error.message, new RegExp(exceptionPayload));
      return true;
    },
  );

  assert.throws(
    () =>
      createStructuredLog({
        level: "info",
        event: "operation.received",
        correlation: null,
      }),
    (error) => {
      assert.ok(error instanceof StructuredLogValidationError);
      assert.equal(error.code, "INVALID_FIELD");
      assert.equal(error.field, "correlation");
      return true;
    },
  );
});

test("malformed correlation and schema fields fail without echoing values", () => {
  const secretLikePath = "/Users/example/secret/token.txt";

  for (const malformed of [
    { level: "verbose", event: "operation.received", correlation: correlation() },
    { level: "info", event: secretLikePath, correlation: correlation() },
    {
      level: "info",
      event: "operation.received",
      correlation: { ...correlation(), operationId: secretLikePath },
    },
  ]) {
    assert.throws(
      () => createStructuredLog(malformed),
      (error) => {
        assert.ok(error instanceof StructuredLogValidationError);
        assert.doesNotMatch(error.message, new RegExp(secretLikePath));
        return true;
      },
    );
  }

  assert.throws(
    () => deserializeStructuredLog("not-json"),
    (error) => {
      assert.ok(error instanceof StructuredLogValidationError);
      assert.equal(error.code, "SERIALIZATION_FAILED");
      return true;
    },
  );
});

test("unknown top-level fields fail without echoing field names", () => {
  const unknownFields = [
    "api-token-secret-value",
    "/Users/example/private/token.txt",
  ];

  for (const unknownField of unknownFields) {
    assert.throws(
      () =>
        validateStructuredLog({
          schemaVersion: 1,
          level: "info",
          event: "operation.received",
          correlation: correlation(),
          [unknownField]: "synthetic-secret-value",
        }),
      (error) => {
        assert.ok(error instanceof StructuredLogValidationError);
        assert.equal(error.code, "INVALID_FIELD");
        assert.equal(error.field, undefined);
        assert.equal(error.message.includes(unknownField), false);
        assert.equal(error.message.includes("synthetic-secret-value"), false);
        return true;
      },
    );
  }
});

test("structured logs consume the shared correlation validator", () => {
  const log = createStructuredLog({
    level: "info",
    event: "runner.connected",
    correlation: {
      requestId: "request-1",
      taskId: "task-1",
      executionId: "execution-1",
      operationId: "operation-1",
      sessionId: "session-1",
    },
  });

  assert.equal(log.correlation.sessionId, "session-1");

  assert.throws(
    () =>
      createStructuredLog({
        level: "info",
        event: "runner.connected",
        correlation: {
          requestId: "request-1",
          authorization: "Bearer placeholder",
        },
      }),
    (error) => {
      assert.ok(error instanceof StructuredLogValidationError);
      assert.equal(error.code, "INVALID_FIELD");
      assert.equal(error.message.includes("authorization"), false);
      assert.equal(error.message.includes("Bearer"), false);
      return true;
    },
  );
});
