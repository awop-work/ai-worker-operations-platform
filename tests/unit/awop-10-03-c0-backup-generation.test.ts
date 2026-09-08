import assert from "node:assert/strict";
import { test } from "node:test";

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
    contentDigest: digest("a"),
    byteSize: 42,
    bodyState: "ATTACHED",
    version: 1,
    createdAt: capturedAt,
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
    dbSnapshot: {
      projectId: "project-a",
      snapshotId: "db-snapshot-7",
      checksum: digest("c"),
      version: "commit-7",
      consistencyPoint: "cp-7",
    },
    // Deliberately put deleted and active entries in reverse order. The
    // generation checksum must not depend on source enumeration order.
    artifacts: [deletedArtifact(), activeArtifact()],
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
  assert.equal(isBackupRestoreCandidate(generation), true);

  const reordered = prepareBackupGeneration({
    ...generationInput(),
    artifacts: [activeArtifact(), deletedArtifact()],
  });
  assert.equal(reordered.artifactManifestChecksum, generation.artifactManifestChecksum);
  assert.equal(reordered.backupChecksum, generation.backupChecksum);
});

test("repository round-trips checksums and deletion records without widening project scope", async () => {
  const database = new MemoryBackupGenerationDatabase();
  const repository = createBackupGenerationRepository(database.asClient());
  const generation = await repository.create(generationInput());
  const readBack = await repository.findById({
    projectContext,
    backupGenerationId: generation.backupGenerationId,
  });

  assert.ok(readBack);
  assert.equal(readBack.backupChecksum, generation.backupChecksum);
  assert.deepEqual(readBack.artifactManifest, generation.artifactManifest);
  assert.deepEqual(readBack.deletionRecords, generation.deletionRecords);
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
});

test("does not make DB-only or Artifact-only generations restorable", () => {
  const dbOnly = generationInput();
  Reflect.deleteProperty(dbOnly, "artifacts");
  const dbOnlyGeneration = prepareBackupGeneration(dbOnly);
  assert.equal(dbOnlyGeneration.status, "INCOMPLETE");
  assert.equal(dbOnlyGeneration.verificationResult, "FAILED");
  assert.equal(isBackupRestoreCandidate(dbOnlyGeneration), false);

  const artifactOnly = {
    ...generationInput(),
    dbSnapshot: undefined,
  };
  const artifactOnlyGeneration = prepareBackupGeneration(artifactOnly);
  assert.equal(artifactOnlyGeneration.status, "INCOMPLETE");
  assert.equal(artifactOnlyGeneration.verificationResult, "FAILED");
  assert.equal(isBackupRestoreCandidate(artifactOnlyGeneration), false);
});

test("fails verification when DB, Artifact, or completion state differs", () => {
  const mismatchedDbInput = generationInput();
  const mismatchedDb = {
    ...mismatchedDbInput,
    dbSnapshot: {
      ...(mismatchedDbInput.dbSnapshot as Record<string, unknown>),
      consistencyPoint: "cp-other",
    },
  };
  const mismatchedDbGeneration = prepareBackupGeneration(mismatchedDb);
  assert.equal(mismatchedDbGeneration.status, "FAILED");
  assert.equal(isBackupRestoreCandidate(mismatchedDbGeneration), false);

  const mismatchedArtifact = {
    ...generationInput(),
    artifacts: [
      {
        ...activeArtifact(),
        targetVersion: "commit-other",
      },
      deletedArtifact(),
    ],
  };
  const mismatchedArtifactGeneration = prepareBackupGeneration(
    mismatchedArtifact,
  );
  assert.equal(mismatchedArtifactGeneration.status, "FAILED");
  assert.equal(isBackupRestoreCandidate(mismatchedArtifactGeneration), false);

  const incompleteDbInput = generationInput();
  const incompleteDb = {
    ...incompleteDbInput,
    dbSnapshot: {
      ...(incompleteDbInput.dbSnapshot as Record<string, unknown>),
      complete: false,
    },
  };
  const incompleteDbGeneration = prepareBackupGeneration(incompleteDb);
  assert.equal(incompleteDbGeneration.status, "FAILED");
  assert.equal(isBackupRestoreCandidate(incompleteDbGeneration), false);
});

test("rejects untrusted project references and unknown fields", () => {
  const wrongProjectInput = generationInput();
  const wrongProject = {
    ...wrongProjectInput,
    dbSnapshot: {
      ...(wrongProjectInput.dbSnapshot as Record<string, unknown>),
      projectId: "project-b",
    },
  };
  assertBackupError(
    () => prepareBackupGeneration(wrongProject),
    BACKUP_GENERATION_PROJECT_SCOPE_VIOLATION_CODE,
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

test("encrypts only after separate-key and external approval checks", () => {
  const generation = prepareBackupGeneration(generationInput());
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
