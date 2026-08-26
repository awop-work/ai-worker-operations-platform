import assert from "node:assert/strict";
import test from "node:test";

import {
  AuditContextValidationError,
  createAuditEventContext,
  createAuditRecordContext,
  validateAuditContext,
  type AuditContextValidationCode,
} from "../../src/control-server/persistence/audit-context.js";
import { createProjectContext } from "../../src/control-server/persistence/project-context.js";

const projectContext = createProjectContext("project-a");
const payloadDigest = `sha256:${"a".repeat(64)}`;

function eventInput(): Record<string, unknown> {
  return {
    actorKind: "RUNNER",
    actorId: "runner-1",
    projectContext,
    restoreGeneration: 3,
    payloadDigest,
    safeMetadata: {
      operation: "checkpoint",
      attempt: 2,
      dryRun: false,
    },
    createdAt: new Date("2026-08-24T00:00:01.000Z"),
  };
}

function recordInput(): Record<string, unknown> {
  return {
    actorKind: "SYSTEM",
    actorId: "control-server",
    projectContext,
    restoreGeneration: 3,
    payloadDigest,
    createdAt: new Date("2026-08-24T00:00:00.000Z"),
    updatedAt: new Date("2026-08-24T00:00:01.000Z"),
  };
}

function expectAuditError(
  action: () => unknown,
  code: AuditContextValidationCode,
  field?: string,
): void {
  assert.throws(action, (error: unknown) => {
    assert.ok(error instanceof AuditContextValidationError);
    assert.equal(error.code, code);
    assert.equal(error.field, field);
    return true;
  });
}

test("an immutable event accepts the trusted project and safe scalar metadata", () => {
  const context = createAuditEventContext(eventInput());

  assert.equal(context.kind, "event");
  assert.equal(context.actorKind, "RUNNER");
  assert.equal(context.actorId, "runner-1");
  assert.equal(context.projectContext, projectContext);
  assert.equal(context.restoreGeneration, 3);
  assert.equal(context.payloadDigest, payloadDigest);
  assert.deepEqual(context.safeMetadata, {
    operation: "checkpoint",
    attempt: 2,
    dryRun: false,
  });
  assert.equal(context.createdAt.toISOString(), "2026-08-24T00:00:01.000Z");
  assert.equal("payload" in context, false);
});

test("a mutable record requires createdAt and a non-older updatedAt", () => {
  const context = createAuditRecordContext(recordInput());

  assert.equal(context.kind, "record");
  assert.equal(context.actorKind, "SYSTEM");
  assert.equal(context.createdAt.toISOString(), "2026-08-24T00:00:00.000Z");
  assert.equal(context.updatedAt.toISOString(), "2026-08-24T00:00:01.000Z");

  const sameTime = recordInput();
  sameTime.updatedAt = sameTime.createdAt;
  assert.doesNotThrow(() => createAuditRecordContext(sameTime));
});

test("missing actor, project, generation, and time fields fail closed", () => {
  const requiredFields = [
    "actorKind",
    "actorId",
    "projectContext",
    "restoreGeneration",
    "createdAt",
  ] as const;

  for (const field of requiredFields) {
    const input = eventInput();
    delete input[field];
    expectAuditError(
      () => createAuditEventContext(input),
      "MISSING_FIELD",
      field,
    );
  }

  const record = recordInput();
  delete record.updatedAt;
  expectAuditError(
    () => createAuditRecordContext(record),
    "MISSING_FIELD",
    "updatedAt",
  );
});

test("payload digest and safe metadata are optional and validated when present", () => {
  const input = eventInput();
  delete input.payloadDigest;
  delete input.safeMetadata;

  const context = createAuditEventContext(input);
  assert.equal(context.payloadDigest, undefined);
  assert.equal(context.safeMetadata, undefined);

  const actorIdContext = createAuditEventContext({
    ...eventInput(),
    actorId: "runner-token-id",
  });
  assert.equal(actorIdContext.actorId, "runner-token-id");
});

test("type mismatches and unissued project objects are rejected", () => {
  const invalidInputs: Array<[Record<string, unknown>, string]> = [
    [{ ...eventInput(), actorKind: "runner" }, "actorKind"],
    [{ ...eventInput(), actorId: 42 }, "actorId"],
    [
      { ...eventInput(), projectContext: { projectId: "project-a" } },
      "projectContext",
    ],
    [{ ...eventInput(), restoreGeneration: "3" }, "restoreGeneration"],
    [{ ...eventInput(), payloadDigest: "body" }, "payloadDigest"],
    [{ ...eventInput(), createdAt: "2026-08-24" }, "createdAt"],
    [{ ...eventInput(), createdAt: Number.NaN }, "createdAt"],
  ];

  for (const [input, field] of invalidInputs) {
    expectAuditError(
      () => createAuditEventContext(input),
      "INVALID_FIELD",
      field,
    );
  }
});

test("event and record time boundaries are not interchangeable", () => {
  const eventWithUpdate = { ...eventInput(), updatedAt: new Date() };
  expectAuditError(
    () => createAuditEventContext(eventWithUpdate),
    "INVALID_FIELD",
  );

  const recordWithOccurred = {
    ...recordInput(),
    occurredAt: new Date("2026-08-24T00:00:00.000Z"),
  };
  expectAuditError(
    () => createAuditRecordContext(recordWithOccurred),
    "INVALID_FIELD",
  );

  const olderUpdate = {
    ...recordInput(),
    updatedAt: new Date("2026-08-23T23:59:59.999Z"),
  };
  expectAuditError(
    () => createAuditRecordContext(olderUpdate),
    "INVALID_FIELD",
    "updatedAt",
  );
});

test("payload and raw log metadata never enter context", () => {
  const unsafeMetadata: Array<Record<string, unknown>> = [
    { payload: "raw body" },
    { raw: "stdout: raw output" },
    { nested: { body: "raw body" } },
  ];

  for (const metadata of unsafeMetadata) {
    const input = { ...eventInput(), safeMetadata: metadata };
    expectAuditError(
      () => createAuditEventContext(input),
      "UNSAFE_CONTEXT_VALUE",
      "safeMetadata",
    );
  }
});

test("known sensitive keys and local paths use the existing redaction helper", () => {
  const context = createAuditEventContext({
    ...eventInput(),
    safeMetadata: {
      secret: "do-not-store",
      detail: "/Users/example/private/file.txt",
    },
  });

  assert.deepEqual(context.safeMetadata, {
    secret: "[REDACTED]",
    detail: "[REDACTED]",
  });
  assert.equal(JSON.stringify(context).includes("do-not-store"), false);
  assert.equal(
    JSON.stringify(context).includes("/Users/example/private/file.txt"),
    false,
  );
});

test("validation errors do not disclose untrusted names or values", () => {
  const secret = "token=super-secret-value";
  const localPath = "/Users/example/private/credential.txt";
  const input = {
    ...eventInput(),
    [secret]: localPath,
  };

  assert.throws(() => createAuditEventContext(input), (error: unknown) => {
    assert.ok(error instanceof AuditContextValidationError);
    assert.equal(error.message.includes(secret), false);
    assert.equal(error.message.includes(localPath), false);
    assert.equal(JSON.stringify(error).includes(secret), false);
    assert.equal(JSON.stringify(error).includes(localPath), false);
    return true;
  });
});

test("generic validation uses the explicit immutable or mutable discriminator", () => {
  const event = validateAuditContext({ ...eventInput(), kind: "event" });
  const record = validateAuditContext({ ...recordInput(), kind: "record" });

  assert.equal(event.kind, "event");
  assert.equal(record.kind, "record");
  expectAuditError(
    () => validateAuditContext({ ...eventInput(), kind: "record" }, "event"),
    "INVALID_FIELD",
    "kind",
  );
  expectAuditError(() => validateAuditContext(eventInput()), "MISSING_FIELD", "kind");
});
