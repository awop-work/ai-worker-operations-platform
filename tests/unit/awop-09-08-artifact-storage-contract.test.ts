import assert from "node:assert/strict";
import { test } from "node:test";
import type { Prisma } from "@prisma/client";

import {
  ARTIFACT_BODY_ENCRYPTION_ALGORITHM,
  ARTIFACT_REPOSITORY_PROJECT_SCOPE_VIOLATION_CODE,
  ARTIFACT_REPOSITORY_QUOTA_EXCEEDED_CODE,
  ARTIFACT_REPOSITORY_RETENTION_NOT_ELIGIBLE_CODE,
  ARTIFACT_REPOSITORY_RETRY_NOT_READY_CODE,
  ArtifactRepository,
  ArtifactRepositoryError,
  createTransactionBoundArtifactRepository,
  type ArtifactEncryptedBody,
  type ArtifactEncryptionKey,
  type ArtifactRepositoryOptions,
  type ArtifactVolume,
} from "@/src/control-server/persistence/artifact-repository.js";
import { createProjectContext } from "@/src/control-server/persistence/project-context.js";

type MetadataRow = {
  artifactId: string;
  projectId: string;
  taskId: string;
  executionId: string | null;
  artifactKind: string;
  contentDigest: string;
  mediaType: string;
  byteSize: bigint;
  scanStatus: string;
  publicationScope: string;
  bodyState: string;
  createdByUserId: string | null;
  restoreGeneration: bigint;
  version: number;
  createdAt: Date;
  updatedAt: Date;
  publishedAt: Date | null;
};

class MemoryVolume implements ArtifactVolume {
  readonly bodies = new Map<string, ArtifactEncryptedBody>();
  failDelete = false;

  async put(artifactId: string, body: ArtifactEncryptedBody): Promise<void> {
    if (this.bodies.has(artifactId)) throw new Error("duplicate body");
    this.bodies.set(artifactId, body);
  }

  async read(artifactId: string): Promise<ArtifactEncryptedBody | null> {
    return this.bodies.get(artifactId) ?? null;
  }

  async delete(artifactId: string): Promise<void> {
    if (this.failDelete) throw new Error("volume delete failed");
    this.bodies.delete(artifactId);
  }
}

class FakeArtifactDatabase {
  readonly projects = new Set<string>(["project-a", "project-b"]);
  readonly tasks = new Map<string, { projectId: string; taskId: string }>([
    ["project-a/task-a", { projectId: "project-a", taskId: "task-a" }],
    ["project-b/task-b", { projectId: "project-b", taskId: "task-b" }],
  ]);
  readonly rows = new Map<string, MetadataRow>();

  readonly transaction = {
    project: {
      findUnique: async ({ where }: { where: { projectId: string } }) =>
        this.projects.has(where.projectId)
          ? { projectId: where.projectId }
          : null,
    },
    task: {
      findUnique: async ({ where }: { where: { projectId_taskId: { projectId: string; taskId: string } } }) =>
        this.tasks.get(
          `${where.projectId_taskId.projectId}/${where.projectId_taskId.taskId}`,
        ) ?? null,
    },
    execution: {
      findUnique: async () => null,
    },
    artifactMetadata: {
      aggregate: async ({ where }: { where: { projectId: string } }) => {
        let total = 0n;
        for (const row of this.rows.values()) {
          if (row.projectId === where.projectId && row.bodyState !== "DELETED") {
            total += row.byteSize;
          }
        }
        return { _sum: { byteSize: total === 0n ? null : total } };
      },
      create: async ({ data }: { data: Record<string, unknown> }) => {
        const now = data.createdAt as Date;
        const row: MetadataRow = {
          artifactId: data.artifactId as string,
          projectId: data.projectId as string,
          taskId: data.taskId as string,
          executionId: (data.executionId as string | null | undefined) ?? null,
          artifactKind: data.artifactKind as string,
          contentDigest: data.contentDigest as string,
          mediaType: data.mediaType as string,
          byteSize: data.byteSize as bigint,
          scanStatus: data.scanStatus as string,
          publicationScope: data.publicationScope as string,
          bodyState: data.bodyState as string,
          createdByUserId: (data.createdByUserId as string | null | undefined) ?? null,
          restoreGeneration: data.restoreGeneration as bigint,
          version: 0,
          createdAt: new Date(now.getTime()),
          updatedAt: new Date(now.getTime()),
          publishedAt: (data.publishedAt as Date | null | undefined) ?? null,
        };
        this.rows.set(`${row.projectId}/${row.artifactId}`, row);
        return row;
      },
      findUnique: async ({ where }: { where: { projectId_artifactId: { projectId: string; artifactId: string } } }) =>
        this.rows.get(
          `${where.projectId_artifactId.projectId}/${where.projectId_artifactId.artifactId}`,
        ) ?? null,
      update: async ({ where, data }: { where: { projectId_artifactId: { projectId: string; artifactId: string } }; data: Record<string, unknown> }) => {
        const key = `${where.projectId_artifactId.projectId}/${where.projectId_artifactId.artifactId}`;
        const row = this.rows.get(key);
        if (row === undefined) throw new Error("missing metadata");
        row.bodyState = data.bodyState as string;
        row.version += 1;
        row.updatedAt = data.updatedAt as Date;
        return row;
      },
    },
  } as unknown as Prisma.TransactionClient;
}

const artifactKey: ArtifactEncryptionKey = {
  key: new Uint8Array(32).fill(7),
  version: "artifact-v1",
};
const backupKey: ArtifactEncryptionKey = {
  key: new Uint8Array(32).fill(8),
  version: "backup-v1",
};

function makeRepository(
  database: FakeArtifactDatabase,
  volume = new MemoryVolume(),
  now = () => new Date("2026-09-01T00:00:00.000Z"),
): { repository: ArtifactRepository; volume: MemoryVolume; setNow: (value: Date) => void } {
  let currentNow = now();
  const options: ArtifactRepositoryOptions = {
    volume,
    artifactKey,
    backupKey,
    now: () => new Date(currentNow.getTime()),
  };
  return {
    repository: createTransactionBoundArtifactRepository(
      database.transaction,
      options,
    ),
    volume,
    setNow: (value) => {
      currentNow = new Date(value.getTime());
    },
  };
}

function createInput(projectId = "project-a", artifactId = "artifact-a") {
  return {
    projectContext: createProjectContext(projectId),
    artifactId,
    taskId: projectId === "project-a" ? "task-a" : "task-b",
    artifactKind: "SCREENSHOT",
    mediaType: "image/png",
    body: Uint8Array.from([1, 2, 3, 4]),
    scanStatus: "PASSED",
    publicationScope: "PROJECT_READERS",
    createdByUserId: "user-a",
    restoreGeneration: 0,
    createdAt: new Date("2026-07-01T00:00:00.000Z"),
  };
}

test("C0 separates encrypted body storage from scoped Artifact Metadata", async () => {
  const database = new FakeArtifactDatabase();
  const { repository, volume } = makeRepository(database);
  const created = await repository.create(createInput());

  assert.equal(created.metadata.projectId, "project-a");
  assert.equal(created.metadata.taskId, "task-a");
  assert.equal(created.metadata.bodyState, "ATTACHED");
  assert.deepEqual(created.body, Uint8Array.from([1, 2, 3, 4]));
  const encrypted = volume.bodies.get("artifact-a");
  assert.ok(encrypted);
  assert.equal(encrypted.algorithm, ARTIFACT_BODY_ENCRYPTION_ALGORITHM);
  assert.notDeepEqual(encrypted.ciphertext, Uint8Array.from([1, 2, 3, 4]));
  assert.notEqual(encrypted.iv.byteLength, 0);

  const read = await repository.read({
    projectContext: createProjectContext("project-a"),
    artifactId: "artifact-a",
  });
  assert.deepEqual(read, created);
  assert.equal(database.rows.size, 1);
});

test("C0 rejects Task/project mismatch and prevents a foreign read", async () => {
  const database = new FakeArtifactDatabase();
  const { repository } = makeRepository(database);

  await assert.rejects(
    repository.create({
      ...createInput("project-a", "artifact-cross"),
      taskId: "task-b",
    }),
    (error: unknown) =>
      error instanceof ArtifactRepositoryError &&
      error.code === ARTIFACT_REPOSITORY_PROJECT_SCOPE_VIOLATION_CODE &&
      error.field === "taskId",
  );
  assert.equal(database.rows.has("project-a/artifact-cross"), false);
  assert.equal(
    await repository.read({
      projectContext: createProjectContext("project-b"),
      artifactId: "artifact-a",
    }),
    null,
  );
});

test("C0 rejects the Project quota without deleting existing bodies", async () => {
  const database = new FakeArtifactDatabase();
  const { repository, volume } = makeRepository(database);
  database.rows.set("project-a/existing", {
    ...((await repository.create(createInput("project-a", "seed"))).metadata as unknown as MetadataRow),
    artifactId: "existing",
    byteSize: 1_073_741_820n,
  });
  const beforeBodies = volume.bodies.size;

  await assert.rejects(
    repository.create(createInput("project-a", "quota-fail")),
    (error: unknown) =>
      error instanceof ArtifactRepositoryError &&
      error.code === ARTIFACT_REPOSITORY_QUOTA_EXCEEDED_CODE,
  );
  assert.equal(volume.bodies.size, beforeBodies);
  assert.equal(database.rows.has("project-a/quota-fail"), false);
});

test("C0 exposes B-04 retention and retry boundaries without auto-deleting", async () => {
  const database = new FakeArtifactDatabase();
  const { repository, volume, setNow } = makeRepository(database);
  await repository.create(createInput());
  setNow(new Date("2026-08-30T00:00:00.000Z"));

  const plan = await repository.planDeletion({
    projectContext: createProjectContext("project-a"),
    artifactId: "artifact-a",
    lifecycleState: "ATTACHED",
    referenceReleasedAt: new Date("2026-07-01T00:00:00.000Z"),
    taskTerminal: true,
    hasActiveReference: false,
  });
  assert.equal(plan?.lifecycleState, "PENDING_DELETION");
  assert.equal(plan?.audit?.eventKind, "ARTIFACT_DELETION_PLANNED");
  assert.equal(volume.bodies.size, 1);
  assert.equal(database.rows.get("project-a/artifact-a")?.bodyState, "ATTACHED");

  await assert.rejects(
    repository.deleteBody({
      projectContext: createProjectContext("project-a"),
      artifactId: "artifact-a",
      lifecycleState: "PENDING_DELETION",
      referenceReleasedAt: new Date("2026-07-01T00:00:00.000Z"),
      taskTerminal: true,
      hasActiveReference: false,
    }),
    (error: unknown) =>
      error instanceof ArtifactRepositoryError &&
      error.code === ARTIFACT_REPOSITORY_RETENTION_NOT_ELIGIBLE_CODE,
  );

  setNow(new Date("2026-10-01T00:00:00.000Z"));
  const deleted = await repository.deleteBody({
    projectContext: createProjectContext("project-a"),
    artifactId: "artifact-a",
    lifecycleState: "PENDING_DELETION",
    referenceReleasedAt: new Date("2026-07-01T00:00:00.000Z"),
    taskTerminal: true,
    hasActiveReference: false,
    deletionReason: "RETENTION_EXPIRED",
  });
  assert.equal(deleted?.lifecycleState, "DELETED");
  assert.equal(deleted?.audit?.eventKind, "ARTIFACT_DELETION_SUCCEEDED");
  assert.equal(deleted?.audit?.safeMetadata.bodyState, "DELETED");
  assert.equal(volume.bodies.size, 0);
  assert.equal(database.rows.get("project-a/artifact-a")?.bodyState, "DELETED");
});

test("C0 refuses to construct a repository with one key for Artifact and Backup", () => {
  const database = new FakeArtifactDatabase();
  const volume = new MemoryVolume();
  assert.throws(
    () =>
      new ArtifactRepository(database.transaction, {
        volume,
        artifactKey,
        backupKey: artifactKey,
      }, async (operation) => operation(database.transaction)),
    (error: unknown) =>
      error instanceof ArtifactRepositoryError &&
      error.code === "ARTIFACT_REPOSITORY_INVARIANT_VIOLATION",
  );
});

test("C0 retains failed bodies, cancels restored plans, and retries the next day", async () => {
  const database = new FakeArtifactDatabase();
  const volume = new MemoryVolume();
  const { repository, setNow } = makeRepository(database, volume);
  await repository.create(createInput());

  setNow(new Date("2026-08-30T00:00:00.000Z"));
  const plan = await repository.planDeletion({
    projectContext: createProjectContext("project-a"),
    artifactId: "artifact-a",
    lifecycleState: "ATTACHED",
    referenceReleasedAt: new Date("2026-07-01T00:00:00.000Z"),
    taskTerminal: true,
    hasActiveReference: false,
  });
  assert.equal(plan?.lifecycleState, "PENDING_DELETION");

  const canceled = await repository.cancelDeletion({
    projectContext: createProjectContext("project-a"),
    artifactId: "artifact-a",
    lifecycleState: "PENDING_DELETION",
    referenceRestored: true,
  });
  assert.equal(canceled?.lifecycleState, "ATTACHED");
  assert.equal(canceled?.audit?.eventKind, "ARTIFACT_DELETION_CANCELED");
  assert.equal(volume.bodies.size, 1);

  setNow(new Date("2026-10-01T00:00:00.000Z"));
  volume.failDelete = true;
  const failed = await repository.deleteBody({
    projectContext: createProjectContext("project-a"),
    artifactId: "artifact-a",
    lifecycleState: "PENDING_DELETION",
    referenceReleasedAt: new Date("2026-07-01T00:00:00.000Z"),
    taskTerminal: true,
    hasActiveReference: false,
    deletionReason: "RETENTION_EXPIRED",
  });
  assert.equal(failed?.lifecycleState, "DELETE_FAILED");
  assert.equal(failed?.audit?.eventKind, "ARTIFACT_DELETION_FAILED");
  assert.equal(failed?.retryAt?.toISOString(), "2026-10-02T00:00:00.000Z");
  assert.equal(volume.bodies.size, 1);
  assert.equal(database.rows.get("project-a/artifact-a")?.bodyState, "ATTACHED");

  await assert.rejects(
    repository.retryDeletion({
      projectContext: createProjectContext("project-a"),
      artifactId: "artifact-a",
      lifecycleState: "DELETE_FAILED",
      lastAttemptAt: new Date("2026-10-01T00:00:00.000Z"),
      deletionReason: "RETRY_AFTER_FAILURE",
    }),
    (error: unknown) =>
      error instanceof ArtifactRepositoryError &&
      error.code === ARTIFACT_REPOSITORY_RETRY_NOT_READY_CODE,
  );

  setNow(new Date("2026-10-02T00:00:00.000Z"));
  const retried = await repository.retryDeletion({
    projectContext: createProjectContext("project-a"),
    artifactId: "artifact-a",
    lifecycleState: "DELETE_FAILED",
    lastAttemptAt: new Date("2026-10-01T00:00:00.000Z"),
    deletionReason: "RETRY_AFTER_FAILURE",
  });
  assert.equal(retried?.lifecycleState, "PENDING_DELETION");
  assert.equal(retried?.audit?.eventKind, "ARTIFACT_DELETION_RETRIED");

  volume.failDelete = false;
  const deleted = await repository.deleteBody({
    projectContext: createProjectContext("project-a"),
    artifactId: "artifact-a",
    lifecycleState: "PENDING_DELETION",
    referenceReleasedAt: new Date("2026-07-01T00:00:00.000Z"),
    taskTerminal: true,
    hasActiveReference: false,
    deletionReason: "RETENTION_EXPIRED",
  });
  assert.equal(deleted?.lifecycleState, "DELETED");
  assert.equal(volume.bodies.size, 0);
  assert.ok(database.rows.has("project-a/artifact-a"));
});
