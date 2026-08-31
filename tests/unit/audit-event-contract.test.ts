import assert from "node:assert/strict";
import test from "node:test";

import {
  ARTIFACT_LIFECYCLE_AUDIT_EVENT_KINDS,
  AuditEventContractError,
  AUDIT_EVENT_CONTRACT_INVALID_CLASSIFICATION_CODE,
  AUDIT_EVENT_CONTRACT_INVALID_CODE,
  AUDIT_EVENT_CONTRACT_UNSAFE_METADATA_CODE,
  INVITE_AUDIT_EVENT_KINDS,
  validateAuditEventAppendInput,
  validateInviteAuditAppendInput,
} from "@/src/control-server/audit/audit-event-contract.js";
import { createProjectContext } from "@/src/control-server/persistence/project-context.js";

const projectContext = createProjectContext("project-a");
const payloadDigest = `sha256:${"a".repeat(64)}`;
const createdAt = new Date("2026-08-31T00:00:00.000Z");

function appendInput(
  overrides: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    auditEventId: "audit-a",
    projectContext,
    actorKind: "USER",
    actorId: "user-a",
    subjectKind: "PROJECT",
    subjectId: "project-a",
    eventKind: "STATE_CHANGE",
    outcome: "ACCEPTED",
    payloadDigest,
    safeMetadata: { action: "updated", attempt: 1 },
    restoreGeneration: 0,
    createdAt,
    ...overrides,
  };
}

function inviteInput(
  overrides: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    auditEventId: "invite-audit-a",
    projectContext,
    actorKind: "USER",
    actorId: "user-a",
    inviteId: "invite-a",
    eventKind: "INVITE_ISSUED",
    outcome: "ACCEPTED",
    payloadDigest,
    safeMetadata: { role: "MEMBER" },
    restoreGeneration: 0,
    createdAt,
    ...overrides,
  };
}

function expectContractError(
  action: () => unknown,
  code: string,
  field?: string,
): void {
  assert.throws(action, (error: unknown) => {
    assert.ok(error instanceof AuditEventContractError);
    assert.equal(error.code, code);
    assert.equal(error.field, field);
    return true;
  });
}

test("common append contract preserves Project Scope and the required audit fields", () => {
  const parsed = validateAuditEventAppendInput(appendInput({
    taskId: "task-a",
    executionId: "execution-a",
    operationId: "operation-a",
  }));

  assert.equal(parsed.auditEventId, "audit-a");
  assert.equal(parsed.projectId, "project-a");
  assert.equal(parsed.projectContext, projectContext);
  assert.equal(parsed.actorKind, "USER");
  assert.equal(parsed.subjectKind, "PROJECT");
  assert.equal(parsed.eventKind, "STATE_CHANGE");
  assert.equal(parsed.outcome, "ACCEPTED");
  assert.equal(parsed.payloadDigest, payloadDigest);
  assert.equal(parsed.taskId, "task-a");
  assert.equal(parsed.executionId, "execution-a");
  assert.equal(parsed.operationId, "operation-a");
  assert.deepEqual(parsed.safeMetadata, { action: "updated", attempt: 1 });
  assert.equal(parsed.createdAt.toISOString(), createdAt.toISOString());
  assert.equal(Object.isFrozen(parsed), true);
  assert.equal(Object.isFrozen(parsed.safeMetadata), true);
  assert.equal("payload" in parsed, false);
});

test("Project Scope is mandatory and a decoded project object is not accepted", () => {
  const missingScope = appendInput();
  delete missingScope.projectContext;
  expectContractError(
    () => validateAuditEventAppendInput(missingScope),
    AUDIT_EVENT_CONTRACT_INVALID_CODE,
    "projectContext",
  );

  expectContractError(
    () =>
      validateAuditEventAppendInput(
        appendInput({ projectContext: { projectId: "project-a" } }),
      ),
    AUDIT_EVENT_CONTRACT_INVALID_CODE,
    "projectContext",
  );
  expectContractError(
    () =>
      validateAuditEventAppendInput(
        appendInput({ subjectKind: "PROJECT", subjectId: "project-b" }),
      ),
    AUDIT_EVENT_CONTRACT_INVALID_CLASSIFICATION_CODE,
    "subjectId",
  );
});

test("the event boundary rejects raw payloads, nested metadata, and unknown fields", () => {
  expectContractError(
    () => validateAuditEventAppendInput(appendInput({ payload: "raw body" })),
    AUDIT_EVENT_CONTRACT_INVALID_CODE,
  );
  expectContractError(
    () =>
      validateAuditEventAppendInput(
        appendInput({ safeMetadata: { payload: "raw body" } }),
      ),
    AUDIT_EVENT_CONTRACT_UNSAFE_METADATA_CODE,
    "safeMetadata",
  );
  expectContractError(
    () =>
      validateAuditEventAppendInput(
        appendInput({ safeMetadata: { nested: { raw: "output" } } }),
      ),
    AUDIT_EVENT_CONTRACT_UNSAFE_METADATA_CODE,
    "safeMetadata",
  );
  for (const key of [
    "rawPayload",
    "rawLog",
    "artifactBody",
    "payloadDigest",
    "body",
    "bodyContent",
    "body_state",
  ]) {
    expectContractError(
      () =>
        validateAuditEventAppendInput(
          appendInput({ safeMetadata: { [key]: "raw body" } }),
        ),
      AUDIT_EVENT_CONTRACT_UNSAFE_METADATA_CODE,
      "safeMetadata",
    );
  }
  expectContractError(
    () =>
      validateAuditEventAppendInput(
        appendInput({ safeMetadata: { bodyState: "raw body" } }),
      ),
    AUDIT_EVENT_CONTRACT_UNSAFE_METADATA_CODE,
    "safeMetadata",
  );

  const redacted = validateAuditEventAppendInput(
    appendInput({ safeMetadata: { secret: "do-not-store", action: "save" } }),
  );
  assert.deepEqual(redacted.safeMetadata, {
    secret: "[REDACTED]",
    action: "save",
  });
  assert.equal(JSON.stringify(redacted).includes("do-not-store"), false);
});

test("classification and required common fields are finite", () => {
  expectContractError(
    () => validateAuditEventAppendInput(appendInput({ eventKind: "UNKNOWN" })),
    AUDIT_EVENT_CONTRACT_INVALID_CLASSIFICATION_CODE,
    "eventKind",
  );
  expectContractError(
    () => validateAuditEventAppendInput(appendInput({ outcome: "PENDING" })),
    AUDIT_EVENT_CONTRACT_INVALID_CLASSIFICATION_CODE,
    "outcome",
  );
  const missingDigest = appendInput();
  delete missingDigest.payloadDigest;
  expectContractError(
    () => validateAuditEventAppendInput(missingDigest),
    AUDIT_EVENT_CONTRACT_INVALID_CODE,
    "payloadDigest",
  );
  expectContractError(
    () =>
      validateAuditEventAppendInput(
        appendInput({ eventId: "audit-alias", auditEventId: undefined }),
      ),
    AUDIT_EVENT_CONTRACT_INVALID_CODE,
    "auditEventId",
  );
  assert.equal(
    validateAuditEventAppendInput(
      (() => {
        const input = appendInput();
        delete input.auditEventId;
        input.eventId = "audit-alias";
        return input;
      })(),
    ).auditEventId,
    "audit-alias",
  );
});

test("Invite narrow append accepts exactly the six approved events", () => {
  for (const [index, eventKind] of INVITE_AUDIT_EVENT_KINDS.entries()) {
    const parsed = validateInviteAuditAppendInput(
      inviteInput({
        auditEventId: `invite-audit-${index}`,
        eventKind,
      }),
    );
    assert.equal(parsed.subjectKind, "INVITE");
    assert.equal(parsed.subjectId, "invite-a");
    assert.equal(parsed.eventKind, eventKind);
  }

  expectContractError(
    () => validateInviteAuditAppendInput(inviteInput({ eventKind: "OTHER" })),
    AUDIT_EVENT_CONTRACT_INVALID_CLASSIFICATION_CODE,
    "eventKind",
  );
  expectContractError(
    () =>
      validateInviteAuditAppendInput(
        inviteInput({ subjectKind: "OTHER" }),
      ),
    AUDIT_EVENT_CONTRACT_INVALID_CODE,
  );
  expectContractError(
    () =>
      validateAuditEventAppendInput(
        appendInput({
          subjectKind: "INVITE",
          subjectId: "invite-a",
          eventKind: "OTHER",
        }),
      ),
    AUDIT_EVENT_CONTRACT_INVALID_CLASSIFICATION_CODE,
    "eventKind",
  );
});

test("B-04 lifecycle classifications retain post-body-delete metadata", () => {
  const artifactId = "artifact-a";
  const metadata = {
    artifactId,
    artifactKind: "SCREENSHOT",
    byteSize: 128,
    contentDigest: payloadDigest,
    createdByUserId: "user-a",
    createdAt: "2026-08-30T00:00:00.000Z",
    bodyState: "DELETED",
    deletedAt: "2026-08-31T00:00:00.000Z",
    deletionReason: "RETENTION_EXPIRED",
  };
  const parsed = validateAuditEventAppendInput(
    appendInput({
      auditEventId: "artifact-audit-a",
      subjectKind: "ARTIFACT",
      subjectId: artifactId,
      eventKind: "ARTIFACT_DELETION_SUCCEEDED",
      safeMetadata: metadata,
    }),
  );
  assert.deepEqual(parsed.safeMetadata, metadata);

  for (const [index, eventKind] of ARTIFACT_LIFECYCLE_AUDIT_EVENT_KINDS.entries()) {
    const eventMetadata =
      eventKind === "ARTIFACT_DELETION_SUCCEEDED"
        ? metadata
        : { artifactId, bodyState: "ATTACHED" };
    const lifecycle = validateAuditEventAppendInput(
      appendInput({
        auditEventId: `artifact-audit-${index}`,
        subjectKind: "ARTIFACT",
        subjectId: artifactId,
        eventKind,
        safeMetadata: eventMetadata,
      }),
    );
    assert.equal(lifecycle.subjectKind, "ARTIFACT");
    assert.equal(lifecycle.eventKind, eventKind);
  }

  expectContractError(
    () =>
      validateAuditEventAppendInput(
        appendInput({
          subjectKind: "PROJECT",
          subjectId: "project-a",
          eventKind: "ARTIFACT_DELETION_SUCCEEDED",
          safeMetadata: metadata,
        }),
      ),
    AUDIT_EVENT_CONTRACT_INVALID_CLASSIFICATION_CODE,
    "subjectKind",
  );
  expectContractError(
    () =>
      validateAuditEventAppendInput(
        appendInput({
          subjectKind: "ARTIFACT",
          subjectId: artifactId,
          eventKind: "ARTIFACT_DELETION_SUCCEEDED",
          safeMetadata: { ...metadata, bodyState: "ATTACHED" },
        }),
      ),
    AUDIT_EVENT_CONTRACT_UNSAFE_METADATA_CODE,
    "safeMetadata",
  );
});
