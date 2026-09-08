import assert from "node:assert/strict";
import { test } from "node:test";

import {
  BACKUP_DESTINATION,
  BACKUP_EXTERNAL_DATA_SCOPE,
  BACKUP_GENERATION_EXTERNAL_WRITE_NOT_APPROVED_CODE,
  BackupGenerationError,
  prepareBackupGeneration,
  type BackupGenerationInput,
  type PreparedBackupGeneration,
} from "@/src/control-server/backup/backup-generation.js";
import {
  BACKUP_RETENTION_GENERATION_DELETE_FAILED_CODE,
  BACKUP_RETENTION_MANUAL_RESTORE_REQUIRED_CODE,
  calculateBackupPayloadChecksum,
  executeBackupRetention,
  inspectBackupGenerations,
  isDailyBackupDue,
  planBackupRetention,
  prepareBackupExternalTransfer,
  reapplyBackupDeletionRecords,
  runDailyBackupRetention,
  verifyBackupIntegrity,
  type BackupRetentionGeneration,
} from "@/src/control-server/backup/backup-retention.js";
import { createProjectContext } from "@/src/control-server/persistence/project-context.js";

const projectContext = createProjectContext("project-a");

function digest(letter: string): string {
  return `sha256:${letter.repeat(64)}`;
}

function createGeneration(
  id: string,
  capturedAt: string,
): PreparedBackupGeneration {
  const input: BackupGenerationInput = {
    projectContext,
    backupGenerationId: id,
    restoreGeneration: 1,
    consistencyPoint: `cp-${id}`,
    targetVersion: `version-${id}`,
    capturedAt: new Date(capturedAt),
    dbSnapshot: {
      projectId: "project-a",
      snapshotId: `${id}-db`,
      checksum: digest("a"),
      version: `version-${id}`,
      consistencyPoint: `cp-${id}`,
    },
    artifacts: [
      {
        artifactId: `${id}-artifact`,
        projectId: "project-a",
        artifactKind: "STRUCTURED",
        contentDigest: digest("b"),
        byteSize: 4,
        bodyState: "ATTACHED",
        version: 1,
        createdAt: new Date(capturedAt),
        restoreGeneration: 1,
        consistencyPoint: `cp-${id}`,
        targetVersion: `version-${id}`,
      },
      {
        artifactId: `${id}-deleted`,
        projectId: "project-a",
        artifactKind: "STRUCTURED",
        contentDigest: digest("c"),
        byteSize: 4,
        bodyState: "DELETED",
        version: 1,
        createdAt: new Date(capturedAt),
        deletedAt: new Date(capturedAt),
        deletionReason: "RETENTION_EXPIRED",
        restoreGeneration: 1,
        consistencyPoint: `cp-${id}`,
        targetVersion: `version-${id}`,
      },
    ],
  };
  return prepareBackupGeneration(input);
}

function generationWithRecordDates(
  generation: PreparedBackupGeneration,
): BackupRetentionGeneration {
  return generation;
}

function observedArtifacts(generation: PreparedBackupGeneration) {
  return generation.artifactManifest.map((artifact) => ({
    artifactId: artifact.artifactId,
    contentDigest: artifact.contentDigest,
  }));
}

test("retains the latest three successes and deletes only older successes", () => {
  const generations = [
    createGeneration("g1", "2026-09-01T00:00:00.000Z"),
    createGeneration("g2", "2026-09-02T00:00:00.000Z"),
    createGeneration("g3", "2026-09-03T00:00:00.000Z"),
    createGeneration("g4", "2026-09-04T00:00:00.000Z"),
  ];

  const plan = planBackupRetention({
    generations: generations.map(generationWithRecordDates),
  });

  assert.deepEqual(
    plan.retainedGenerations.map((generation) => generation.backupGenerationId),
    ["g4", "g3", "g2"],
  );
  assert.deepEqual(
    plan.deletionCandidates.map((generation) => generation.backupGenerationId),
    ["g1"],
  );
  assert.equal(generations.length, 4);
});

test("a failed daily generation preserves the last success and performs no deletion", async () => {
  const existing = [createGeneration("g1", "2026-09-07T00:00:00.000Z")];
  let deleteCalls = 0;
  const result = await runDailyBackupRetention({
    now: new Date("2026-09-08T00:00:00.000Z"),
    lastAttemptAt: new Date("2026-09-07T00:00:00.000Z"),
    existingGenerations: existing,
    createGeneration: async () => {
      throw new Error("synthetic generation failure");
    },
    deleteGeneration: async () => {
      deleteCalls += 1;
    },
  });

  assert.equal(result.status, "FAILED");
  assert.equal(result.reason, "BACKUP_GENERATION_FAILED");
  assert.equal(result.preservedLastSuccessfulGenerationId, "g1");
  assert.equal(deleteCalls, 0);
});

test("integrity verification detects a missing artifact and a changed DB dump checksum", () => {
  const generation = createGeneration("g1", "2026-09-07T00:00:00.000Z");
  const result = verifyBackupIntegrity({
    generation,
    dbSnapshot: {
      snapshotId: generation.dbSnapshotId,
      checksum: digest("d"),
      complete: true,
    },
    artifacts: [],
  });

  assert.equal(result.passed, false);
  assert.deepEqual(
    result.issues.map((issue) => issue.code),
    [
      "DB_SNAPSHOT_CHECKSUM_MISMATCH",
      "ARTIFACT_MISSING",
    ],
  );
});

test("periodic integrity inspection reports a corrupt retained generation", async () => {
  const generation = createGeneration("g1", "2026-09-07T00:00:00.000Z");
  const result = await inspectBackupGenerations({
    generations: [generation],
    loadObservation: async () => ({
      dbSnapshot: {
        snapshotId: generation.dbSnapshotId,
        checksum: generation.dbSnapshotChecksum,
        complete: true,
      },
      artifacts: observedArtifacts(generation).map((artifact) => ({
        ...artifact,
        contentDigest: digest("d"),
      })),
    }),
  });

  assert.equal(result.passed, false);
  assert.deepEqual(result.failedGenerationIds, ["g1"]);
  assert.equal(result.results[0]?.issues[0]?.code, "ARTIFACT_CHECKSUM_MISMATCH");
});

test("deletion records are replayed before any artifact is provided", async () => {
  const generation = createGeneration("g1", "2026-09-07T00:00:00.000Z");
  const events: string[] = [];
  const result = await reapplyBackupDeletionRecords({
    generation,
    manual: true,
    port: {
      deleteArtifact: async (record) => {
        events.push(`delete:${record.artifactId}`);
      },
      provideArtifact: async (entry) => {
        events.push(`provide:${entry.artifactId}`);
      },
    },
  });

  assert.deepEqual(result.reappliedDeletionRecordIds, ["g1-deleted"]);
  assert.deepEqual(result.providedArtifactIds, ["g1-artifact"]);
  assert.deepEqual(events, ["delete:g1-deleted", "provide:g1-artifact"]);
});

test("automatic restore is rejected and external preparation requires exact approval", async () => {
  const generation = createGeneration("g1", "2026-09-07T00:00:00.000Z");
  await assert.rejects(
    () =>
      reapplyBackupDeletionRecords({
        generation,
        manual: false,
        port: {
          deleteArtifact: () => undefined,
          provideArtifact: () => undefined,
        },
      }),
    (error: unknown) =>
      error instanceof Error &&
      "code" in error &&
      error.code === BACKUP_RETENTION_MANUAL_RESTORE_REQUIRED_CODE,
  );

  const key = { key: new Uint8Array(32).fill(1), version: "backup-v1" };
  const artifactKey = {
    key: new Uint8Array(32).fill(2),
    version: "artifact-v1",
  };
  assert.throws(
    () =>
      prepareBackupExternalTransfer({
        generation,
        artifactKey,
        backupKey: key,
        approval: {
          approved: false,
          destinationProvider: BACKUP_DESTINATION.provider,
          destinationRegion: BACKUP_DESTINATION.region,
          destinationStorageClass: BACKUP_DESTINATION.storageClass,
          dataScope: BACKUP_EXTERNAL_DATA_SCOPE,
          feeAcknowledged: false,
          sideEffectsAcknowledged: false,
        },
      }),
    (error: unknown) =>
      error instanceof BackupGenerationError &&
      error.code === BACKUP_GENERATION_EXTERNAL_WRITE_NOT_APPROVED_CODE,
  );

  const transfer = prepareBackupExternalTransfer({
    generation,
    artifactKey,
    backupKey: key,
    approval: {
      approved: true,
      destinationProvider: BACKUP_DESTINATION.provider,
      destinationRegion: BACKUP_DESTINATION.region,
      destinationStorageClass: BACKUP_DESTINATION.storageClass,
      dataScope: BACKUP_EXTERNAL_DATA_SCOPE,
      feeAcknowledged: true,
      sideEffectsAcknowledged: true,
    },
  });
  assert.equal(transfer.destination.region, "ap-northeast-1");
  assert.equal(transfer.encryptedPayload.algorithm, "AES-256-GCM");
});

test("daily cadence and payload checksum are explicit", () => {
  assert.equal(
    isDailyBackupDue(
      new Date("2026-09-08T00:00:00.000Z"),
      new Date("2026-09-07T00:00:00.000Z"),
    ),
    true,
  );
  assert.equal(
    isDailyBackupDue(
      new Date("2026-09-07T12:00:00.000Z"),
      new Date("2026-09-07T00:00:00.000Z"),
    ),
    false,
  );
  assert.match(
    calculateBackupPayloadChecksum("synthetic db dump"),
    /^sha256:[0-9a-f]{64}$/u,
  );
});

test("retention deletion failure never rewrites the retained generations", async () => {
  const generations = [
    createGeneration("g1", "2026-09-01T00:00:00.000Z"),
    createGeneration("g2", "2026-09-02T00:00:00.000Z"),
    createGeneration("g3", "2026-09-03T00:00:00.000Z"),
    createGeneration("g4", "2026-09-04T00:00:00.000Z"),
  ];
  const result = await executeBackupRetention({
    generations,
    outcome: "SUCCEEDED",
    deleteGeneration: async () => {
      throw new Error("synthetic delete failure");
    },
  });

  assert.equal(result.status, "FAILED");
  assert.equal(result.failureCode, BACKUP_RETENTION_GENERATION_DELETE_FAILED_CODE);
  assert.deepEqual(result.deletedGenerationIds, []);
  assert.deepEqual(
    result.plan.retainedGenerations.map((generation) => generation.backupGenerationId),
    ["g4", "g3", "g2"],
  );
});
