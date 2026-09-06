import assert from "node:assert/strict";
import { test } from "node:test";
import type { Prisma } from "@prisma/client";

import {
  ARTIFACT_BODY_ENCRYPTION_ALGORITHM,
  ARTIFACT_REPOSITORY_PROJECT_SCOPE_VIOLATION_CODE,
  ARTIFACT_REPOSITORY_QUOTA_EXCEEDED_CODE,
  ARTIFACT_REPOSITORY_RETENTION_NOT_ELIGIBLE_CODE,
  ARTIFACT_REPOSITORY_RETRY_NOT_READY_CODE,
  ARTIFACT_REPOSITORY_STORE_UNAVAILABLE_CODE,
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
  referenceReleasedAt: Date | null;
  deletionPlannedAt: Date | null;
  lastAttemptAt: Date | null;
  retryAt: Date | null;
  deletedAt: Date | null;
  deletionReason: string | null;
};

class MemoryVolume implements ArtifactVolume {
  readonly bodies = new Map<string, ArtifactEncryptedBody>();
  deleteCalls = 0;
  failDelete = false;
  failDeleteAfterRemovingBody = false;

  async put(artifactId: string, body: ArtifactEncryptedBody): Promise<void> {
    if (this.bodies.has(artifactId)) throw new Error("duplicate body");
    this.bodies.set(artifactId, body);
  }

  async read(artifactId: string): Promise<ArtifactEncryptedBody | null> {
    return this.bodies.get(artifactId) ?? null;
  }

  async delete(artifactId: string): Promise<void> {
    this.deleteCalls += 1;
    if (this.failDelete) throw new Error("volume delete failed");
    this.bodies.delete(artifactId);
    if (this.failDeleteAfterRemovingBody) {
      this.failDeleteAfterRemovingBody = false;
      throw new Error("volume delete acknowledgement failed");
    }
  }
}

class FakeArtifactDatabase {
  readonly projects = new Set<string>(["project-a", "project-b"]);
  readonly tasks = new Map<string, { projectId: string; taskId: string }>([
    ["project-a/task-a", { projectId: "project-a", taskId: "task-a" }],
    ["project-b/task-b", { projectId: "project-b", taskId: "task-b" }],
  ]);
  readonly rows = new Map<string, MetadataRow>();
  failFinalization = false;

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
          referenceReleasedAt:
            (data.referenceReleasedAt as Date | null | undefined) ?? null,
          deletionPlannedAt:
            (data.deletionPlannedAt as Date | null | undefined) ?? null,
          lastAttemptAt: (data.lastAttemptAt as Date | null | undefined) ?? null,
          retryAt: (data.retryAt as Date | null | undefined) ?? null,
          deletedAt: (data.deletedAt as Date | null | undefined) ?? null,
          deletionReason:
            (data.deletionReason as string | null | undefined) ?? null,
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
        if (this.failFinalization && data.bodyState === "DELETED") {
          this.failFinalization = false;
          throw new Error("database finalization failed");
        }
        if (Object.prototype.hasOwnProperty.call(data, "bodyState")) {
          row.bodyState = data.bodyState as string;
        }
        if (Object.prototype.hasOwnProperty.call(data, "referenceReleasedAt")) {
          row.referenceReleasedAt = data.referenceReleasedAt as Date | null;
        }
        if (Object.prototype.hasOwnProperty.call(data, "deletionPlannedAt")) {
          row.deletionPlannedAt = data.deletionPlannedAt as Date | null;
        }
        if (Object.prototype.hasOwnProperty.call(data, "lastAttemptAt")) {
          row.lastAttemptAt = data.lastAttemptAt as Date | null;
        }
        if (Object.prototype.hasOwnProperty.call(data, "retryAt")) {
          row.retryAt = data.retryAt as Date | null;
        }
        if (Object.prototype.hasOwnProperty.call(data, "deletedAt")) {
          row.deletedAt = data.deletedAt as Date | null;
        }
        if (Object.prototype.hasOwnProperty.call(data, "deletionReason")) {
          row.deletionReason = data.deletionReason as string | null;
        }
        if (Object.prototype.hasOwnProperty.call(data, "version")) {
          row.version += 1;
        }
        if (Object.prototype.hasOwnProperty.call(data, "updatedAt")) {
          row.updatedAt = data.updatedAt as Date;
        }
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
  assert.equal(database.rows.get("project-a/artifact-a")?.bodyState, "PENDING_DELETION");
  assert.equal(
    database.rows.get("project-a/artifact-a")?.referenceReleasedAt?.toISOString(),
    "2026-07-01T00:00:00.000Z",
  );
  assert.equal(
    database.rows.get("project-a/artifact-a")?.deletionPlannedAt?.toISOString(),
    "2026-08-30T00:00:00.000Z",
  );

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
  assert.equal(deleted?.audit?.safeMetadata.deletionReason, "RETENTION_EXPIRED");
  assert.equal(deleted?.audit?.safeMetadata.deletedAt, "2026-10-01T00:00:00.000Z");
  assert.equal(volume.bodies.size, 0);
  assert.equal(database.rows.get("project-a/artifact-a")?.bodyState, "DELETED");
});

test("R2 clears an ATTACHED retention start when a reference is restored", async () => {
  const database = new FakeArtifactDatabase();
  const { repository, setNow } = makeRepository(database);
  await repository.create(createInput());

  setNow(new Date("2026-08-01T00:00:00.000Z"));
  const initial = await repository.planDeletion({
    projectContext: createProjectContext("project-a"),
    artifactId: "artifact-a",
    lifecycleState: "ATTACHED",
    referenceReleasedAt: new Date("2026-07-01T00:00:00.000Z"),
    taskTerminal: true,
    hasActiveReference: false,
  });
  assert.equal(initial?.lifecycleState, "ATTACHED");
  assert.equal(
    database.rows.get("project-a/artifact-a")?.referenceReleasedAt?.toISOString(),
    "2026-07-01T00:00:00.000Z",
  );

  const restored = await repository.planDeletion({
    projectContext: createProjectContext("project-a"),
    artifactId: "artifact-a",
    lifecycleState: "ATTACHED",
    referenceReleasedAt: new Date("2026-07-01T00:00:00.000Z"),
    taskTerminal: true,
    hasActiveReference: true,
    deletionReason: "FORGED_REASON",
  });
  assert.equal(restored?.lifecycleState, "ATTACHED");
  assert.equal(restored?.changed, true);
  assert.equal(restored?.metadata.referenceReleasedAt, null);
  assert.equal(database.rows.get("project-a/artifact-a")?.referenceReleasedAt, null);

  setNow(new Date("2026-08-15T00:00:00.000Z"));
  const releasedAgain = await repository.planDeletion({
    projectContext: createProjectContext("project-a"),
    artifactId: "artifact-a",
    lifecycleState: "ATTACHED",
    referenceReleasedAt: new Date("2026-08-15T00:00:00.000Z"),
    taskTerminal: true,
    hasActiveReference: false,
  });
  assert.equal(releasedAgain?.lifecycleState, "ATTACHED");
  assert.equal(
    releasedAgain?.metadata.referenceReleasedAt?.toISOString(),
    "2026-08-15T00:00:00.000Z",
  );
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
    lifecycleState: "ATTACHED",
    referenceRestored: true,
  });
  assert.equal(canceled?.lifecycleState, "ATTACHED");
  assert.equal(canceled?.audit?.eventKind, "ARTIFACT_DELETION_CANCELED");
  assert.equal(volume.bodies.size, 1);
  assert.equal(database.rows.get("project-a/artifact-a")?.bodyState, "ATTACHED");

  setNow(new Date("2026-10-01T00:00:00.000Z"));
  await repository.planDeletion({
    projectContext: createProjectContext("project-a"),
    artifactId: "artifact-a",
    lifecycleState: "ATTACHED",
    referenceReleasedAt: new Date("2026-07-01T00:00:00.000Z"),
    taskTerminal: true,
    hasActiveReference: false,
  });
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
  assert.equal(failed?.audit?.safeMetadata.deletionReason, "RETENTION_EXPIRED");
  assert.equal(failed?.retryAt?.toISOString(), "2026-10-02T00:00:00.000Z");
  assert.equal(volume.bodies.size, 1);
  assert.equal(database.rows.get("project-a/artifact-a")?.bodyState, "DELETE_FAILED");
  assert.equal(
    database.rows.get("project-a/artifact-a")?.lastAttemptAt?.toISOString(),
    "2026-10-01T00:00:00.000Z",
  );
  assert.equal(
    database.rows.get("project-a/artifact-a")?.deletionReason,
    "RETENTION_EXPIRED",
  );

  await assert.rejects(
    repository.retryDeletion({
      projectContext: createProjectContext("project-a"),
      artifactId: "artifact-a",
      lifecycleState: "ATTACHED",
      lastAttemptAt: new Date("2026-01-01T00:00:00.000Z"),
      deletionReason: "FORGED_REASON",
    }),
    (error: unknown) =>
      error instanceof ArtifactRepositoryError &&
      error.code === ARTIFACT_REPOSITORY_RETRY_NOT_READY_CODE,
  );

  setNow(new Date("2026-10-02T00:00:00.000Z"));
  const retried = await repository.retryDeletion({
    projectContext: createProjectContext("project-a"),
    artifactId: "artifact-a",
    lifecycleState: "ATTACHED",
    lastAttemptAt: new Date("2026-01-01T00:00:00.000Z"),
    deletionReason: "FORGED_REASON",
  });
  assert.equal(retried?.lifecycleState, "PENDING_DELETION");
  assert.equal(retried?.audit?.eventKind, "ARTIFACT_DELETION_RETRIED");
  assert.equal(retried?.metadata.bodyState, "PENDING_DELETION");
  assert.equal(retried?.metadata.lastAttemptAt, null);
  assert.equal(retried?.metadata.retryAt, null);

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

test("R5 cancels a retry only while the body remains and resets its next retention start", async () => {
  const database = new FakeArtifactDatabase();
  const volume = new MemoryVolume();
  const { repository, setNow } = makeRepository(database, volume);
  await repository.create(createInput());

  setNow(new Date("2026-08-30T00:00:00.000Z"));
  await repository.planDeletion({
    projectContext: createProjectContext("project-a"),
    artifactId: "artifact-a",
    lifecycleState: "ATTACHED",
    referenceReleasedAt: new Date("2026-07-01T00:00:00.000Z"),
    taskTerminal: true,
    hasActiveReference: false,
    deletionReason: "RETENTION_EXPIRED",
  });

  setNow(new Date("2026-10-01T00:00:00.000Z"));
  volume.failDelete = true;
  const failed = await repository.deleteBody({
    projectContext: createProjectContext("project-a"),
    artifactId: "artifact-a",
    lifecycleState: "PENDING_DELETION",
    referenceReleasedAt: new Date("2025-01-01T00:00:00.000Z"),
    taskTerminal: true,
    hasActiveReference: false,
    deletionReason: "FORGED_REASON",
  });
  assert.equal(failed?.lifecycleState, "DELETE_FAILED");

  volume.failDelete = false;
  setNow(new Date("2026-10-02T00:00:00.000Z"));
  const retried = await repository.retryDeletion({
    projectContext: createProjectContext("project-a"),
    artifactId: "artifact-a",
    lifecycleState: "ATTACHED",
    lastAttemptAt: new Date("2025-01-01T00:00:00.000Z"),
    deletionReason: "FORGED_REASON",
  });
  assert.equal(retried?.lifecycleState, "PENDING_DELETION");
  assert.equal(retried?.metadata.lastAttemptAt, null);

  const restored = await repository.cancelDeletion({
    projectContext: createProjectContext("project-a"),
    artifactId: "artifact-a",
    lifecycleState: "DELETE_FAILED",
    referenceRestored: true,
  });
  assert.equal(restored?.lifecycleState, "ATTACHED");
  assert.equal(restored?.audit?.eventKind, "ARTIFACT_DELETION_CANCELED");
  assert.equal(restored?.metadata.referenceReleasedAt, null);
  assert.equal(restored?.metadata.deletionPlannedAt, null);
  assert.equal(restored?.metadata.lastAttemptAt, null);
  assert.equal(restored?.metadata.retryAt, null);
  assert.equal(restored?.metadata.deletionReason, null);
  assert.equal(volume.bodies.size, 1);

  setNow(new Date("2026-10-03T00:00:00.000Z"));
  const releasedAgain = await repository.planDeletion({
    projectContext: createProjectContext("project-a"),
    artifactId: "artifact-a",
    lifecycleState: "DELETE_FAILED",
    referenceReleasedAt: new Date("2026-10-03T00:00:00.000Z"),
    taskTerminal: true,
    hasActiveReference: false,
    deletionReason: "FORGED_REASON",
  });
  assert.equal(releasedAgain?.lifecycleState, "ATTACHED");
  assert.equal(
    releasedAgain?.metadata.referenceReleasedAt?.toISOString(),
    "2026-10-03T00:00:00.000Z",
  );
  assert.equal(releasedAgain?.metadata.deletionReason, null);
});

test("R5 retains the finalization marker when retry finds that the body is already gone", async () => {
  const database = new FakeArtifactDatabase();
  const volume = new MemoryVolume();
  const { repository, setNow } = makeRepository(database, volume);
  await repository.create(createInput());

  setNow(new Date("2026-08-30T00:00:00.000Z"));
  await repository.planDeletion({
    projectContext: createProjectContext("project-a"),
    artifactId: "artifact-a",
    lifecycleState: "ATTACHED",
    referenceReleasedAt: new Date("2026-07-01T00:00:00.000Z"),
    taskTerminal: true,
    hasActiveReference: false,
  });

  setNow(new Date("2026-10-01T00:00:00.000Z"));
  volume.failDeleteAfterRemovingBody = true;
  const failed = await repository.deleteBody({
    projectContext: createProjectContext("project-a"),
    artifactId: "artifact-a",
    lifecycleState: "PENDING_DELETION",
    taskTerminal: true,
    hasActiveReference: false,
  });
  assert.equal(failed?.lifecycleState, "DELETE_FAILED");
  assert.equal(volume.bodies.size, 0);

  setNow(new Date("2026-10-02T00:00:00.000Z"));
  const retried = await repository.retryDeletion({
    projectContext: createProjectContext("project-a"),
    artifactId: "artifact-a",
    lifecycleState: "ATTACHED",
  });
  assert.equal(retried?.lifecycleState, "PENDING_DELETION");
  assert.equal(retried?.metadata.lastAttemptAt?.toISOString(), "2026-10-01T00:00:00.000Z");

  await assert.rejects(
    repository.cancelDeletion({
      projectContext: createProjectContext("project-a"),
      artifactId: "artifact-a",
      lifecycleState: "ATTACHED",
      referenceRestored: true,
    }),
    (error: unknown) =>
      error instanceof ArtifactRepositoryError &&
      error.code === "ARTIFACT_REPOSITORY_LIFECYCLE_INVALID",
  );

  const reconciled = await repository.deleteBody({
    projectContext: createProjectContext("project-a"),
    artifactId: "artifact-a",
    lifecycleState: "ATTACHED",
    taskTerminal: true,
    hasActiveReference: false,
  });
  assert.equal(reconciled?.lifecycleState, "DELETED");
  assert.equal(database.rows.get("project-a/artifact-a")?.bodyState, "DELETED");
});

test("R2 preserves a durable deletion marker across finalization failure and restart", async () => {
  const database = new FakeArtifactDatabase();
  const volume = new MemoryVolume();
  const first = makeRepository(database, volume);
  await first.repository.create(createInput());

  first.setNow(new Date("2026-08-30T00:00:00.000Z"));
  await first.repository.planDeletion({
    projectContext: createProjectContext("project-a"),
    artifactId: "artifact-a",
    lifecycleState: "ATTACHED",
    referenceReleasedAt: new Date("2026-07-01T00:00:00.000Z"),
    taskTerminal: true,
    hasActiveReference: false,
    deletionReason: "RETENTION_EXPIRED",
  });

  const restarted = makeRepository(database, volume);
  const recovered = await restarted.repository.readMetadata({
    projectContext: createProjectContext("project-a"),
    artifactId: "artifact-a",
  });
  assert.equal(recovered?.bodyState, "PENDING_DELETION");
  assert.equal(
    recovered?.referenceReleasedAt?.toISOString(),
    "2026-07-01T00:00:00.000Z",
  );
  assert.equal(
    recovered?.deletionPlannedAt?.toISOString(),
    "2026-08-30T00:00:00.000Z",
  );
  assert.equal(recovered?.deletionReason, "RETENTION_EXPIRED");

  restarted.setNow(new Date("2026-10-01T00:00:00.000Z"));
  database.failFinalization = true;
  await assert.rejects(
    restarted.repository.deleteBody({
      projectContext: createProjectContext("project-a"),
      artifactId: "artifact-a",
      lifecycleState: "ATTACHED",
      referenceReleasedAt: new Date("2025-01-01T00:00:00.000Z"),
      taskTerminal: true,
      hasActiveReference: false,
      deletionReason: "FORGED_REASON",
    }),
    (error: unknown) =>
      error instanceof ArtifactRepositoryError &&
      error.code === ARTIFACT_REPOSITORY_STORE_UNAVAILABLE_CODE,
  );
  assert.equal(volume.bodies.size, 0);
  assert.equal(volume.deleteCalls, 1);
  assert.equal(database.rows.get("project-a/artifact-a")?.bodyState, "PENDING_DELETION");
  assert.equal(
    database.rows.get("project-a/artifact-a")?.lastAttemptAt?.toISOString(),
    "2026-10-01T00:00:00.000Z",
  );
  await assert.rejects(
    restarted.repository.cancelDeletion({
      projectContext: createProjectContext("project-a"),
      artifactId: "artifact-a",
      lifecycleState: "PENDING_DELETION",
      referenceRestored: true,
    }),
    (error: unknown) =>
      error instanceof ArtifactRepositoryError &&
      error.code === "ARTIFACT_REPOSITORY_LIFECYCLE_INVALID",
  );

  const reconciler = makeRepository(database, volume);
  reconciler.setNow(new Date("2026-10-01T00:00:00.000Z"));
  const deleted = await reconciler.repository.deleteBody({
    projectContext: createProjectContext("project-a"),
    artifactId: "artifact-a",
    lifecycleState: "ATTACHED",
    referenceReleasedAt: new Date("2025-01-01T00:00:00.000Z"),
    taskTerminal: true,
    hasActiveReference: false,
    deletionReason: "FORGED_REASON",
  });
  assert.equal(deleted?.lifecycleState, "DELETED");
  assert.equal(deleted?.deletionReason, "RETENTION_EXPIRED");
  assert.equal(database.rows.get("project-a/artifact-a")?.bodyState, "DELETED");
  assert.equal(
    database.rows.get("project-a/artifact-a")?.deletionReason,
    "RETENTION_EXPIRED",
  );
  assert.equal(volume.deleteCalls, 1);
});
