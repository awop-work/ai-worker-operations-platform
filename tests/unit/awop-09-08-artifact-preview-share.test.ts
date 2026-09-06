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
import {
  ARTIFACT_PREVIEW_SHARE_ARTIFACT_KINDS,
  ArtifactPreviewShareBoundary,
  ArtifactPreviewShareError,
  type ArtifactPreviewShareScanInput,
  type ArtifactPreviewSelectionInput,
  type ArtifactPreviewShareTransportInput,
} from "@/src/local-runner/artifact-preview-share.js";

const projectContext = createProjectContext("project-a");
const createdAt = new Date("2026-09-06T00:00:00.000Z");
const payloadDigest = `sha256:${"a".repeat(64)}`;
const transaction = {} as Prisma.TransactionClient;

function selection(
  overrides: Record<string, unknown> = {},
): ArtifactPreviewSelectionInput {
  const value: Record<string, unknown> = {
    projectId: "project-a",
    artifactId: "artifact-a",
    taskId: "task-a",
    artifactKind: "CODE_SNIPPET",
    mediaType: "text/plain",
    content: "selected excerpt",
    createdByUserId: "user-a",
    restoreGeneration: 0,
    createdAt,
    publicationScope: "PROJECT_READERS",
    ...overrides,
  };
  if (Object.prototype.hasOwnProperty.call(overrides, "body")) {
    delete value.content;
  }
  if (Object.prototype.hasOwnProperty.call(overrides, "content")) {
    delete value.body;
  }
  return value as ArtifactPreviewSelectionInput;
}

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

class RecordingTransport {
  readonly requests: ArtifactPreviewShareTransportInput[] = [];

  async send(input: ArtifactPreviewShareTransportInput): Promise<unknown> {
    this.requests.push(input);
    return Object.freeze({ accepted: true });
  }
}

class RecordingScanner {
  readonly requests: ArtifactPreviewShareScanInput[] = [];
  response?: (input: ArtifactPreviewShareScanInput) => unknown;

  async scan(input: ArtifactPreviewShareScanInput): Promise<unknown> {
    this.requests.push(input);
    return this.response?.(input) ?? {
      status: "PASSED",
      contentDigest: input.contentDigest,
      metadataDigest: input.metadataDigest,
    };
  }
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

test("Preview supports only the four manually selected attachment kinds", () => {
  const transport = new RecordingTransport();
  const boundary = new ArtifactPreviewShareBoundary({
    transport,
    now: () => new Date(createdAt),
  });

  for (const artifactKind of ARTIFACT_PREVIEW_SHARE_ARTIFACT_KINDS) {
    const body = artifactKind === "SCREENSHOT"
      ? Uint8Array.from([137, 80, 78, 71])
      : `selected ${artifactKind.toLowerCase()}`;
    const preview = boundary.preview(selection({ artifactKind, body }));
    assert.equal(preview.artifactKind, artifactKind);
    assert.equal(preview.byteSize, preview.body.byteLength);
    assert.equal(preview.confirmed, false);
  }
  assert.equal(transport.requests.length, 0);
  assert.throws(
    () => boundary.preview(selection({ artifactKind: "VALIDATION" })),
    (error: unknown) =>
      error instanceof ArtifactPreviewShareError &&
      error.code === "ARTIFACT_PREVIEW_SHARE_UNSUPPORTED_KIND",
  );
});

test("Preview keeps selected text local and preserves line breaks", () => {
  const boundary = new ArtifactPreviewShareBoundary({
    transport: new RecordingTransport(),
  });
  const content = "  const answer = 42;\n\treturn answer;\n";
  const preview = boundary.preview(selection({ content }));
  assert.equal(preview.content, content);
  assert.deepEqual(preview.body, new TextEncoder().encode(content));
});

test("Preview rejects raw and automatic collection fields", () => {
  const boundary = new ArtifactPreviewShareBoundary({
    transport: new RecordingTransport(),
  });
  for (const field of [
    "fullDiff",
    "rawLog",
    "buildArtifact",
    "session",
    "rawSession",
    "repository",
  ]) {
    assert.throws(
      () => boundary.preview(selection({ [field]: "must not be collected" })),
      (error: unknown) =>
        error instanceof ArtifactPreviewShareError &&
        error.code === "ARTIFACT_PREVIEW_SHARE_INPUT_INVALID",
    );
  }
});

test("Preview rejects caller-supplied scan status as an unknown field", () => {
  const boundary = new ArtifactPreviewShareBoundary({
    transport: new RecordingTransport(),
  });
  assert.throws(
    () => boundary.preview(selection({ scanStatus: "PASSED" })),
    (error: unknown) =>
      error instanceof ArtifactPreviewShareError &&
      error.code === "ARTIFACT_PREVIEW_SHARE_INPUT_INVALID",
  );
});

test("Preview does not send before literal confirmation", async () => {
  const transport = new RecordingTransport();
  const scanner = new RecordingScanner();
  const boundary = new ArtifactPreviewShareBoundary({ transport, scanner });
  const preview = boundary.preview(selection());

  await assert.rejects(
    () => boundary.confirm(preview.previewId, false),
    (error: unknown) =>
      error instanceof ArtifactPreviewShareError &&
      error.code === "ARTIFACT_PREVIEW_SHARE_CONFIRMATION_REQUIRED",
  );
  assert.equal(scanner.requests.length, 0);
  assert.equal(transport.requests.length, 0);
  await boundary.confirm(preview.previewId);
  assert.equal(scanner.requests.length, 1);
  assert.equal(transport.requests.length, 1);
  assert.equal(transport.requests[0]?.confirmed, true);
  assert.notEqual(transport.requests[0]?.body, preview.body);
  await assert.rejects(
    () => boundary.confirm(preview.previewId),
    (error: unknown) =>
      error instanceof ArtifactPreviewShareError &&
      error.code === "ARTIFACT_PREVIEW_SHARE_ALREADY_SENT",
  );
});

test("Concurrent confirmations share at most once", async () => {
  const scanner = new RecordingScanner();
  let release: (() => void) | undefined;
  const transport = {
    requests: [] as ArtifactPreviewShareTransportInput[],
    send: async (input: ArtifactPreviewShareTransportInput): Promise<void> => {
      transport.requests.push(input);
      await new Promise<void>((resolve) => {
        release = resolve;
      });
    },
  };
  const boundary = new ArtifactPreviewShareBoundary({ transport, scanner });
  const preview = boundary.preview(selection());
  const first = boundary.confirm(preview.previewId);
  await new Promise<void>((resolve) => setImmediate(resolve));
  await assert.rejects(
    () => boundary.confirm(preview.previewId),
    (error: unknown) =>
      error instanceof ArtifactPreviewShareError &&
      error.code === "ARTIFACT_PREVIEW_SHARE_ALREADY_SENT",
  );
  assert.equal(transport.requests.length, 1);
  release?.();
  await first;
});

test("Preview is fail-closed at confirmation when the Scanner Port is unavailable", async () => {
  const transport = new RecordingTransport();
  const boundary = new ArtifactPreviewShareBoundary({ transport });
  const preview = boundary.preview(selection());
  await assert.rejects(
    () => boundary.confirm(preview.previewId),
    (error: unknown) =>
      error instanceof ArtifactPreviewShareError &&
      error.code === "ARTIFACT_PREVIEW_SHARE_SCAN_REQUIRED",
  );
  assert.equal(transport.requests.length, 0);
});

test("Scanner receipt is bound to the exact body and send metadata", async () => {
  const transport = new RecordingTransport();
  const scanner = new RecordingScanner();
  const boundary = new ArtifactPreviewShareBoundary({ transport, scanner });
  const preview = boundary.preview(selection({ content: "selected excerpt" }));

  await boundary.confirm(preview.previewId);

  const scanRequest = scanner.requests[0];
  const transportRequest = transport.requests[0];
  assert.ok(scanRequest);
  assert.ok(transportRequest);
  assert.deepEqual(scanRequest.body, transportRequest.body);
  assert.equal(scanRequest.contentDigest, transportRequest.contentDigest);
  assert.equal(scanRequest.projectId, transportRequest.projectId);
  assert.equal(scanRequest.taskId, transportRequest.taskId);
  assert.equal(scanRequest.artifactKind, transportRequest.artifactKind);
  assert.equal(scanRequest.mediaType, transportRequest.mediaType);
  assert.equal(scanRequest.confirmed, true);
  assert.equal(transportRequest.scanStatus, "PASSED");
  assert.equal("scanStatus" in preview, false);
});

test("A stale Scanner receipt cannot authorize a changed body or metadata", async () => {
  const transport = new RecordingTransport();
  const scanner = new RecordingScanner();
  let firstReceipt: unknown;
  scanner.response = (input) => {
    if (firstReceipt === undefined) {
      firstReceipt = {
        status: "PASSED",
        contentDigest: input.contentDigest,
        metadataDigest: input.metadataDigest,
      };
    }
    return firstReceipt;
  };
  const boundary = new ArtifactPreviewShareBoundary({ transport, scanner });

  const first = boundary.preview(selection({ content: "first body" }));
  await boundary.confirm(first.previewId);
  const second = boundary.preview(
    selection({ content: "second body", mediaType: "text/markdown" }),
  );
  await assert.rejects(
    () => boundary.confirm(second.previewId),
    (error: unknown) =>
      error instanceof ArtifactPreviewShareError &&
      error.code === "ARTIFACT_PREVIEW_SHARE_SCAN_REQUIRED",
  );
  assert.equal(scanner.requests.length, 2);
  assert.equal(transport.requests.length, 1);
});

test("Scanner detection, failure, invalid response, and exception never reach transport", async () => {
  const transport = new RecordingTransport();
  const scanner = new RecordingScanner();
  const outcomes: readonly unknown[] = [
    (input: ArtifactPreviewShareScanInput) => ({
      status: "DETECTED",
      contentDigest: input.contentDigest,
      metadataDigest: input.metadataDigest,
    }),
    (input: ArtifactPreviewShareScanInput) => ({
      status: "FAILED",
      contentDigest: input.contentDigest,
      metadataDigest: input.metadataDigest,
    }),
    () => ({ status: "PASSED" }),
    () => {
      throw new Error("scanner fixture failure");
    },
  ];
  let outcomeIndex = 0;
  scanner.response = (input) => {
    const outcome = outcomes[outcomeIndex++];
    if (typeof outcome === "function") {
      return outcome(input);
    }
    return outcome;
  };
  const boundary = new ArtifactPreviewShareBoundary({ transport, scanner });

  for (const body of ["detected", "failed", "invalid", "exception"]) {
    const preview = boundary.preview(selection({ content: body }));
    await assert.rejects(
      () => boundary.confirm(preview.previewId),
      (error: unknown) =>
        error instanceof ArtifactPreviewShareError &&
        error.code === "ARTIFACT_PREVIEW_SHARE_SCAN_REQUIRED",
    );
  }
  assert.equal(transport.requests.length, 0);
});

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

test("C0 quota errors are preserved after the Audit append", async () => {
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
  assert.equal(audit.inputs.length, 1);
  assert.equal(audit.transactions[0], transaction);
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
  assert.throws(
    () =>
      new ArtifactShareIngress({
        repositoryFactory: () => repository,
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
        transactionRepositoryFactory: () => repository,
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

test("C1 normalizes all five C0 lifecycle intents to the Audit append contract", () => {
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
