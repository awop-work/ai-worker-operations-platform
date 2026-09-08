import assert from "node:assert/strict";
import { test } from "node:test";

import {
  captureAndPrepareBackupGeneration,
  prepareBackupGeneration,
  type PreparedBackupGeneration,
} from "@/src/control-server/backup/backup-generation.js";
import { createBackupCapturePort } from "@/src/control-server/backup/backup-capture.js";
import {
  reapplyBackupDeletionRecords,
  runDailyBackupRetention,
  type BackupRetentionGeneration,
} from "@/src/control-server/backup/backup-retention.js";
import { createProjectContext } from "@/src/control-server/persistence/project-context.js";

const projectContext = createProjectContext("project-integration");

function digest(letter: string): string {
  return `sha256:${letter.repeat(64)}`;
}

async function generation(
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
          projectId: "project-integration",
          snapshotId: `${id}-db`,
          checksum: digest("a"),
          byteSize: 999,
          version: targetVersion,
          consistencyPoint,
          complete: true,
          bytes: new Uint8Array([9, 8, 7]),
        }),
      },
      artifacts: {
        capture: async () => [
          {
            artifactId: `${id}-artifact`,
            projectId: "project-integration",
            artifactKind: "STRUCTURED",
            contentDigest: digest("b"),
            byteSize: 1,
            bodyState: "ATTACHED",
            version: 1,
            createdAt: new Date(capturedAt),
            body: new Uint8Array([4, 5, 6]),
            restoreGeneration: 1,
            consistencyPoint,
            targetVersion,
          },
          {
            artifactId: `${id}-deleted`,
            projectId: "project-integration",
            artifactKind: "STRUCTURED",
            contentDigest: digest("c"),
            byteSize: 1,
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
      projectId: "project-integration",
      restoreGeneration: 1,
      consistencyPoint,
      targetVersion,
      dbSnapshot: {
        projectId: "project-integration",
        snapshotId: `${id}-db`,
        checksum: digest("a"),
        byteSize: 999,
        version: targetVersion,
        consistencyPoint,
        complete: true,
        bytes: new Uint8Array([9, 8, 7]),
      },
      artifacts: [
        {
          artifactId: `${id}-artifact`,
          projectId: "project-integration",
          artifactKind: "STRUCTURED",
          contentDigest: digest("b"),
          byteSize: 1,
          bodyState: "ATTACHED",
          version: 1,
          createdAt: new Date(capturedAt),
          body: new Uint8Array([4, 5, 6]),
          restoreGeneration: 1,
          consistencyPoint,
          targetVersion,
        },
      ],
    },
  });
}

class MemoryRetentionStore {
  readonly generations: BackupRetentionGeneration[];
  readonly deletedIds: string[] = [];

  constructor(generations: readonly BackupRetentionGeneration[]) {
    this.generations = [...generations];
  }

  async deleteGeneration(generationToDelete: BackupRetentionGeneration): Promise<void> {
    const index = this.generations.findIndex(
      (candidate) =>
        candidate.backupGenerationId === generationToDelete.backupGenerationId,
    );
    assert.notEqual(index, -1);
    this.generations.splice(index, 1);
    this.deletedIds.push(generationToDelete.backupGenerationId);
  }
}

test("integration fixture deletes the oldest generation only after the fourth success", async () => {
  const store = new MemoryRetentionStore([
    await generation("g1", "2026-09-01T00:00:00.000Z"),
    await generation("g2", "2026-09-02T00:00:00.000Z"),
    await generation("g3", "2026-09-03T00:00:00.000Z"),
  ]);
  const result = await runDailyBackupRetention({
    now: new Date("2026-09-04T00:00:00.000Z"),
    lastAttemptAt: new Date("2026-09-03T00:00:00.000Z"),
    existingGenerations: store.generations,
    createGeneration: async () => {
      const created = await generation("g4", "2026-09-04T00:00:00.000Z");
      store.generations.push(created);
      return created;
    },
    deleteGeneration: (candidate) => store.deleteGeneration(candidate),
  });

  assert.equal(result.status, "SUCCEEDED");
  assert.deepEqual(store.deletedIds, ["g1"]);
  assert.deepEqual(
    store.generations.map((candidate) => candidate.backupGenerationId),
    ["g2", "g3", "g4"],
  );
  assert.deepEqual(
    result.plan?.retainedGenerations.map(
      (candidate) => candidate.backupGenerationId,
    ),
    ["g4", "g3", "g2"],
  );
});

test("integration fixture keeps all prior generations when generation creation fails", async () => {
  const store = new MemoryRetentionStore([
    await generation("g1", "2026-09-01T00:00:00.000Z"),
    await generation("g2", "2026-09-02T00:00:00.000Z"),
    await generation("g3", "2026-09-03T00:00:00.000Z"),
  ]);
  const result = await runDailyBackupRetention({
    now: new Date("2026-09-04T00:00:00.000Z"),
    lastAttemptAt: new Date("2026-09-03T00:00:00.000Z"),
    existingGenerations: store.generations,
    createGeneration: async () => {
      throw new Error("synthetic generation failure");
    },
    deleteGeneration: (candidate) => store.deleteGeneration(candidate),
  });

  assert.equal(result.status, "FAILED");
  assert.equal(result.reason, "BACKUP_GENERATION_FAILED");
  assert.deepEqual(store.deletedIds, []);
  assert.deepEqual(
    store.generations.map((candidate) => candidate.backupGenerationId),
    ["g1", "g2", "g3"],
  );
});

test("integration fixture excludes a synthetic fourth generation from retention deletion", async () => {
  const store = new MemoryRetentionStore([
    await generation("g1", "2026-09-01T00:00:00.000Z"),
    await generation("g2", "2026-09-02T00:00:00.000Z"),
    await generation("g3", "2026-09-03T00:00:00.000Z"),
  ]);
  const synthetic = syntheticGeneration("g4", "2026-09-04T00:00:00.000Z");
  assert.equal(synthetic.status, "SUCCEEDED");
  assert.equal(synthetic.verificationResult, "PASSED");
  assert.equal(synthetic.captureBoundary, "LEGACY_SYNTHETIC");

  const result = await runDailyBackupRetention({
    now: new Date("2026-09-04T00:00:00.000Z"),
    lastAttemptAt: new Date("2026-09-03T00:00:00.000Z"),
    existingGenerations: store.generations,
    createGeneration: async () => synthetic,
    deleteGeneration: (candidate) => store.deleteGeneration(candidate),
  });

  assert.equal(result.status, "FAILED");
  assert.equal(result.reason, "BACKUP_GENERATION_FAILED");
  assert.deepEqual(store.deletedIds, []);
  assert.deepEqual(
    store.generations.map((candidate) => candidate.backupGenerationId),
    ["g1", "g2", "g3"],
  );
  assert.deepEqual(
    result.plan?.deletionCandidates.map(
      (candidate) => candidate.backupGenerationId,
    ),
    [],
  );
});

test("manual restore applies DB, deletion records, and real Artifact bytes in order", async () => {
  const source = await generation("restore", "2026-09-08T00:00:00.000Z");
  const events: string[] = [];
  const restoredDatabase: Uint8Array[] = [];
  const providedBodies: Uint8Array[] = [];

  const result = await reapplyBackupDeletionRecords({
    generation: source,
    projectContext,
    manual: true,
    restoreGeneration: 1,
    port: {
      restoreDatabase: async (snapshot) => {
        events.push("database");
        restoredDatabase.push(new Uint8Array(snapshot.bytes));
      },
      deleteArtifact: async (record) => {
        events.push(`delete:${record.artifactId}`);
      },
      provideArtifact: async (entry, body) => {
        events.push(`provide:${entry.artifactId}`);
        providedBodies.push(new Uint8Array(body));
      },
    },
  });

  assert.deepEqual(events, [
    "database",
    "delete:restore-deleted",
    "provide:restore-artifact",
  ]);
  assert.deepEqual(restoredDatabase, [new Uint8Array([9, 8, 7])]);
  assert.deepEqual(providedBodies, [new Uint8Array([4, 5, 6])]);
  assert.equal(result.status, "SUCCEEDED");
});
