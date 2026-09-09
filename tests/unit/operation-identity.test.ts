import assert from "node:assert/strict";
import test from "node:test";

import {
  OperationValidationError,
  acceptResultEvent,
  compareOperationIdentity,
  computePayloadDigest,
  createResultEventState,
  isOperationReplay,
  recordResultEventDelivery,
  validateOperationIdentity,
  validateResultEvent,
} from "@/src/awop-protocol/operation-identity";
import type { OperationValidationOptions } from "@/src/awop-protocol/operation-identity";

const PAYLOAD_DIGEST =
  "sha256:af062acbe3e64aa039672b0bc0197abeb443bf0cc9685e7d96ea67d18afdb7d7";

function envelope(overrides = {}) {
  return {
    schemaVersion: 1,
    operationId: "operation-1",
    payloadDigest: PAYLOAD_DIGEST,
    restoreGeneration: 2,
    payload: { action: "test" },
    ...overrides,
  };
}

function operationOptions(overrides = {}) {
  return {
    currentRestoreGeneration: 2,
    ...overrides,
  };
}

test("same operation, payload, and digest are identified as a replay", async () => {
  const first = envelope();
  const retry = envelope();

  assert.equal(
    await validateOperationIdentity(retry, operationOptions({ previous: first })),
    "replay",
  );
  assert.equal(isOperationReplay(retry, first), true);
  assert.equal(compareOperationIdentity(retry, first), "replay");
});

test("same operation with a different claimed digest is rejected", async () => {
  await assert.rejects(
    () =>
      validateOperationIdentity(
        envelope({ payloadDigest: `sha256:${"1".repeat(64)}` }),
        operationOptions({ previous: envelope() }),
      ),
    (error) => {
      assert.ok(error instanceof OperationValidationError);
      assert.equal(error.code, "OPERATION_PAYLOAD_MISMATCH");
      return true;
    },
  );
});

test("same operation and claimed digest with changed payload is rejected", async () => {
  await assert.rejects(
    () =>
      validateOperationIdentity(
        envelope({ payload: { action: "changed" } }),
        operationOptions({ previous: envelope() }),
      ),
    (error) => {
      assert.ok(error instanceof OperationValidationError);
      assert.equal(error.code, "OPERATION_PAYLOAD_MISMATCH");
      return true;
    },
  );
});

test("unsupported schema versions and stale or future restore generations are rejected", async () => {
  const cases: Array<readonly [unknown, OperationValidationOptions, string]> = [
    [envelope({ schemaVersion: 2 }), operationOptions(), "UNSUPPORTED_SCHEMA_VERSION"],
    [envelope({ restoreGeneration: 1 }), operationOptions(), "STALE_RESTORE_GENERATION"],
    [envelope({ restoreGeneration: 3 }), operationOptions(), "FUTURE_RESTORE_GENERATION"],
  ];

  for (const [input, options, code] of cases) {
    await assert.rejects(
      () => validateOperationIdentity(input, options),
      (error) => {
        assert.ok(error instanceof OperationValidationError);
        assert.equal(error.code, code);
        return true;
      },
    );
  }
});

test("different operation IDs are new operations even with a different digest", async () => {
  assert.equal(
    await validateOperationIdentity(
      envelope({ operationId: "operation-2" }),
      operationOptions({ previous: envelope() }),
    ),
    "new",
  );
  assert.equal(
    compareOperationIdentity(
      envelope({ operationId: "operation-2" }),
      envelope(),
    ),
    "new",
  );
});

test("payload mismatch errors do not expose payload or identity values", async () => {
  const secretLikeValue = "synthetic-secret-value";

  await assert.rejects(
    () =>
      validateOperationIdentity(
        envelope({ payload: { secret: secretLikeValue } }),
        operationOptions({ previous: envelope() }),
      ),
    (error) => {
      assert.ok(error instanceof OperationValidationError);
      assert.equal(error.code, "OPERATION_PAYLOAD_MISMATCH");
      assert.doesNotMatch(error.message, new RegExp(secretLikeValue));
      assert.doesNotMatch(error.message, /operation-1/);
      assert.doesNotMatch(error.message, /sha256:/);
      return true;
    },
  );
});

test("malformed payload digests are rejected at the operation boundary", async () => {
  const malformedDigests = [
    "sha256:payload-1",
    `sha256:${"A".repeat(64)}`,
    `sha256:${"0".repeat(63)}`,
    `sha512:${"0".repeat(64)}`,
  ];

  for (const payloadDigest of malformedDigests) {
    await assert.rejects(
      () => validateOperationIdentity(envelope({ payloadDigest }), operationOptions()),
      (error) => {
        assert.ok(error instanceof OperationValidationError);
        assert.equal(error.code, "INVALID_OPERATION_IDENTITY");
        return true;
      },
    );
  }
});

test("Result/Event duplicate, out-of-order, and expired deliveries use common error codes", () => {
  const initialState = createResultEventState("operation-1");
  const firstEvent = {
    kind: "event",
    eventId: "event-1",
    operationId: "operation-1",
    sequence: 0,
  };
  const afterFirst = recordResultEventDelivery(firstEvent, initialState, 100);

  assert.throws(
    () => validateResultEvent(firstEvent, afterFirst, 100),
    (error) => {
      assert.ok(error instanceof OperationValidationError);
      assert.equal(error.code, "RESULT_EVENT_DUPLICATE");
      return true;
    },
  );

  assert.throws(
    () =>
      acceptResultEvent(
        {
          kind: "result",
          resultId: "result-2",
          operationId: "operation-1",
          sequence: 2,
        },
        afterFirst,
        100,
      ),
    (error) => {
      assert.ok(error instanceof OperationValidationError);
      assert.equal(error.code, "RESULT_EVENT_OUT_OF_ORDER");
      return true;
    },
  );

  const expiredState = createResultEventState("operation-1", {
    expiresAt: 100,
  });
  assert.throws(
    () =>
      validateResultEvent(
        {
          kind: "event",
          id: "event-expired",
          operationId: "operation-1",
          sequence: 0,
        },
        expiredState,
        100,
      ),
    (error) => {
      assert.ok(error instanceof OperationValidationError);
      assert.equal(error.code, "RESULT_EVENT_EXPIRED");
      return true;
    },
  );
});

test("Result/Event operation mismatch and malformed state do not expose payload values", () => {
  const secretLikeValue = "synthetic-secret-value";
  const state = createResultEventState("operation-1");

  assert.throws(
    () =>
      validateResultEvent(
        {
          kind: "result",
          id: "result-1",
          operationId: "operation-2",
          sequence: 0,
          payload: secretLikeValue,
        },
        state,
        100,
      ),
    (error) => {
      assert.ok(error instanceof OperationValidationError);
      assert.equal(error.code, "RESULT_EVENT_OPERATION_MISMATCH");
      assert.doesNotMatch(error.message, new RegExp(secretLikeValue));
      return true;
    },
  );

  assert.throws(
    () => validateResultEvent({ kind: "result" }, state, 100),
    (error) => {
      assert.ok(error instanceof OperationValidationError);
      assert.equal(error.code, "INVALID_RESULT_EVENT");
      return true;
    },
  );
});

test("payload digest uses standard SHA-256 without returning payload values in errors", async () => {
  const digest = await computePayloadDigest("hello");

  assert.equal(
    digest,
    "sha256:5aa762ae383fbb727af3c7a36d4940a5b8c40a989452d2304fc958ff3f354e7a",
  );

  await assert.rejects(
    () => computePayloadDigest(1n),
    (error) => {
      assert.ok(error instanceof OperationValidationError);
      assert.equal(error.code, "INVALID_PAYLOAD");
      assert.doesNotMatch(error.message, /1n/);
      return true;
    },
  );
});
