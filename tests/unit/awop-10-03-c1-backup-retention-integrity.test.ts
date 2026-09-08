import assert from "node:assert/strict";
import { test } from "node:test";

import {
  createBackupCapturePort,
} from "@/src/control-server/backup/backup-capture.js";
import {
  BACKUP_DESTINATION,
  BACKUP_EXTERNAL_DATA_SCOPE,
  BACKUP_GENERATION_EXTERNAL_WRITE_NOT_APPROVED_CODE,
  BACKUP_GENERATION_INVARIANT_VIOLATION_CODE,
  BackupGenerationError,
  decryptBackupPayload,
  deserializeBackupGeneration,
  captureAndPrepareBackupGeneration,
  prepareBackupGeneration,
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

async function createGeneration(
  id: string,
  capturedAt: string,
): Promise<PreparedBackupGeneration> {
  return capturedGeneration(id, capturedAt);
}

function generationWithRecordDates(
  generation: PreparedBackupGeneration,
): BackupRetentionGeneration {
  return generation;
}

async function capturedGeneration(
  id: string,
  capturedAt: string,
): Promise<PreparedBackupGeneration> {
  const consistencyPoint = `cp-${id}`;
  const targetVersion = `version-${id}`;
  return captureAndPrepareBackupGeneration({
    projectContext,
    backupGenerationId: id,
    restoreGeneration: 1,
    consistencyPoint,
    targetVersion,
    capturedAt: new Date(capturedAt),
    capturePort: createBackupCapturePort({
      database: {
        capture: async () => ({
          projectId: "project-a",
          snapshotId: `${id}-db`,
          checksum: digest("a"),
          byteSize: 999,
          version: targetVersion,
          consistencyPoint,
          complete: true,
          bytes: new Uint8Array([1, 2, 3]),
        }),
      },
      artifacts: {
        capture: async () => [
          {
            artifactId: `${id}-artifact`,
            projectId: "project-a",
            artifactKind: "STRUCTURED",
            contentDigest: digest("b"),
            byteSize: 999,
            bodyState: "ATTACHED",
            version: 1,
            createdAt: new Date(capturedAt),
            body: new Uint8Array([4, 5, 6, 7]),
            restoreGeneration: 1,
            consistencyPoint,
            targetVersion,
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
            body: null,
            restoreGeneration: 1,
            consistencyPoint,
            targetVersion,
          },
        ],
      },
    }),
  });
}

function syntheticGeneration(
  id: string,
  capturedAt: string,
): PreparedBackupGeneration {
  const consistencyPoint = `cp-${id}`;
  const targetVersion = `version-${id}`;
  return prepareBackupGeneration({
    projectContext,
    backupGenerationId: id,
    restoreGeneration: 1,
    consistencyPoint,
    targetVersion,
    capturedAt: new Date(capturedAt),
    capture: {
      projectId: "project-a",
      restoreGeneration: 1,
      consistencyPoint,
      targetVersion,
      dbSnapshot: {
        projectId: "project-a",
        snapshotId: `${id}-db`,
        checksum: digest("a"),
        byteSize: 999,
        version: targetVersion,
        consistencyPoint,
        complete: true,
        bytes: new Uint8Array([1, 2, 3]),
      },
      artifacts: [
        {
          artifactId: `${id}-artifact`,
          projectId: "project-a",
          artifactKind: "STRUCTURED",
          contentDigest: digest("b"),
          byteSize: 999,
          bodyState: "ATTACHED",
          version: 1,
          createdAt: new Date(capturedAt),
          body: new Uint8Array([4, 5, 6, 7]),
          restoreGeneration: 1,
          consistencyPoint,
          targetVersion,
        },
      ],
    },
  });
}

function observedArtifacts(generation: PreparedBackupGeneration) {
  return generation.artifactPayloads.map((artifact) => ({
    artifactId: artifact.artifactId,
    contentDigest: artifact.checksum,
    byteSize: artifact.byteSize,
    body: new Uint8Array(artifact.body),
  }));
}

test("retains the latest three successes and deletes only older successes", async () => {
  const generations = [
    await createGeneration("g1", "2026-09-01T00:00:00.000Z"),
    await createGeneration("g2", "2026-09-02T00:00:00.000Z"),
    await createGeneration("g3", "2026-09-03T00:00:00.000Z"),
    await createGeneration("g4", "2026-09-04T00:00:00.000Z"),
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
  const existing = [await createGeneration("g1", "2026-09-07T00:00:00.000Z")];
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

test("a synthetic fourth generation does not trigger deletion of the oldest capture", async () => {
  const existing = [
    await createGeneration("g1", "2026-09-01T00:00:00.000Z"),
    await createGeneration("g2", "2026-09-02T00:00:00.000Z"),
    await createGeneration("g3", "2026-09-03T00:00:00.000Z"),
  ];
  const synthetic = syntheticGeneration("g4", "2026-09-04T00:00:00.000Z");
  assert.equal(synthetic.status, "SUCCEEDED");
  assert.equal(synthetic.verificationResult, "PASSED");
  assert.equal(synthetic.captureBoundary, "LEGACY_SYNTHETIC");

  let deleteCalls = 0;
  const result = await runDailyBackupRetention({
    now: new Date("2026-09-04T00:00:00.000Z"),
    lastAttemptAt: new Date("2026-09-03T00:00:00.000Z"),
    existingGenerations: existing,
    createGeneration: async () => synthetic,
    deleteGeneration: async () => {
      deleteCalls += 1;
    },
  });

  assert.equal(result.status, "FAILED");
  assert.equal(result.reason, "BACKUP_GENERATION_FAILED");
  assert.equal(deleteCalls, 0);
  assert.deepEqual(
    result.plan?.successfulGenerations.map(
      (generation) => generation.backupGenerationId,
    ),
    ["g3", "g2", "g1"],
  );
  assert.deepEqual(result.plan?.deletionCandidates, []);
});

test("integrity verification detects a missing artifact and a changed DB dump checksum", async () => {
  const generation = await createGeneration("g1", "2026-09-07T00:00:00.000Z");
  const result = verifyBackupIntegrity({
    generation,
    dbSnapshot: {
      snapshotId: generation.dbSnapshotId,
      bytes: new Uint8Array([1, 2, 4]),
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
  const generation = await createGeneration("g1", "2026-09-07T00:00:00.000Z");
  const result = await inspectBackupGenerations({
    generations: [generation],
    loadObservation: async () => ({
      dbSnapshot: {
        snapshotId: generation.dbSnapshotId,
        bytes: new Uint8Array([1, 2, 3]),
        complete: true,
      },
      artifacts: observedArtifacts(generation).map((artifact) => ({
        artifactId: artifact.artifactId,
        body: new Uint8Array([4, 5, 7]),
      })),
    }),
  });

  assert.equal(result.passed, false);
  assert.deepEqual(result.failedGenerationIds, ["g1"]);
  assert.equal(result.results[0]?.issues[0]?.code, "ARTIFACT_CHECKSUM_MISMATCH");
});

test("deletion records are replayed before any artifact is provided", async () => {
  const generation = await createGeneration("g1", "2026-09-07T00:00:00.000Z");
  const events: string[] = [];
  const result = await reapplyBackupDeletionRecords({
    generation,
    manual: true,
    projectContext,
    port: {
      restoreDatabase: async (snapshot) => {
        events.push(`restore:${snapshot.snapshotId}`);
      },
      deleteArtifact: async (record) => {
        events.push(`delete:${record.artifactId}`);
      },
      provideArtifact: async (entry, body) => {
        events.push(`provide:${entry.artifactId}:${body[0]}`);
      },
    },
  });

  assert.deepEqual(result.reappliedDeletionRecordIds, ["g1-deleted"]);
  assert.deepEqual(result.providedArtifactIds, ["g1-artifact"]);
  assert.deepEqual(events, [
    "restore:g1-db",
    "delete:g1-deleted",
    "provide:g1-artifact:4",
  ]);
});

test("restore failures stop before Artifact provision and reject a wrong project", async () => {
  const generation = await createGeneration("g1", "2026-09-07T00:00:00.000Z");
  let databaseCalls = 0;
  let databaseFailureDeletionCalls = 0;
  let databaseFailureProvideCalls = 0;
  await assert.rejects(
    () =>
      reapplyBackupDeletionRecords({
        generation,
        manual: true,
        projectContext,
        port: {
          restoreDatabase: async () => {
            databaseCalls += 1;
            throw new Error("database restore failed");
          },
          deleteArtifact: () => {
            databaseFailureDeletionCalls += 1;
          },
          provideArtifact: () => {
            databaseFailureProvideCalls += 1;
          },
        },
      }),
    (error: unknown) =>
      error instanceof Error &&
      "code" in error &&
      error.code === "BACKUP_RETENTION_DELETION_REPLAY_FAILED",
  );
  assert.equal(databaseCalls, 1);
  assert.equal(databaseFailureDeletionCalls, 0);
  assert.equal(databaseFailureProvideCalls, 0);

  let deleteCalls = 0;
  let provideCalls = 0;
  await assert.rejects(
    () =>
      reapplyBackupDeletionRecords({
        generation,
        manual: true,
        projectContext,
        port: {
          restoreDatabase: () => undefined,
          deleteArtifact: async () => {
            deleteCalls += 1;
            throw new Error("delete failed");
          },
          provideArtifact: () => {
            provideCalls += 1;
          },
        },
      }),
    (error: unknown) =>
      error instanceof Error &&
      "code" in error &&
      error.code === "BACKUP_RETENTION_DELETION_REPLAY_FAILED",
  );
  assert.equal(deleteCalls, 1);
  assert.equal(provideCalls, 0);

  await assert.rejects(
    () =>
      reapplyBackupDeletionRecords({
        generation,
        manual: true,
        projectContext: createProjectContext("project-b"),
        port: {
          restoreDatabase: () => undefined,
          deleteArtifact: () => undefined,
          provideArtifact: () => undefined,
        },
      }),
    (error: unknown) =>
      error instanceof Error &&
      "code" in error &&
      error.code === "BACKUP_RETENTION_INTEGRITY_FAILED",
  );
});

test("automatic restore is rejected and external preparation requires exact approval", async () => {
  const generation = await capturedGeneration("external", "2026-09-07T00:00:00.000Z");
  await assert.rejects(
    () =>
      reapplyBackupDeletionRecords({
        generation,
        manual: false,
        projectContext,
        port: {
          restoreDatabase: () => undefined,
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

  assert.throws(
    () =>
      prepareBackupExternalTransfer({
        generation,
        artifactKey,
        backupKey: key,
        approval: {
          approved: true,
          destinationProvider: BACKUP_DESTINATION.provider,
          destinationRegion: BACKUP_DESTINATION.region,
          destinationStorageClass: BACKUP_DESTINATION.storageClass,
          dataScope: "DB_SNAPSHOT_ARTIFACT_MANIFEST_CHECKSUM_AND_DELETION_RECORDS",
          feeAcknowledged: true,
          sideEffectsAcknowledged: true,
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
  assert.equal(transfer.dataScope, BACKUP_EXTERNAL_DATA_SCOPE);
  assert.equal(transfer.encryptedPayload.algorithm, "AES-256-GCM");

  const serialized = decryptBackupPayload(transfer.encryptedPayload, key);
  const decoded = deserializeBackupGeneration(serialized);
  assert.deepEqual(decoded.dbSnapshotPayload?.bytes, new Uint8Array([1, 2, 3]));
  assert.deepEqual(decoded.artifactPayloads[0]?.body, new Uint8Array([4, 5, 6, 7]));

  const tampered = JSON.parse(Buffer.from(serialized).toString("utf8")) as {
    artifactPayloads: Array<Record<string, unknown>>;
  };
  const firstPayload = tampered.artifactPayloads[0];
  assert.ok(firstPayload);
  firstPayload.bodyBase64 = Buffer.from([4, 5, 9, 7]).toString("base64");
  assert.throws(
    () =>
      deserializeBackupGeneration(
        new Uint8Array(Buffer.from(JSON.stringify(tampered), "utf8")),
      ),
    (error: unknown) =>
      error instanceof BackupGenerationError &&
      error.code === BACKUP_GENERATION_INVARIANT_VIOLATION_CODE,
  );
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
    await createGeneration("g1", "2026-09-01T00:00:00.000Z"),
    await createGeneration("g2", "2026-09-02T00:00:00.000Z"),
    await createGeneration("g3", "2026-09-03T00:00:00.000Z"),
    await createGeneration("g4", "2026-09-04T00:00:00.000Z"),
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
