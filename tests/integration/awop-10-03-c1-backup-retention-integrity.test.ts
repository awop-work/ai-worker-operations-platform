import assert from "node:assert/strict";
import { test } from "node:test";

import {
  prepareBackupGeneration,
  type BackupGenerationInput,
  type PreparedBackupGeneration,
} from "@/src/control-server/backup/backup-generation.js";
import {
  runDailyBackupRetention,
  type BackupRetentionGeneration,
} from "@/src/control-server/backup/backup-retention.js";
import { createProjectContext } from "@/src/control-server/persistence/project-context.js";

const projectContext = createProjectContext("project-integration");

function digest(letter: string): string {
  return `sha256:${letter.repeat(64)}`;
}

function generation(id: string, capturedAt: string): PreparedBackupGeneration {
  const input: BackupGenerationInput = {
    projectContext,
    backupGenerationId: id,
    restoreGeneration: 1,
    consistencyPoint: `cp-${id}`,
    targetVersion: `version-${id}`,
    capturedAt: new Date(capturedAt),
    dbSnapshot: {
      projectId: "project-integration",
      snapshotId: `${id}-db`,
      checksum: digest("a"),
      version: `version-${id}`,
      consistencyPoint: `cp-${id}`,
    },
    artifacts: [
      {
        artifactId: `${id}-artifact`,
        artifactKind: "STRUCTURED",
        contentDigest: digest("b"),
        byteSize: 1,
        bodyState: "ATTACHED",
        version: 1,
        createdAt: new Date(capturedAt),
        consistencyPoint: `cp-${id}`,
        targetVersion: `version-${id}`,
      },
    ],
  };
  return prepareBackupGeneration(input);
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
    generation("g1", "2026-09-01T00:00:00.000Z"),
    generation("g2", "2026-09-02T00:00:00.000Z"),
    generation("g3", "2026-09-03T00:00:00.000Z"),
  ]);
  const result = await runDailyBackupRetention({
    now: new Date("2026-09-04T00:00:00.000Z"),
    lastAttemptAt: new Date("2026-09-03T00:00:00.000Z"),
    existingGenerations: store.generations,
    createGeneration: async () => {
      const created = generation("g4", "2026-09-04T00:00:00.000Z");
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
    generation("g1", "2026-09-01T00:00:00.000Z"),
    generation("g2", "2026-09-02T00:00:00.000Z"),
    generation("g3", "2026-09-03T00:00:00.000Z"),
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
