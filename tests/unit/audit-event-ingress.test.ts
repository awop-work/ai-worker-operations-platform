import assert from "node:assert/strict";
import test from "node:test";
import type { Prisma } from "@prisma/client";

import {
  AuditEventContractError,
  AUDIT_EVENT_KINDS,
  type AuditEventAppendInput,
  type AuditEventRecord,
  validateAuditEventAppendInput,
} from "@/src/control-server/audit/audit-event-contract.js";
import {
  AuditEventIngress,
  createAuditEventIngress,
  normalizeAuditEventIngressInput,
  REQUIRED_AUDIT_EVENT_KINDS,
} from "@/src/control-server/audit/audit-event-ingress.js";
import { createProjectContext } from "@/src/control-server/persistence/project-context.js";

const projectContext = createProjectContext("project-a");
const payloadDigest = `sha256:${"a".repeat(64)}`;

function baseInput(
  overrides: Record<string, unknown> = {},
): AuditEventAppendInput {
  return {
    auditEventId: "audit-default",
    projectContext,
    actorKind: "SYSTEM",
    actorId: "control-server",
    subjectKind: "OTHER",
    subjectId: "entity-a",
    eventKind: "OTHER",
    outcome: "ACCEPTED",
    payloadDigest,
    restoreGeneration: 0,
    createdAt: new Date("2026-09-02T00:00:00.000Z"),
    ...overrides,
  };
}

function requiredEventInput(
  eventKind: (typeof REQUIRED_AUDIT_EVENT_KINDS)[number],
  index: number,
): AuditEventAppendInput {
  if (eventKind.startsWith("ARTIFACT_DELETION_")) {
    const lifecycleMetadata =
      eventKind === "ARTIFACT_DELETION_SUCCEEDED"
        ? {
            artifactId: "artifact-a",
            artifactKind: "SCREENSHOT",
            byteSize: 64,
            contentDigest: payloadDigest,
            createdByUserId: "user-a",
            createdAt: "2026-09-01T00:00:00.000Z",
            bodyState: "DELETED",
            deletedAt: "2026-09-02T00:00:00.000Z",
            deletionReason: "RETENTION_EXPIRED",
          }
        : {
            artifactId: "artifact-a",
            bodyState:
              eventKind === "ARTIFACT_DELETION_PLANNED"
                ? "PENDING_DELETION"
                : "DELETE_FAILED",
          };
    return baseInput({
      auditEventId: `audit-required-${index}`,
      subjectKind: "ARTIFACT",
      subjectId: "artifact-a",
      eventKind,
      safeMetadata: lifecycleMetadata,
    });
  }

  const subjectKind =
    eventKind === "ARTIFACT_SHARED" ? "ARTIFACT" : "OTHER";
  return baseInput({
    auditEventId: `audit-required-${index}`,
    subjectKind,
    subjectId: subjectKind === "ARTIFACT" ? "artifact-a" : `entity-${index}`,
    eventKind,
    safeMetadata: { source: "domain-fixture" },
  });
}

class FakeAppendPort {
  readonly inputs: AuditEventAppendInput[] = [];

  async append(
    _transaction: Prisma.TransactionClient,
    input: AuditEventAppendInput,
  ): Promise<AuditEventRecord> {
    this.inputs.push(input);
    return Object.freeze({
      ...validateAuditEventAppendInput(input),
      sequence: BigInt(this.inputs.length - 1),
    });
  }
}

test("C1 ingress accepts every required event kind through the C0 schema", async () => {
  assert.deepEqual(
    REQUIRED_AUDIT_EVENT_KINDS.every((eventKind) =>
      AUDIT_EVENT_KINDS.includes(eventKind),
    ),
    true,
  );

  const port = new FakeAppendPort();
  const ingress = new AuditEventIngress(port);
  const transaction = {} as Prisma.TransactionClient;

  for (const [index, eventKind] of REQUIRED_AUDIT_EVENT_KINDS.entries()) {
    const record = await ingress.ingest(
      transaction,
      requiredEventInput(eventKind, index),
    );
    assert.equal(record.eventKind, eventKind);
    assert.equal(record.projectId, "project-a");
  }

  assert.equal(port.inputs.length, REQUIRED_AUDIT_EVENT_KINDS.length);
  for (const input of port.inputs) {
    assert.equal("projectId" in input, false);
    assert.equal("payload" in input, false);
    assert.equal("rawPayload" in input, false);
    assert.equal(input.projectContext, projectContext);
  }
});

test("ingress forwards redacted safe metadata and rejects raw payload fields", async () => {
  const port = new FakeAppendPort();
  const ingress = createAuditEventIngress(port);
  const transaction = {} as Prisma.TransactionClient;

  const record = await ingress.ingest(
    transaction,
    baseInput({
      safeMetadata: {
        source: "domain-fixture",
        token: "secret-value-must-not-be-stored",
      },
    }),
  );
  assert.equal(record.safeMetadata?.token, "[REDACTED]");
  assert.equal(
    JSON.stringify(port.inputs[0]?.safeMetadata).includes(
      "secret-value-must-not-be-stored",
    ),
    false,
  );

  const rawInput = {
    ...baseInput(),
    payload: "raw-payload-must-not-be-stored",
  } as unknown as AuditEventAppendInput;
  await assert.rejects(
    () => ingress.ingest(transaction, rawInput),
    (error: unknown) => {
      assert.equal(error instanceof AuditEventContractError, true);
      assert.equal(
        error instanceof Error && "code" in error
          ? error.code
          : undefined,
        "AUDIT_EVENT_CONTRACT_INVALID",
      );
      return true;
    },
  );
  assert.equal(port.inputs.length, 1);
});

test("normalization emits the canonical auditEventId alias and requires an issued ProjectContext", () => {
  const { auditEventId: _canonicalId, ...wireInput } = baseInput();
  void _canonicalId;
  const normalized = normalizeAuditEventIngressInput(
    { ...wireInput, eventId: "wire-event-id" },
  );
  assert.equal(normalized.auditEventId, "wire-event-id");
  assert.equal("eventId" in normalized, false);

  assert.throws(
    () =>
      normalizeAuditEventIngressInput(
        baseInput({ projectContext: { projectId: "project-a" } }),
      ),
    (error: unknown) => {
      assert.equal(error instanceof AuditEventContractError, true);
      return true;
    },
  );
});
