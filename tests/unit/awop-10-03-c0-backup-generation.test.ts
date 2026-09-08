import assert from "node:assert/strict";
import { test } from "node:test";

import {
  BACKUP_CAPTURE_INCONSISTENT_CODE,
  BACKUP_CAPTURE_INPUT_INVALID_CODE,
  BACKUP_CAPTURE_INCOMPLETE_CODE,
  BACKUP_CAPTURE_PROJECT_SCOPE_VIOLATION_CODE,
  BackupCaptureError,
  captureBackupData,
  createBackupCapturePort,
} from "@/src/control-server/backup/backup-capture.js";
import {
  assertBackupEncryptionKeysAreSeparate,
  BACKUP_DESTINATION,
  BACKUP_ENCRYPTION_ALGORITHM,
  BACKUP_EXTERNAL_DATA_SCOPE,
  BACKUP_GENERATION_EXTERNAL_WRITE_NOT_APPROVED_CODE,
  BACKUP_GENERATION_INVARIANT_VIOLATION_CODE,
  BACKUP_GENERATION_NOT_RESTORABLE_CODE,
  BACKUP_GENERATION_PROJECT_SCOPE_VIOLATION_CODE,
  BackupGenerationError,
  createBackupGenerationRepository,
  captureAndPrepareBackupGeneration,
  type BackupGenerationInput,
  type BackupGenerationDatabaseClient,
  type BackupGenerationModelDelegate,
  type BackupGenerationRow,
  decryptBackupPayload,
  encryptBackupGenerationForExternalTransfer,
  encryptBackupPayload,
  isBackupRestoreCandidate,
  prepareBackupGeneration,
  serializeBackupGeneration,
} from "@/src/control-server/backup/backup-generation.js";
import { createProjectContext } from "@/src/control-server/persistence/project-context.js";

const projectContext = createProjectContext("project-a");
const capturedAt = new Date("2026-09-08T00:00:00.000Z");

function digest(letter: string): string {
  return `sha256:${letter.repeat(64)}`;
}

function activeArtifact(): Record<string, unknown> {
  return {
    artifactId: "artifact-active",
    projectId: "project-a",
    artifactKind: "STRUCTURED",
    // These caller values are deliberately false. The Capture boundary must
    // calculate the persisted metadata from body bytes instead.
    contentDigest: digest("a"),
    byteSize: 999,
    bodyState: "ATTACHED",
    version: 1,
    createdAt: capturedAt,
    body: new Uint8Array([1, 2, 3, 4, 5]),
    restoreGeneration: 7,
    consistencyPoint: "cp-7",
    targetVersion: "commit-7",
  };
}

function deletedArtifact(): Record<string, unknown> {
  return {
    artifactId: "artifact-deleted",
    projectId: "project-a",
    artifactKind: "STRUCTURED",
    contentDigest: digest("b"),
    byteSize: 13,
    bodyState: "DELETED",
    version: 2,
    createdAt: capturedAt,
    deletedAt: new Date("2026-09-07T00:00:00.000Z"),
    deletionReason: "RETENTION_EXPIRED",
    body: null,
    restoreGeneration: 7,
    consistencyPoint: "cp-7",
    targetVersion: "commit-7",
  };
}

function generationInput(): BackupGenerationInput {
  return {
    projectContext,
    backupGenerationId: "backup-generation-7",
    restoreGeneration: 7,
    consistencyPoint: "cp-7",
    targetVersion: "commit-7",
    capturedAt,
    capture: {
      projectId: "project-a",
      restoreGeneration: 7,
      consistencyPoint: "cp-7",
      targetVersion: "commit-7",
      dbSnapshot: {
        projectId: "project-a",
        snapshotId: "db-snapshot-7",
        checksum: digest("c"),
        byteSize: 999,
        version: "commit-7",
        consistencyPoint: "cp-7",
        complete: true,
        bytes: new Uint8Array([9, 8, 7]),
      },
      // Deliberately put deleted and active entries in reverse order. The
      // generation checksum must not depend on source enumeration order.
      artifacts: [deletedArtifact(), activeArtifact()],
    },
  };
}

function sourceDatabaseSnapshot(consistencyPoint = "cp-7") {
  return {
    projectId: "project-a",
    snapshotId: "db-snapshot-7",
    checksum: digest("c"),
    byteSize: 999,
    version: "commit-7",
    consistencyPoint,
    complete: true,
    bytes: new Uint8Array([9, 8, 7]),
  };
}

function sourceArtifacts(consistencyPoint = "cp-7") {
  return [
    {
      ...activeArtifact(),
      consistencyPoint,
    },
    {
      ...deletedArtifact(),
      consistencyPoint,
    },
  ];
}

async function capturedGenerationInput(
  backupGenerationId = "backup-generation-7",
): Promise<BackupGenerationInput> {
  const capturePort = createBackupCapturePort({
    database: {
      capture: async (request: { consistencyPoint?: string }) =>
        sourceDatabaseSnapshot(request.consistencyPoint),
    },
    artifacts: {
      capture: async (request: { consistencyPoint: string }) =>
        sourceArtifacts(request.consistencyPoint),
    },
  });
  const capture = await captureBackupData({
    projectContext,
    restoreGeneration: 7,
    targetVersion: "commit-7",
    capturePort,
  });
  return {
    ...generationInput(),
    backupGenerationId,
    capture,
  };
}

function assertBackupError(
  callback: () => unknown,
  code: BackupGenerationError["code"],
): void {
  assert.throws(callback, (error: unknown) => {
    return error instanceof BackupGenerationError && error.code === code;
  });
}

function assertCaptureError(
  callback: () => unknown,
  code: BackupCaptureError["code"],
): void {
  assert.throws(callback, (error: unknown) => {
    return error instanceof BackupCaptureError && error.code === code;
  });
}

class MemoryBackupGenerationDatabase {
  readonly rows = new Map<string, BackupGenerationRow>();

  readonly backupGeneration: BackupGenerationModelDelegate = {
    create: async ({ data }) => {
      const capturedAt = data.capturedAt as Date;
      const row = {
        ...data,
        version: 0,
        createdAt: new Date(capturedAt.getTime()),
        updatedAt: new Date(capturedAt.getTime()),
      } as unknown as BackupGenerationRow;
      this.rows.set(row.backupGenerationId, row);
      return row;
    },
    findUnique: async ({ where }) => {
      const backupGenerationId = where.backupGenerationId;
      if (typeof backupGenerationId !== "string") return null;
      return this.rows.get(backupGenerationId) ?? null;
    },
    findMany: async ({ where }) => {
      const projectId = where.projectId;
      if (typeof projectId !== "string") return [];
      return [...this.rows.values()].filter((row) => row.projectId === projectId);
    },
  };

  asClient(): BackupGenerationDatabaseClient {
    return this;
  }
}

test("creates one same-point generation and carries deleted metadata separately", () => {
  const generation = prepareBackupGeneration(generationInput());

  assert.equal(generation.status, "SUCCEEDED");
  assert.equal(generation.verificationResult, "PASSED");
  assert.equal(generation.consistencyPoint, "cp-7");
  assert.equal(generation.targetVersion, "commit-7");
  assert.equal(generation.artifactManifest.length, 1);
  assert.equal(generation.artifactManifest[0]?.artifactId, "artifact-active");
  assert.equal(generation.artifactManifest[0]?.bodyState, "ATTACHED");
  assert.equal(generation.deletionRecords.length, 1);
  assert.equal(generation.deletionRecords[0]?.artifactId, "artifact-deleted");
  assert.equal(generation.deletionRecords[0]?.deletionReason, "RETENTION_EXPIRED");
  assert.equal(generation.dbSnapshot?.consistencyPoint, "cp-7");
  assert.equal(generation.dbSnapshot?.complete, true);
  assert.notEqual(generation.dbSnapshotChecksum, digest("c"));
  assert.equal(generation.dbSnapshotPayload?.byteSize, 3);
  assert.equal(
    generation.dbSnapshotPayload?.checksum,
    generation.dbSnapshotChecksum,
  );
  assert.equal(generation.artifactPayloads.length, 1);
  assert.equal(generation.artifactPayloads[0]?.byteSize, 5);
  assert.equal(
    generation.artifactPayloads[0]?.checksum,
    generation.artifactManifest[0]?.contentDigest,
  );
  assert.match(generation.backupChecksum, /^sha256:[0-9a-f]{64}$/u);
  assert.equal(generation.destination.provider, BACKUP_DESTINATION.provider);
  assert.equal(generation.destination.region, "ap-northeast-1");
  assert.equal(generation.destination.storageClass, "STANDARD");
  assert.equal(generation.destination.publicAccess, false);
  assert.equal(generation.destination.storagePriceScopeTb, 50);
  assert.equal(generation.destination.storagePriceUsdPerGbMonth, 0.025);
  assert.equal(generation.destination.writeRequestPriceUsdPerThousand, 0.0047);
  assert.equal(generation.destination.readRequestPriceUsdPerTenThousand, 0.0037);
  assert.equal(generation.backupEncryptionAlgorithm, BACKUP_ENCRYPTION_ALGORITHM);
  assert.equal(generation.backupEncryptionRequired, true);
  assert.equal(generation.captureBoundary, "LEGACY_SYNTHETIC");
  assert.equal(isBackupRestoreCandidate(generation), false);

  const reordered = prepareBackupGeneration({
    ...generationInput(),
    capture: {
      ...(generationInput().capture as Record<string, unknown>),
      artifacts: [activeArtifact(), deletedArtifact()],
    },
  });
  assert.equal(reordered.artifactManifestChecksum, generation.artifactManifestChecksum);
  assert.equal(reordered.backupChecksum, generation.backupChecksum);
});

test("captures DB and Artifact bytes through one consistency-boundary port", async () => {
  const database = {
    capture: async (request: { consistencyPoint?: string }) => {
      assert.equal(request.consistencyPoint === undefined || request.consistencyPoint === "cp-7", true);
      return sourceDatabaseSnapshot();
    },
  };
  const artifacts = {
    capture: async (request: { consistencyPoint: string }) => {
      assert.equal(request.consistencyPoint, "cp-7");
      return sourceArtifacts();
    },
  };
  const capturePort = createBackupCapturePort({ database, artifacts });
  const captured = await captureBackupData({
    projectContext,
    restoreGeneration: 7,
    targetVersion: "commit-7",
    capturePort,
  });

  assert.deepEqual(captured.dbSnapshot.bytes, new Uint8Array([9, 8, 7]));
  assert.equal(captured.dbSnapshot.byteSize, 3);
  assert.notEqual(captured.dbSnapshot.checksum, digest("c"));
  assert.equal(captured.artifacts.length, 2);
  const active = captured.artifacts.find(
    (artifact) => artifact.artifactId === "artifact-active",
  );
  assert.ok(active);
  assert.deepEqual(active.body, new Uint8Array([1, 2, 3, 4, 5]));
  assert.equal(active.byteSize, 5);
  assert.notEqual(active.checksum, digest("a"));

  const prepared = await captureAndPrepareBackupGeneration({
    projectContext,
    backupGenerationId: "backup-generation-from-port",
    restoreGeneration: 7,
    consistencyPoint: "cp-7",
    targetVersion: "commit-7",
    capturedAt,
    capturePort,
  });
  assert.equal(prepared.status, "SUCCEEDED");
  assert.equal(prepared.captureBoundary, "CAPTURED");
  assert.equal(isBackupRestoreCandidate(prepared), true);
});

test("requires a Capture-module port before issuing provenance", async () => {
  await assert.rejects(
    () =>
      captureBackupData({
        projectContext,
        restoreGeneration: 7,
        targetVersion: "commit-7",
        capturePort: {
          capture: async () => generationInput().capture,
        } as never,
      }),
    (error: unknown) =>
      error instanceof BackupCaptureError &&
      error.code === BACKUP_CAPTURE_INPUT_INVALID_CODE,
  );
});

test("rejects a DB update after the Artifact capture", async () => {
  let databaseCalls = 0;
  const capturePort = createBackupCapturePort({
    database: {
      capture: async () => {
        databaseCalls += 1;
        return sourceDatabaseSnapshot(databaseCalls > 1 ? "cp-8" : "cp-7");
      },
    },
    artifacts: {
      capture: async () => sourceArtifacts("cp-7"),
    },
  });

  await assert.rejects(
    () =>
      captureBackupData({
        projectContext,
        restoreGeneration: 7,
        targetVersion: "commit-7",
        capturePort,
      }),
    (error: unknown) =>
      error instanceof BackupCaptureError &&
      error.code === BACKUP_CAPTURE_INCONSISTENT_CODE,
  );
});

test("rejects backup-excluded artifact kinds at the capture boundary", () => {
  const excluded = {
    ...generationInput(),
    capture: {
      ...(generationInput().capture as Record<string, unknown>),
      artifacts: [
        {
          ...activeArtifact(),
          artifactKind: "RAW_LOG",
        },
        deletedArtifact(),
      ],
    },
  };
  assertCaptureError(
    () => prepareBackupGeneration(excluded),
    BACKUP_CAPTURE_INPUT_INVALID_CODE,
  );
});

test("rejects an Artifact update after the DB capture", async () => {
  let artifactCalls = 0;
  const capturePort = createBackupCapturePort({
    database: {
      capture: async () => sourceDatabaseSnapshot(),
    },
    artifacts: {
      capture: async () => {
        artifactCalls += 1;
        return sourceArtifacts(artifactCalls > 1 ? "cp-8" : "cp-7");
      },
    },
  });

  await assert.rejects(
    () =>
      captureBackupData({
        projectContext,
        restoreGeneration: 7,
        targetVersion: "commit-7",
        capturePort,
      }),
    (error: unknown) =>
      error instanceof BackupCaptureError &&
      error.code === BACKUP_CAPTURE_INCONSISTENT_CODE,
  );
});

test("repository round-trips checksums and deletion records without widening project scope", async () => {
  const database = new MemoryBackupGenerationDatabase();
  const repository = createBackupGenerationRepository(database.asClient());
  const generation = await repository.create(await capturedGenerationInput());
  const readBack = await repository.findById({
    projectContext,
    backupGenerationId: generation.backupGenerationId,
  });

  assert.ok(readBack);
  assert.equal(readBack.backupChecksum, generation.backupChecksum);
  assert.deepEqual(readBack.artifactManifest, generation.artifactManifest);
  assert.deepEqual(readBack.deletionRecords, generation.deletionRecords);
  assert.deepEqual(readBack.dbSnapshotPayload?.bytes, new Uint8Array([9, 8, 7]));
  assert.deepEqual(
    await repository.readPayload({
      projectContext,
      backupGenerationId: generation.backupGenerationId,
    }),
    {
      dbSnapshot: generation.dbSnapshotPayload,
      artifacts: generation.artifactPayloads,
    },
  );
  assert.equal(isBackupRestoreCandidate(readBack), true);
  assert.deepEqual(
    (await repository.listRestoreCandidates(projectContext)).map(
      (candidate) => candidate.backupGenerationId,
    ),
    [generation.backupGenerationId],
  );
  await assert.rejects(
    () =>
      repository.findById({
        projectContext: createProjectContext("project-b"),
        backupGenerationId: generation.backupGenerationId,
      }),
    (error: unknown) =>
      error instanceof BackupGenerationError &&
      error.code === BACKUP_GENERATION_PROJECT_SCOPE_VIOLATION_CODE,
  );

  const stored = database.rows.get(generation.backupGenerationId);
  assert.ok(stored);
  Reflect.set(stored, "dbSnapshotPayload", new Uint8Array([9, 8, 6]));
  await assert.rejects(
    () =>
      repository.findById({
        projectContext,
        backupGenerationId: generation.backupGenerationId,
      }),
    (error: unknown) =>
      error instanceof BackupGenerationError &&
      error.code === BACKUP_GENERATION_INVARIANT_VIOLATION_CODE,
  );
});

test("does not make incomplete or metadata-only generations restorable", async () => {
  const incomplete = {
    ...generationInput(),
    capture: {
      ...(generationInput().capture as Record<string, unknown>),
      dbSnapshot: {
        ...((generationInput().capture as Record<string, unknown>)
          .dbSnapshot as Record<string, unknown>),
        complete: false,
      },
    },
  };
  const incompleteGeneration = prepareBackupGeneration(incomplete);
  assert.equal(incompleteGeneration.status, "FAILED");
  assert.equal(incompleteGeneration.verificationResult, "FAILED");
  assert.equal(isBackupRestoreCandidate(incompleteGeneration), false);

  const metadataOnly = { ...generationInput() };
  Reflect.deleteProperty(metadataOnly, "capture");
  const repository = createBackupGenerationRepository(
    new MemoryBackupGenerationDatabase().asClient(),
  );
  await assert.rejects(
    () => repository.create(metadataOnly),
    (error: unknown) =>
      error instanceof BackupGenerationError &&
      error.code === "BACKUP_GENERATION_INPUT_INVALID",
  );

  await assert.rejects(
    () => repository.create(generationInput()),
    (error: unknown) =>
      error instanceof BackupGenerationError &&
      error.code === "BACKUP_GENERATION_INPUT_INVALID",
  );

  const tampered = await capturedGenerationInput("tampered-generation");
  const tamperedCapture = tampered.capture as {
    dbSnapshot: { bytes: Uint8Array };
  };
  tamperedCapture.dbSnapshot.bytes[0] = 0;
  await assert.rejects(
    () => repository.create(tampered),
    (error: unknown) =>
      error instanceof BackupGenerationError &&
      error.code === "BACKUP_GENERATION_INPUT_INVALID",
  );

  const reusable = await capturedGenerationInput("reusable-generation");
  await repository.create(reusable);
  await assert.rejects(
    () =>
      repository.create({
        ...reusable,
        backupGenerationId: "reused-generation",
      }),
    (error: unknown) =>
      error instanceof BackupGenerationError &&
      error.code === "BACKUP_GENERATION_INPUT_INVALID",
  );

  const projectMismatch = await capturedGenerationInput("project-mismatch");
  await assert.rejects(
    () =>
      repository.create({
        ...projectMismatch,
        projectContext: createProjectContext("project-b"),
      }),
    (error: unknown) =>
      error instanceof BackupCaptureError &&
      error.code === BACKUP_CAPTURE_PROJECT_SCOPE_VIOLATION_CODE,
  );

  const restoreGenerationMismatch = await capturedGenerationInput(
    "restore-generation-mismatch",
  );
  await assert.rejects(
    () =>
      repository.create({
        ...restoreGenerationMismatch,
        restoreGeneration: 8,
      }),
    (error: unknown) =>
      error instanceof BackupCaptureError &&
      error.code === BACKUP_CAPTURE_INCONSISTENT_CODE,
  );

  const targetVersionMismatch = await capturedGenerationInput(
    "target-version-mismatch",
  );
  await assert.rejects(
    () =>
      repository.create({
        ...targetVersionMismatch,
        targetVersion: "commit-other",
      }),
    (error: unknown) =>
      error instanceof BackupCaptureError &&
      error.code === BACKUP_CAPTURE_INCONSISTENT_CODE,
  );

  const missingBody = {
    ...generationInput(),
    capture: {
      ...(generationInput().capture as Record<string, unknown>),
      artifacts: [
        {
          ...activeArtifact(),
          body: undefined,
        },
        deletedArtifact(),
      ],
    },
  };
  assertCaptureError(
    () => prepareBackupGeneration(missingBody),
    BACKUP_CAPTURE_INCOMPLETE_CODE,
  );
});

test("fails verification when DB, Artifact, or completion state differs", () => {
  const mismatchedDbInput = generationInput();
  const mismatchedDb = {
    ...mismatchedDbInput,
    capture: {
      ...(mismatchedDbInput.capture as Record<string, unknown>),
      dbSnapshot: {
        ...((mismatchedDbInput.capture as Record<string, unknown>)
          .dbSnapshot as Record<string, unknown>),
        consistencyPoint: "cp-other",
      },
    },
  };
  assertCaptureError(
    () => prepareBackupGeneration(mismatchedDb),
    BACKUP_CAPTURE_INCONSISTENT_CODE,
  );

  const mismatchedArtifact = {
    ...generationInput(),
    capture: {
      ...(generationInput().capture as Record<string, unknown>),
      artifacts: [
        {
          ...activeArtifact(),
          targetVersion: "commit-other",
        },
        deletedArtifact(),
      ],
    },
  };
  assertCaptureError(
    () => prepareBackupGeneration(mismatchedArtifact),
    BACKUP_CAPTURE_INCONSISTENT_CODE,
  );

  const incompleteDbInput = generationInput();
  const incompleteDb = {
    ...incompleteDbInput,
    capture: {
      ...(incompleteDbInput.capture as Record<string, unknown>),
      dbSnapshot: {
        ...((incompleteDbInput.capture as Record<string, unknown>)
          .dbSnapshot as Record<string, unknown>),
        complete: false,
      },
    },
  };
  const incompleteDbGeneration = prepareBackupGeneration(incompleteDb);
  assert.equal(incompleteDbGeneration.status, "FAILED");
  assert.equal(isBackupRestoreCandidate(incompleteDbGeneration), false);
});

test("rejects untrusted project references and unknown fields", () => {
  const wrongProject = {
    ...generationInput(),
    capture: {
      ...(generationInput().capture as Record<string, unknown>),
      dbSnapshot: {
        ...((generationInput().capture as Record<string, unknown>)
          .dbSnapshot as Record<string, unknown>),
        projectId: "project-b",
      },
    },
  };
  assertCaptureError(
    () => prepareBackupGeneration(wrongProject),
    BACKUP_CAPTURE_PROJECT_SCOPE_VIOLATION_CODE,
  );

  const unknownField = {
    ...generationInput(),
    unexpected: true,
  };
  assertBackupError(
    () => prepareBackupGeneration(unknownField),
    "BACKUP_GENERATION_INPUT_INVALID",
  );
});

test("encrypts only after separate-key and external approval checks", async () => {
  const generation = prepareBackupGeneration(await capturedGenerationInput());
  const artifactKey = {
    key: new Uint8Array(32).fill(11),
    version: "artifact-key-v1",
  };
  const backupKey = {
    key: new Uint8Array(32).fill(12),
    version: "backup-key-v1",
  };
  const approval = {
    approved: true,
    destinationProvider: BACKUP_DESTINATION.provider,
    destinationRegion: BACKUP_DESTINATION.region,
    destinationStorageClass: BACKUP_DESTINATION.storageClass,
    dataScope: BACKUP_EXTERNAL_DATA_SCOPE,
    feeAcknowledged: true,
    sideEffectsAcknowledged: true,
  } as const;

  assertBackupError(
    () =>
      encryptBackupGenerationForExternalTransfer({
        generation,
        artifactKey,
        backupKey,
        approval: { ...approval, approved: false },
      }),
    BACKUP_GENERATION_EXTERNAL_WRITE_NOT_APPROVED_CODE,
  );
  assertBackupError(
    () =>
      encryptBackupGenerationForExternalTransfer({
        generation,
        artifactKey,
        backupKey,
        approval: {
          ...approval,
          dataScope: "DB_SNAPSHOT_ARTIFACT_MANIFEST_CHECKSUM_AND_DELETION_RECORDS",
        },
      }),
    BACKUP_GENERATION_EXTERNAL_WRITE_NOT_APPROVED_CODE,
  );
  assertBackupError(
    () =>
      encryptBackupGenerationForExternalTransfer({
        generation: { ...generation, status: "FAILED" },
        artifactKey,
        backupKey,
        approval,
      }),
    BACKUP_GENERATION_NOT_RESTORABLE_CODE,
  );
  assertBackupError(
    () => assertBackupEncryptionKeysAreSeparate(artifactKey, artifactKey),
    "BACKUP_GENERATION_ENCRYPTION_KEY_NOT_SEPARATE",
  );

  const plaintext = new Uint8Array([1, 2, 3, 4]);
  const encrypted = encryptBackupPayload(plaintext, backupKey, artifactKey);
  assert.equal(encrypted.algorithm, BACKUP_ENCRYPTION_ALGORITHM);
  assert.equal(encrypted.iv.byteLength, 12);
  assert.equal(encrypted.authTag.byteLength, 16);
  assert.deepEqual(decryptBackupPayload(encrypted, backupKey), plaintext);

  const externalPayload = encryptBackupGenerationForExternalTransfer({
    generation,
    artifactKey,
    backupKey,
    approval,
  });
  assert.deepEqual(
    decryptBackupPayload(externalPayload, backupKey),
    serializeBackupGeneration(generation),
  );
  assert.equal(generation.dataScope, BACKUP_EXTERNAL_DATA_SCOPE);
  assert.equal(
    JSON.parse(Buffer.from(serializeBackupGeneration(generation)).toString("utf8"))
      .dataScope,
    BACKUP_EXTERNAL_DATA_SCOPE,
  );
  assert.equal("key" in externalPayload, false);
  assert.equal("version" in externalPayload, false);
});

test("rejects malformed encryption output instead of treating it as a restore payload", () => {
  const backupKey = {
    key: new Uint8Array(32).fill(12),
    version: "backup-key-v1",
  };
  const encrypted = encryptBackupPayload(new Uint8Array([1]), backupKey);
  const tampered = new Uint8Array(encrypted.ciphertext);
  tampered[0] = (tampered[0] ?? 0) ^ 1;
  assertBackupError(
    () =>
      decryptBackupPayload(
        { ...encrypted, ciphertext: tampered },
        backupKey,
      ),
    BACKUP_GENERATION_INVARIANT_VIOLATION_CODE,
  );
});
