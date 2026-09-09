import assert from "node:assert/strict";
import test from "node:test";
import type { Prisma } from "@prisma/client";

import {
  ArtifactShareIngress,
  ArtifactShareIngressError,
  normalizeArtifactLifecycleAuditInput,
  type ArtifactShareIngressInput,
} from "@/src/control-server/artifact/artifact-share-ingress.js";
import {
  validateAuditEventAppendInput,
  type AuditEventAppendInput,
  type AuditEventRecord,
} from "@/src/control-server/audit/audit-event-contract.js";
import {
  ArtifactRepositoryError,
  type ArtifactCreateCompensationInput,
  type ArtifactRecord,
  type ArtifactRepositoryPort,
} from "@/src/control-server/persistence/artifact-repository.js";
import { createProjectContext } from "@/src/control-server/persistence/project-context.js";

const projectContext = createProjectContext("project-a");
const createdAt = new Date("2026-09-06T00:00:00.000Z");
const payloadDigest = `sha256:${"a".repeat(64)}`;
const transaction = {} as Prisma.TransactionClient;

function shareInput(
  overrides: Record<string, unknown> = {},
): ArtifactShareIngressInput {
  return {
    projectContext,
    projectId: "project-a",
    previewId: "preview-a",
    artifactId: "artifact-a",
    taskId: "task-a",
    artifactKind: "CODE_SNIPPET",
    mediaType: "text/plain",
    body: new TextEncoder().encode("selected excerpt"),
    scanStatus: "PASSED",
    publicationScope: "PROJECT_READERS",
    createdByUserId: "user-a",
    restoreGeneration: 0,
    createdAt,
    confirmed: true,
    ...overrides,
  };
}

function artifactFromInput(
  input: Parameters<ArtifactRepositoryPort["create"]>[0],
): ArtifactRecord {
  const value = input as Record<string, unknown>;
  const body = new Uint8Array(value.body as Uint8Array);
  return {
    metadata: {
      projectId: projectContext.projectId,
      artifactId: value.artifactId as ArtifactRecord["metadata"]["artifactId"],
      taskId: value.taskId as ArtifactRecord["metadata"]["taskId"],
      executionId: (value.executionId as
        | ArtifactRecord["metadata"]["executionId"]
        | undefined) ?? null,
      artifactKind: value.artifactKind as ArtifactRecord["metadata"]["artifactKind"],
      contentDigest: value.contentDigest as ArtifactRecord["metadata"]["contentDigest"],
      mediaType: value.mediaType as string,
      byteSize: body.byteLength,
      scanStatus: "PASSED",
      publicationScope: value.publicationScope as ArtifactRecord["metadata"]["publicationScope"],
      bodyState: "ATTACHED",
      createdByUserId: value.createdByUserId as string,
      restoreGeneration: value.restoreGeneration as ArtifactRecord["metadata"]["restoreGeneration"],
      version: 0,
      createdAt: value.createdAt as Date,
      updatedAt: value.createdAt as Date,
      publishedAt: (value.publishedAt as Date | undefined) ?? null,
      referenceReleasedAt: null,
      deletionPlannedAt: null,
      lastAttemptAt: null,
      retryAt: null,
      deletedAt: null,
      deletionReason: null,
    },
    body,
  };
}

class RecordingRepository
  implements Pick<ArtifactRepositoryPort, "create" | "compensateCreate">
{
  readonly inputs: Parameters<ArtifactRepositoryPort["create"]>[0][] = [];
  readonly compensationInputs: ArtifactCreateCompensationInput[] = [];
  error: unknown;
  compensationError: unknown;

  async create(
    input: Parameters<ArtifactRepositoryPort["create"]>[0],
  ): Promise<ArtifactRecord> {
    this.inputs.push(input);
    if (this.error !== undefined) throw this.error;
    return artifactFromInput(input);
  }

  async compensateCreate(
    input: ArtifactCreateCompensationInput,
  ): Promise<void> {
    this.compensationInputs.push(input);
    if (this.compensationError !== undefined) throw this.compensationError;
  }
}

class RecordingAuditPort {
  readonly transactions: Prisma.TransactionClient[] = [];
  readonly inputs: AuditEventAppendInput[] = [];

  async append(
    value: Prisma.TransactionClient,
    input: AuditEventAppendInput,
  ): Promise<AuditEventRecord> {
    this.transactions.push(value);
    this.inputs.push(input);
    return Object.freeze({
      ...validateAuditEventAppendInput(input),
      sequence: BigInt(this.inputs.length - 1),
    });
  }
}

function makeIngress(
  repository: Pick<ArtifactRepositoryPort, "create" | "compensateCreate">,
  audit: RecordingAuditPort,
): ArtifactShareIngress {
  return new ArtifactShareIngress({
    auditAppendPort: audit,
    transactionRunner: async (operation) => operation(transaction),
    transactionRepositoryFactory: (boundTransaction) => {
      assert.equal(boundTransaction, transaction);
      return repository;
    },
  });
}

test("Server ingress requires confirmation, C0 create, and ARTIFACT_SHARED Audit", async () => {
  const repository = new RecordingRepository();
  const audit = new RecordingAuditPort();
  const ingress = makeIngress(repository, audit);

  await assert.rejects(
    () => ingress.share(shareInput({ confirmed: false })),
    (error: unknown) =>
      error instanceof ArtifactShareIngressError &&
      error.code === "ARTIFACT_SHARE_INGRESS_CONFIRMATION_REQUIRED",
  );
  assert.equal(repository.inputs.length, 0);
  assert.equal(audit.inputs.length, 0);

  const result = await ingress.share(shareInput());
  assert.equal(repository.inputs.length, 1);
  assert.equal(audit.inputs.length, 1);
  assert.equal(audit.transactions[0], transaction);
  assert.equal(result.artifact.metadata.projectId, "project-a");
  assert.equal(result.audit.eventKind, "ARTIFACT_SHARED");
  assert.equal(result.audit.subjectId, "artifact-a");
  assert.deepEqual(result.audit.safeMetadata, {
    source: "manual-preview-share",
    artifactKind: "CODE_SNIPPET",
    byteSize: "selected excerpt".length,
    mediaType: "text/plain",
  });
});

test("Server ingress rejects crossing, unsupported, raw, and unscanned input before C0", async () => {
  const repository = new RecordingRepository();
  const audit = new RecordingAuditPort();
  const ingress = makeIngress(repository, audit);

  const rejected: unknown[] = [
    shareInput({ projectId: "project-b" }),
    shareInput({ artifactKind: "VALIDATION" }),
    shareInput({ scanStatus: "UNSCANNED" }),
    { ...shareInput(), rawLog: "must not cross" },
  ];
  for (const value of rejected) {
    await assert.rejects(
      () => ingress.share(value),
      (error: unknown) => error instanceof ArtifactShareIngressError,
    );
  }
  assert.equal(repository.inputs.length, 0);
  assert.equal(audit.inputs.length, 0);
});

test("One-argument ingress binds repository and Audit to the same transaction", async () => {
  const repository = new RecordingRepository();
  const audit = new RecordingAuditPort();
  let factoryTransaction: Prisma.TransactionClient | undefined;
  const ingress = new ArtifactShareIngress({
    auditAppendPort: audit,
    transactionRunner: async (operation) => operation(transaction),
    transactionRepositoryFactory: (value) => {
      factoryTransaction = value;
      return repository;
    },
  });
  await ingress.share(shareInput());
  assert.equal(factoryTransaction, transaction);
  assert.equal(audit.transactions[0], transaction);
});

test("One-argument ingress compensates a created body when the transaction fails", async () => {
  const repository = new RecordingRepository();
  const audit = new RecordingAuditPort();
  const ingress = new ArtifactShareIngress({
    auditAppendPort: audit,
    transactionRunner: async (operation) => {
      await operation(transaction);
      throw new Error("transaction commit failed");
    },
    transactionRepositoryFactory: () => repository,
  });

  await assert.rejects(
    () => ingress.share(shareInput()),
    /transaction commit failed/u,
  );
  assert.equal(repository.compensationInputs.length, 1);
  assert.equal(repository.compensationInputs[0]?.artifactId, "artifact-a");
  assert.equal(repository.compensationInputs[0]?.artifactKind, "CODE_SNIPPET");
  assert.equal(repository.compensationInputs[0]?.byteSize, 16);
  assert.match(
    repository.compensationInputs[0]?.contentDigest as string,
    /^sha256:[a-f0-9]{64}$/u,
  );
  assert.equal(repository.compensationInputs[0]?.createdByUserId, "user-a");
});

test("A failed share compensation is an explicit ingress failure", async () => {
  const repository = new RecordingRepository();
  repository.compensationError = new Error("compensation failed");
  const audit = new RecordingAuditPort();
  const ingress = new ArtifactShareIngress({
    auditAppendPort: audit,
    transactionRunner: async (operation) => {
      await operation(transaction);
      throw new Error("transaction rollback");
    },
    transactionRepositoryFactory: () => repository,
  });

  await assert.rejects(
    () => ingress.share(shareInput()),
    (error: unknown) =>
      error instanceof ArtifactShareIngressError &&
      error.code === "ARTIFACT_SHARE_INGRESS_COMPENSATION_FAILED",
  );
});

test("C0 quota errors prevent a later Audit append", async () => {
  const repository = new RecordingRepository();
  repository.error = new ArtifactRepositoryError(
    "ARTIFACT_REPOSITORY_QUOTA_EXCEEDED",
  );
  const audit = new RecordingAuditPort();
  const ingress = makeIngress(repository, audit);

  await assert.rejects(
    () => ingress.share(shareInput()),
    (error: unknown) =>
      error instanceof ArtifactRepositoryError &&
      error.code === "ARTIFACT_REPOSITORY_QUOTA_EXCEEDED",
  );
  assert.equal(repository.inputs.length, 1);
  assert.equal(audit.inputs.length, 0);
  assert.equal(audit.transactions.length, 0);
});

test("Ingress rejects direct repository configuration and requires a factory", () => {
  const repository = new RecordingRepository();
  const audit = new RecordingAuditPort();

  assert.throws(
    () =>
      new ArtifactShareIngress({
        artifactRepository: repository,
        auditAppendPort: audit,
      } as unknown as never),
    (error: unknown) =>
      error instanceof ArtifactShareIngressError &&
      error.code === "ARTIFACT_SHARE_INGRESS_CONFIGURATION_INVALID",
  );
  assert.throws(
    () =>
      new ArtifactShareIngress({
        auditAppendPort: audit,
      } as unknown as never),
    (error: unknown) =>
      error instanceof ArtifactShareIngressError &&
      error.code === "ARTIFACT_SHARE_INGRESS_CONFIGURATION_INVALID",
  );
});

function lifecycleIntent(
  eventKind: string,
  bodyState: string,
  metadata: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    projectId: "project-a",
    artifactId: "artifact-a",
    eventKind,
    safeMetadata: {
      artifactId: "artifact-a",
      bodyState,
      ...metadata,
    },
  };
}

test("normalizes all five C0 lifecycle intents to the Audit append contract", () => {
  const values = [
    ["ARTIFACT_DELETION_PLANNED", "PENDING_DELETION"],
    ["ARTIFACT_DELETION_CANCELED", "ATTACHED"],
    ["ARTIFACT_DELETION_SUCCEEDED", "DELETED"],
    ["ARTIFACT_DELETION_FAILED", "DELETE_FAILED"],
    ["ARTIFACT_DELETION_RETRIED", "PENDING_DELETION"],
  ] as const;

  for (const [eventKind, bodyState] of values) {
    const metadata = eventKind === "ARTIFACT_DELETION_SUCCEEDED"
      ? {
          artifactKind: "SCREENSHOT",
          byteSize: 64,
          contentDigest: payloadDigest,
          createdByUserId: "user-a",
          createdAt: "2026-07-01T00:00:00.000Z",
          deletedAt: "2026-09-06T00:00:00.000Z",
          deletionReason: "RETENTION_EXPIRED",
        }
      : {};
    const input = normalizeArtifactLifecycleAuditInput({
      projectContext,
      actorKind: "SYSTEM",
      actorId: "retention-job",
      taskId: "task-a",
      payloadDigest,
      restoreGeneration: 0,
      createdAt,
      intent: lifecycleIntent(eventKind, bodyState, metadata),
    });
    assert.equal(input.eventKind, eventKind);
    assert.equal(input.subjectId, "artifact-a");
  }
});

test("Lifecycle normalization rejects raw metadata, foreign Projects, and bad states", () => {
  const base = {
    projectContext,
    actorKind: "SYSTEM",
    actorId: "retention-job",
    payloadDigest,
    restoreGeneration: 0,
    createdAt,
  };

  assert.throws(
    () =>
      normalizeArtifactLifecycleAuditInput({
        ...base,
        intent: lifecycleIntent("ARTIFACT_DELETION_PLANNED", "PENDING_DELETION", {
          rawLog: "must not cross",
        }),
      }),
    (error: unknown) =>
      error instanceof ArtifactShareIngressError &&
      error.code === "ARTIFACT_SHARE_INGRESS_LIFECYCLE_INVALID",
  );
  assert.throws(
    () =>
      normalizeArtifactLifecycleAuditInput({
        ...base,
        intent: {
          ...lifecycleIntent("ARTIFACT_DELETION_PLANNED", "PENDING_DELETION"),
          projectId: "project-b",
        },
      }),
    (error: unknown) =>
      error instanceof ArtifactShareIngressError &&
      error.code === "ARTIFACT_SHARE_INGRESS_PROJECT_SCOPE_DENIED",
  );
  assert.throws(
    () =>
      normalizeArtifactLifecycleAuditInput({
        ...base,
        intent: lifecycleIntent("ARTIFACT_DELETION_SUCCEEDED", "PENDING_DELETION"),
      }),
    (error: unknown) =>
      error instanceof ArtifactShareIngressError &&
      error.code === "ARTIFACT_SHARE_INGRESS_LIFECYCLE_INVALID",
  );
});
