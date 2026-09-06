import assert from "node:assert/strict";
import test from "node:test";
import type { Prisma } from "@prisma/client";

import {
  ArtifactShareIngress,
  ArtifactShareIngressError,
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
import {
  ArtifactPreviewShareBoundary,
  ArtifactPreviewShareError,
  type ArtifactPreviewShareScanInput,
  type ArtifactPreviewSelectionInput,
  type ArtifactPreviewShareTransportInput,
} from "@/src/local-runner/artifact-preview-share.js";

const projectContext = createProjectContext("project-a");
const createdAt = new Date("2026-09-06T00:00:00.000Z");
const transaction = {} as Prisma.TransactionClient;

function localSelection(
  overrides: Record<string, unknown> = {},
): ArtifactPreviewSelectionInput {
  return {
    projectId: "project-a",
    artifactId: "artifact-e2e",
    taskId: "task-a",
    artifactKind: "DIFF_EXCERPT",
    mediaType: "text/plain",
    content: "only the selected diff hunk",
    createdByUserId: "user-a",
    restoreGeneration: 0,
    createdAt,
    publicationScope: "PROJECT_READERS",
    ...overrides,
  } as ArtifactPreviewSelectionInput;
}

function serverInput(
  overrides: Record<string, unknown> = {},
): ArtifactShareIngressInput {
  return {
    projectContext,
    projectId: "project-a",
    previewId: "preview-e2e",
    artifactId: "artifact-e2e",
    taskId: "task-a",
    artifactKind: "DIFF_EXCERPT",
    mediaType: "text/plain",
    body: new TextEncoder().encode("only the selected diff hunk"),
    scanStatus: "PASSED",
    publicationScope: "PROJECT_READERS",
    createdByUserId: "user-a",
    restoreGeneration: 0,
    createdAt,
    confirmed: true,
    ...overrides,
  } as ArtifactShareIngressInput;
}

class FakeArtifactRepository
  implements Pick<ArtifactRepositoryPort, "create" | "compensateCreate">
{
  readonly inputs: Parameters<ArtifactRepositoryPort["create"]>[0][] = [];
  readonly compensationInputs: ArtifactCreateCompensationInput[] = [];
  error: unknown;

  async create(
    input: Parameters<ArtifactRepositoryPort["create"]>[0],
  ): Promise<ArtifactRecord> {
    this.inputs.push(input);
    if (this.error !== undefined) throw this.error;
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

  async compensateCreate(
    input: ArtifactCreateCompensationInput,
  ): Promise<void> {
    this.compensationInputs.push(input);
  }
}

class FakeAuditPort {
  readonly transactions: Prisma.TransactionClient[] = [];
  readonly inputs: AuditEventAppendInput[] = [];
  fail = false;

  async append(
    value: Prisma.TransactionClient,
    input: AuditEventAppendInput,
  ): Promise<AuditEventRecord> {
    if (this.fail) throw new Error("audit fixture failure");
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
  audit: FakeAuditPort,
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

class AcceptingScanner {
  async scan(input: ArtifactPreviewShareScanInput): Promise<unknown> {
    return {
      status: "PASSED",
      contentDigest: input.contentDigest,
      metadataDigest: input.metadataDigest,
    };
  }
}

function makeE2e(
  repository: FakeArtifactRepository,
  audit: FakeAuditPort,
): {
  local: ArtifactPreviewShareBoundary;
  transport: { readonly requests: ArtifactPreviewShareTransportInput[] };
} {
  const ingress = new ArtifactShareIngress({
    auditAppendPort: audit,
    transactionRunner: async (operation) => operation(transaction),
    transactionRepositoryFactory: (boundTransaction) => {
      assert.equal(boundTransaction, transaction);
      return repository;
    },
  });
  const requests: ArtifactPreviewShareTransportInput[] = [];
  const transport = {
    requests,
    send: async (input: ArtifactPreviewShareTransportInput): Promise<unknown> => {
      requests.push(input);
      return ingress.share({ ...input, projectContext });
    },
  };
  return {
    local: new ArtifactPreviewShareBoundary({
      transport,
      scanner: new AcceptingScanner(),
    }),
    transport,
  };
}

test("Preview-to-ingress stores only after confirmation and audits one transaction", async () => {
  const repository = new FakeArtifactRepository();
  const audit = new FakeAuditPort();
  const { local, transport } = makeE2e(repository, audit);
  const preview = local.preview(localSelection());

  assert.equal(repository.inputs.length, 0);
  assert.equal(audit.inputs.length, 0);
  assert.equal(transport.requests.length, 0);
  await assert.rejects(
    () => local.confirm(preview.previewId, false),
    (error: unknown) =>
      error instanceof ArtifactPreviewShareError &&
      error.code === "ARTIFACT_PREVIEW_SHARE_CONFIRMATION_REQUIRED",
  );
  assert.equal(repository.inputs.length, 0);
  const shared = await local.confirm(preview.previewId);
  assert.equal(shared.response !== undefined, true);
  assert.equal(repository.inputs.length, 1);
  assert.equal(audit.inputs.length, 1);
  assert.equal(audit.transactions[0], transaction);
  assert.equal(audit.inputs[0]?.eventKind, "ARTIFACT_SHARED");
});

test("Project crossing is rejected before C0 receives the transport payload", async () => {
  const repository = new FakeArtifactRepository();
  const audit = new FakeAuditPort();
  const ingress = makeIngress(repository, audit);
  await assert.rejects(
    () => ingress.share(serverInput({ projectId: "project-b" })),
    (error: unknown) =>
      error instanceof ArtifactShareIngressError &&
      error.code === "ARTIFACT_SHARE_INGRESS_PROJECT_SCOPE_DENIED",
  );
  assert.equal(repository.inputs.length, 0);
  assert.equal(audit.inputs.length, 0);
});

test("C0 quota refusal preserves the C0 error after Audit append", async () => {
  const repository = new FakeArtifactRepository();
  const audit = new FakeAuditPort();
  const { local } = makeE2e(repository, audit);
  repository.error = new ArtifactRepositoryError(
    "ARTIFACT_REPOSITORY_QUOTA_EXCEEDED",
  );
  const quotaPreview = local.preview(localSelection());
  await assert.rejects(
    () => local.confirm(quotaPreview.previewId),
    (error: unknown) =>
      error instanceof ArtifactPreviewShareError &&
      error.code === "ARTIFACT_PREVIEW_SHARE_TRANSPORT_FAILED",
  );
  assert.equal(repository.inputs.length, 1);
  assert.equal(audit.inputs.length, 1);
  assert.equal(audit.transactions[0], transaction);
});

test("Audit failure does not call C0 repository.create", async () => {
  const repository = new FakeArtifactRepository();
  const audit = new FakeAuditPort();
  audit.fail = true;
  const ingress = makeIngress(repository, audit);

  await assert.rejects(
    () => ingress.share(serverInput()),
    (error: unknown) =>
      error instanceof ArtifactShareIngressError &&
      error.code === "ARTIFACT_SHARE_INGRESS_INVARIANT_VIOLATION",
  );
  assert.equal(repository.inputs.length, 0);
});

test("Ingress rejects unprocessed attachment forms and mismatched body digest", async () => {
  const repository = new FakeArtifactRepository();
  const audit = new FakeAuditPort();
  const ingress = makeIngress(repository, audit);
  const digest = `sha256:${"b".repeat(64)}`;
  for (const input of [
    serverInput({ scanStatus: "UNSCANNED" }),
    serverInput({ artifactKind: "OTHER" }),
    { ...serverInput(), rawLog: "must not be stored" },
    serverInput({ contentDigest: digest }),
  ]) {
    await assert.rejects(
      () => ingress.share(input),
      (error: unknown) => error instanceof ArtifactShareIngressError,
    );
  }
  assert.equal(repository.inputs.length, 0);
  assert.equal(audit.inputs.length, 0);
});

test("A caller can append every C0 lifecycle intent through the same Audit port", async () => {
  const repository = new FakeArtifactRepository();
  const audit = new FakeAuditPort();
  const ingress = makeIngress(repository, audit);
  const payloadDigest = `sha256:${"c".repeat(64)}`;
  const values = [
    ["ARTIFACT_DELETION_PLANNED", "PENDING_DELETION"],
    ["ARTIFACT_DELETION_CANCELED", "ATTACHED"],
    ["ARTIFACT_DELETION_FAILED", "DELETE_FAILED"],
    ["ARTIFACT_DELETION_RETRIED", "PENDING_DELETION"],
  ] as const;
  for (const [eventKind, bodyState] of values) {
    const result = await ingress.appendLifecycleAuditInTransaction(transaction, {
      projectContext,
      actorKind: "SYSTEM",
      actorId: "retention-job",
      taskId: "task-a",
      payloadDigest,
      restoreGeneration: 0,
      createdAt,
      intent: {
        projectId: "project-a",
        artifactId: "artifact-e2e",
        eventKind,
        safeMetadata: {
          artifactId: "artifact-e2e",
          bodyState,
        },
      },
    });
    assert.equal(result.eventKind, eventKind);
  }
  const deleted = await ingress.appendLifecycleAuditInTransaction(transaction, {
    projectContext,
    actorKind: "SYSTEM",
    actorId: "retention-job",
    payloadDigest,
    restoreGeneration: 0,
    createdAt,
    intent: {
      projectId: "project-a",
      artifactId: "artifact-e2e",
      eventKind: "ARTIFACT_DELETION_SUCCEEDED",
      safeMetadata: {
        artifactId: "artifact-e2e",
        bodyState: "DELETED",
        artifactKind: "SCREENSHOT",
        byteSize: 64,
        contentDigest: payloadDigest,
        createdByUserId: "user-a",
        createdAt: "2026-07-01T00:00:00.000Z",
        deletedAt: "2026-09-06T00:00:00.000Z",
        deletionReason: "RETENTION_EXPIRED",
      },
    },
  });
  assert.equal(deleted.eventKind, "ARTIFACT_DELETION_SUCCEEDED");
  assert.equal(audit.inputs.length, 5);
  assert.equal(audit.transactions.every((value) => value === transaction), true);
});
