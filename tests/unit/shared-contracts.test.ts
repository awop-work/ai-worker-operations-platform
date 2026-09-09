import assert from "node:assert/strict";
import test from "node:test";

import {
  SharedContractValidationError,
  createArtifactId,
  createCommandId,
  createEnvelope,
  createEventId,
  createExecutionId,
  createProjectId,
  createResultId,
  createRestoreGeneration,
  createRunnerId,
  createTaskId,
  deserializeEnvelope,
  parseEnvelope,
  serializeEnvelope,
  validateEnvelope,
} from "@/src/awop-protocol/contracts";

function buildEnvelope() {
  return createEnvelope({
    projectId: createProjectId("project-1"),
    taskId: createTaskId("task-1"),
    executionId: createExecutionId("execution-1"),
    runnerId: createRunnerId("runner-1"),
    commandId: createCommandId("command-1"),
    resultId: createResultId("result-1"),
    eventId: createEventId("event-1"),
    artifactId: createArtifactId("artifact-1"),
    operationId: "operation-1",
    payloadDigest:
      "sha256:0000000000000000000000000000000000000000000000000000000000000000",
    restoreGeneration: createRestoreGeneration(1),
    payload: { kind: "heartbeat", accepted: true },
  });
}

test("shared entity IDs are opaque strings and envelope fields are shared", () => {
  const envelope = buildEnvelope();

  assert.equal(envelope.schemaVersion, 1);
  assert.equal(envelope.operationId, "operation-1");
  assert.equal(envelope.projectId, "project-1");
  assert.equal(envelope.executionId, "execution-1");
  assert.equal(envelope.restoreGeneration, 1);
});

test("envelope serialization is compatible across all execution boundaries", () => {
  const envelope = buildEnvelope();
  const serialized = serializeEnvelope(envelope);

  const browserEnvelope = parseEnvelope(serialized);
  const controlServerEnvelope = deserializeEnvelope(serialized);
  const localRunnerEnvelope = validateEnvelope(JSON.parse(serialized));

  assert.deepEqual(browserEnvelope, envelope);
  assert.deepEqual(controlServerEnvelope, envelope);
  assert.deepEqual(localRunnerEnvelope, envelope);
});

test("missing required envelope fields are rejected without echoing values", () => {
  const requiredFields = [
    "schemaVersion",
    "operationId",
    "payloadDigest",
    "restoreGeneration",
    "payload",
  ];

  for (const field of requiredFields) {
    const missingField: Record<string, unknown> = { ...buildEnvelope() };
    delete missingField[field];

    assert.throws(
      () => validateEnvelope(missingField),
      (error) => {
        assert.ok(error instanceof SharedContractValidationError);
        assert.equal(error.code, "MISSING_FIELD");
        assert.equal(error.field, field);
        assert.equal(error.message, `Missing envelope field: ${field}`);
        return true;
      },
    );
  }
});

test("type-inconsistent envelope fields are rejected", () => {
  const malformedValues: Array<readonly [string, unknown]> = [
    ["schemaVersion", "1"],
    ["operationId", 42],
    ["payloadDigest", null],
    ["restoreGeneration", 1.5],
    ["payload", undefined],
  ];

  for (const [field, value] of malformedValues) {
    const malformed = { ...buildEnvelope(), [field]: value };

    assert.throws(
      () => validateEnvelope(malformed),
      (error) => {
        assert.ok(error instanceof SharedContractValidationError);
        assert.equal(error.code, "INVALID_FIELD");
        assert.equal(error.field, field);
        return true;
      },
    );
  }
});

test("payload digests require a lowercase SHA-256 hexadecimal value", () => {
  for (const payloadDigest of [
    "sha256:payload-1",
    "sha256:ABCDEF0123456789ABCDEF0123456789ABCDEF0123456789ABCDEF0123456789",
    "sha256:000000000000000000000000000000000000000000000000000000000000000",
    "sha512:0000000000000000000000000000000000000000000000000000000000000000",
  ]) {
    assert.throws(
      () => validateEnvelope({ ...buildEnvelope(), payloadDigest }),
      (error) => {
        assert.ok(error instanceof SharedContractValidationError);
        assert.equal(error.code, "INVALID_FIELD");
        assert.equal(error.field, "payloadDigest");
        return true;
      },
    );
  }
});

test("malformed serialized envelopes are rejected without exposing payload values", () => {
  const secretLikeValue = "synthetic-secret-value";

  assert.throws(
    () => deserializeEnvelope(JSON.stringify({ payload: secretLikeValue })),
    (error) => {
      assert.ok(error instanceof SharedContractValidationError);
      assert.equal(error.code, "MISSING_FIELD");
      assert.doesNotMatch(error.message, new RegExp(secretLikeValue));
      return true;
    },
  );

  assert.throws(
    () => deserializeEnvelope("not-json"),
    (error) => {
      assert.ok(error instanceof SharedContractValidationError);
      assert.equal(error.code, "INVALID_SERIALIZATION");
      return true;
    },
  );
});
