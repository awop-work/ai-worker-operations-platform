import assert from "node:assert/strict";
import { test } from "node:test";
import type { Prisma, PrismaClient } from "@prisma/client";

import type {
  AuditEventAppendInput,
  AuditEventAppendPort,
  AuditEventRecord,
} from "@/src/control-server/audit/audit-event-contract.js";
import { validateAuditEventAppendInput } from "@/src/control-server/audit/audit-event-contract.js";

import {
  ARTIFACT_BODY_ENCRYPTION_ALGORITHM,
  ARTIFACT_CLEANUP_FAILURE_REASONS,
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
  type ArtifactTransactionBoundRepositoryOptions,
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

type CleanupRow = {
  artifactId: string;
  projectId: string;
  artifactKind: string;
  contentDigest: string;
  byteSize: bigint;
  createdByUserId: string;
  restoreGeneration: bigint;
  artifactCreatedAt: Date;
  cleanupState: string;
  scheduledAt: Date;
  lastAttemptAt: Date | null;
  retryAt: Date | null;
  completedAt: Date | null;
  failureReason: string | null;
  auditRecorded: boolean;
  version: number;
  createdAt: Date;
  updatedAt: Date;
};

class MemoryVolume implements ArtifactVolume {
  readonly bodies = new Map<string, ArtifactEncryptedBody>();
  putCalls = 0;
  deleteCalls = 0;
  failPut = false;
  failPutAfterWritingBody = false;
  failDelete = false;
  failRead = false;
  readCalls = 0;
  failReadOnCall: number | null = null;
  failDeleteWithRepositoryError = false;
  failDeleteAfterRemovingBody = false;

  async put(artifactId: string, body: ArtifactEncryptedBody): Promise<void> {
    this.putCalls += 1;
    if (this.bodies.has(artifactId)) throw new Error("duplicate body");
    this.bodies.set(artifactId, body);
    if (this.failPutAfterWritingBody) {
      this.failPutAfterWritingBody = false;
      throw new Error("volume put acknowledgement failed");
    }
    if (this.failPut) throw new Error("volume put failed");
  }

  async read(artifactId: string): Promise<ArtifactEncryptedBody | null> {
    this.readCalls += 1;
    const failOnThisCall = this.failReadOnCall === this.readCalls;
    if (failOnThisCall) this.failReadOnCall = null;
    if (this.failRead || failOnThisCall) throw new Error("volume read failed");
    return this.bodies.get(artifactId) ?? null;
  }

  async delete(artifactId: string): Promise<void> {
    this.deleteCalls += 1;
    if (this.failDeleteWithRepositoryError) {
      throw new ArtifactRepositoryError(
        ARTIFACT_REPOSITORY_STORE_UNAVAILABLE_CODE,
      );
    }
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
  failCreate = false;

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
        if (this.failCreate) {
          this.failCreate = false;
          throw new Error("metadata create failed");
        }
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

class FakeCleanupDatabase {
  readonly rows = new Map<string, CleanupRow>();
  failFinalization = false;
  failStagingCreate = false;
  failStagingCommit = false;

  readonly transaction: Prisma.TransactionClient;
  readonly client: PrismaClient;

  constructor(artifactDatabase?: FakeArtifactDatabase) {
    const projects = new Set(["project-a", "project-b"]);
    const project =
      artifactDatabase?.transaction.project ??
      ({
        findUnique: async ({ where }: { where: { projectId: string } }) =>
          projects.has(where.projectId) ? { projectId: where.projectId } : null,
      } as unknown as Prisma.TransactionClient["project"]);
    const task =
      artifactDatabase?.transaction.task ??
      ({ findUnique: async () => null } as unknown as Prisma.TransactionClient["task"]);
    const execution =
      artifactDatabase?.transaction.execution ??
      ({ findUnique: async () => null } as unknown as Prisma.TransactionClient["execution"]);
    const artifactMetadata =
      artifactDatabase?.transaction.artifactMetadata ??
      ({ findUnique: async () => null } as unknown as Prisma.TransactionClient["artifactMetadata"]);
    const delegate = {
      findUnique: async ({
        where,
      }: {
        where: {
          projectId_artifactId: { projectId: string; artifactId: string };
        };
      }) =>
        this.rows.get(
          `${where.projectId_artifactId.projectId}/${where.projectId_artifactId.artifactId}`,
        ) ?? null,
      findMany: async ({
        where,
      }: {
        where: { projectId: string; cleanupState: { in: string[] } };
      }) =>
        [...this.rows.values()].filter(
          (row) =>
            row.projectId === where.projectId &&
            where.cleanupState.in.includes(row.cleanupState),
        ),
      create: async ({ data }: { data: Record<string, unknown> }) => {
        if (this.failStagingCreate && data.cleanupState === "STAGING") {
          this.failStagingCreate = false;
          throw new Error("staging ownership create failed");
        }
        const row: CleanupRow = {
          artifactId: data.artifactId as string,
          projectId: data.projectId as string,
          artifactKind: data.artifactKind as string,
          contentDigest: data.contentDigest as string,
          byteSize: data.byteSize as bigint,
          createdByUserId: data.createdByUserId as string,
          restoreGeneration: data.restoreGeneration as bigint,
          artifactCreatedAt: data.artifactCreatedAt as Date,
          cleanupState: data.cleanupState as string,
          scheduledAt: data.scheduledAt as Date,
          lastAttemptAt: (data.lastAttemptAt as Date | null | undefined) ?? null,
          retryAt: (data.retryAt as Date | null | undefined) ?? null,
          completedAt: (data.completedAt as Date | null | undefined) ?? null,
          failureReason: (data.failureReason as string | null | undefined) ?? null,
          auditRecorded: (data.auditRecorded as boolean | undefined) ?? false,
          version: (data.version as number | undefined) ?? 0,
          createdAt: data.createdAt as Date,
          updatedAt: data.updatedAt as Date,
        };
        this.rows.set(`${row.projectId}/${row.artifactId}`, row);
        return row;
      },
      update: async ({
        where,
        data,
      }: {
        where: {
          projectId_artifactId: { projectId: string; artifactId: string };
        };
        data: Record<string, unknown>;
      }) => {
        const key = `${where.projectId_artifactId.projectId}/${where.projectId_artifactId.artifactId}`;
        const row = this.rows.get(key);
        if (row === undefined) throw new Error("missing cleanup record");
        if (this.failFinalization && data.cleanupState === "COMPLETED") {
          this.failFinalization = false;
          throw new Error("cleanup finalization failed");
        }
        if (this.failStagingCommit && data.cleanupState === "COMMITTED") {
          this.failStagingCommit = false;
          throw new Error("staging ownership commit failed");
        }
        for (const field of [
          "artifactKind",
          "contentDigest",
          "byteSize",
          "createdByUserId",
          "restoreGeneration",
          "artifactCreatedAt",
          "cleanupState",
          "scheduledAt",
          "lastAttemptAt",
          "retryAt",
          "completedAt",
          "failureReason",
          "updatedAt",
        ] as const) {
          if (Object.prototype.hasOwnProperty.call(data, field)) {
            row[field] = data[field] as never;
          }
        }
        if (Object.prototype.hasOwnProperty.call(data, "auditRecorded")) {
          row.auditRecorded = data.auditRecorded as boolean;
        }
        if (Object.prototype.hasOwnProperty.call(data, "version")) {
          row.version += 1;
        }
        return row;
      },
    };

    this.transaction = {
      project,
      task,
      execution,
      artifactMetadata,
      artifactCleanupRecovery: delegate,
    } as unknown as Prisma.TransactionClient;
    this.client = {
      $transaction: async <T>(
        operation: (transaction: Prisma.TransactionClient) => Promise<T>,
      ) => operation(this.transaction),
      project,
      task,
      execution,
      artifactMetadata,
      artifactCleanupRecovery: delegate,
    } as unknown as PrismaClient;
  }
}

class RecordingCleanupAuditPort implements AuditEventAppendPort {
  readonly inputs: AuditEventAppendInput[] = [];

  async append(
    _transaction: Prisma.TransactionClient,
    input: AuditEventAppendInput,
  ): Promise<AuditEventRecord> {
    const validated = validateAuditEventAppendInput(input);
    this.inputs.push(input);
    return { ...validated, sequence: 0n };
  }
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
  cleanupDatabase = new FakeCleanupDatabase(database),
): {
  repository: ArtifactRepository;
  volume: MemoryVolume;
  cleanupDatabase: FakeCleanupDatabase;
  setNow: (value: Date) => void;
} {
  let currentNow = now();
  const cleanupAudit = new RecordingCleanupAuditPort();
  const options: ArtifactTransactionBoundRepositoryOptions = {
    volume,
    artifactKey,
    backupKey,
    now: () => new Date(currentNow.getTime()),
    cleanupClient: cleanupDatabase.client,
    cleanupAuditAppendPort: cleanupAudit,
  };
  const transaction = {
    ...database.transaction,
    artifactCleanupRecovery: cleanupDatabase.transaction.artifactCleanupRecovery,
  } as unknown as Prisma.TransactionClient;
  return {
    repository: createTransactionBoundArtifactRepository(
      transaction,
      options,
    ),
    volume,
    cleanupDatabase,
    setNow: (value) => {
      currentNow = new Date(value.getTime());
    },
  };
}

function makeRecoveryRepository(
  database: FakeArtifactDatabase,
  cleanupDatabase: FakeCleanupDatabase,
  volume: MemoryVolume,
  now: () => Date,
  rollbackAfterOperation = false,
): { repository: ArtifactRepository; audit: RecordingCleanupAuditPort } {
  const audit = new RecordingCleanupAuditPort();
  const options: ArtifactTransactionBoundRepositoryOptions = {
    volume,
    artifactKey,
    backupKey,
    now: () => new Date(now().getTime()),
    cleanupClient: cleanupDatabase.client,
    cleanupAuditAppendPort: audit,
  };
  const runner = async <T>(
    operation: (transaction: Prisma.TransactionClient) => Promise<T>,
  ): Promise<T> => {
    const before = new Set(database.rows.keys());
    const cleanupBefore = new Map<string, CleanupRow>();
    for (const [key, row] of cleanupDatabase.rows) {
      cleanupBefore.set(key, {
        ...row,
        artifactCreatedAt: new Date(row.artifactCreatedAt.getTime()),
        scheduledAt: new Date(row.scheduledAt.getTime()),
        lastAttemptAt: row.lastAttemptAt === null ? null : new Date(row.lastAttemptAt.getTime()),
        retryAt: row.retryAt === null ? null : new Date(row.retryAt.getTime()),
        completedAt: row.completedAt === null ? null : new Date(row.completedAt.getTime()),
        createdAt: new Date(row.createdAt.getTime()),
        updatedAt: new Date(row.updatedAt.getTime()),
      });
    }
    const transaction = {
      ...database.transaction,
      artifactCleanupRecovery: cleanupDatabase.transaction.artifactCleanupRecovery,
    } as unknown as Prisma.TransactionClient;
    const rollback = (): void => {
      for (const key of database.rows.keys()) {
        if (!before.has(key)) database.rows.delete(key);
      }
      cleanupDatabase.rows.clear();
      for (const [key, row] of cleanupBefore) cleanupDatabase.rows.set(key, row);
    };
    try {
      const result = await operation(transaction);
      if (rollbackAfterOperation) {
        rollback();
        throw new Error("outer transaction rollback");
      }
      return result;
    } catch (error: unknown) {
      rollback();
      throw error;
    }
  };
  return {
    repository: new ArtifactRepository(
      {
        ...database.transaction,
        artifactCleanupRecovery: cleanupDatabase.transaction.artifactCleanupRecovery,
      } as unknown as Prisma.TransactionClient,
      options,
      runner,
    ),
    audit,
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

function cleanupRowForMetadata(
  metadata: MetadataRow,
  now: Date,
): CleanupRow {
  return {
    artifactId: metadata.artifactId,
    projectId: metadata.projectId,
    artifactKind: metadata.artifactKind,
    contentDigest: metadata.contentDigest,
    byteSize: metadata.byteSize,
    createdByUserId: metadata.createdByUserId ?? "user-a",
    restoreGeneration: metadata.restoreGeneration,
    artifactCreatedAt: new Date(metadata.createdAt.getTime()),
    cleanupState: "DELETE_FAILED",
    scheduledAt: new Date(now.getTime()),
    lastAttemptAt: new Date(now.getTime()),
    retryAt: new Date(now.getTime()),
    completedAt: null,
    failureReason: "COMPENSATION_DELETE_FAILED",
    auditRecorded: true,
    version: 0,
    createdAt: new Date(now.getTime()),
    updatedAt: new Date(now.getTime()),
  };
}

function stagingRowForMetadata(
  metadata: MetadataRow,
  now: Date,
): CleanupRow {
  const row = cleanupRowForMetadata(metadata, now);
  return {
    ...row,
    cleanupState: "STAGING",
    lastAttemptAt: null,
    retryAt: null,
    completedAt: null,
    failureReason: null,
    auditRecorded: false,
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
  const cleanupDatabase = new FakeCleanupDatabase();
  const volume = new MemoryVolume();
  assert.throws(
    () =>
      new ArtifactRepository(database.transaction, {
        volume,
        artifactKey,
        backupKey: artifactKey,
        cleanupClient: cleanupDatabase.client,
        cleanupAuditAppendPort: new RecordingCleanupAuditPort(),
      }, async (operation) => operation(database.transaction)),
    (error: unknown) =>
      error instanceof ArtifactRepositoryError &&
      error.code === "ARTIFACT_REPOSITORY_INVARIANT_VIOLATION",
  );
});

test("R6 requires root cleanup recovery capability for transaction-bound repositories", () => {
  const database = new FakeArtifactDatabase();
  const volume = new MemoryVolume();
  const cleanupDatabase = new FakeCleanupDatabase();
  const cleanupAudit = new RecordingCleanupAuditPort();
  const incompleteOptions = [
    { volume, artifactKey, backupKey },
    { volume, artifactKey, backupKey, cleanupClient: cleanupDatabase.client },
    {
      volume,
      artifactKey,
      backupKey,
      cleanupAuditAppendPort: cleanupAudit,
    },
  ];

  for (const options of incompleteOptions) {
    assert.throws(
      () =>
        createTransactionBoundArtifactRepository(
          database.transaction,
          options as unknown as ArtifactTransactionBoundRepositoryOptions,
        ),
      (error: unknown) =>
        error instanceof ArtifactRepositoryError &&
        error.code === "ARTIFACT_REPOSITORY_INVARIANT_VIOLATION",
    );
  }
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

test("R9 durably records Volume read and verification uncertainty", async () => {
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
  volume.failRead = true;
  const initialReadFailure = await repository.deleteBody({
    projectContext: createProjectContext("project-a"),
    artifactId: "artifact-a",
    lifecycleState: "PENDING_DELETION",
    taskTerminal: true,
    hasActiveReference: false,
  });
  assert.equal(initialReadFailure?.lifecycleState, "DELETE_FAILED");
  assert.equal(initialReadFailure?.audit?.eventKind, "ARTIFACT_DELETION_FAILED");
  assert.equal(
    initialReadFailure?.retryAt?.toISOString(),
    "2026-10-02T00:00:00.000Z",
  );
  assert.equal(volume.deleteCalls, 0);
  assert.equal(volume.bodies.size, 1);
  assert.equal(database.rows.get("project-a/artifact-a")?.bodyState, "DELETE_FAILED");

  volume.failRead = false;
  setNow(new Date("2026-10-02T00:00:00.000Z"));
  const retried = await repository.retryDeletion({
    projectContext: createProjectContext("project-a"),
    artifactId: "artifact-a",
    lifecycleState: "DELETE_FAILED",
  });
  assert.equal(retried?.lifecycleState, "PENDING_DELETION");

  volume.failReadOnCall = volume.readCalls + 2;
  const verificationFailure = await repository.deleteBody({
    projectContext: createProjectContext("project-a"),
    artifactId: "artifact-a",
    lifecycleState: "PENDING_DELETION",
    taskTerminal: true,
    hasActiveReference: false,
  });
  assert.equal(verificationFailure?.lifecycleState, "DELETE_FAILED");
  assert.equal(verificationFailure?.audit?.eventKind, "ARTIFACT_DELETION_FAILED");
  assert.equal(
    verificationFailure?.retryAt?.toISOString(),
    "2026-10-03T00:00:00.000Z",
  );
  assert.equal(volume.deleteCalls, 1);
  assert.equal(volume.bodies.size, 0);
  assert.equal(database.rows.get("project-a/artifact-a")?.bodyState, "DELETE_FAILED");
});

test("R9 keeps DELETE_FAILED durable across retry read and delete faults", async () => {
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
  volume.failDelete = true;
  const initialDeleteFailure = await repository.deleteBody({
    projectContext: createProjectContext("project-a"),
    artifactId: "artifact-a",
    lifecycleState: "PENDING_DELETION",
    taskTerminal: true,
    hasActiveReference: false,
  });
  assert.equal(initialDeleteFailure?.lifecycleState, "DELETE_FAILED");

  setNow(new Date("2026-10-02T00:00:00.000Z"));
  volume.failRead = true;
  const retryReadFailure = await repository.retryDeletion({
    projectContext: createProjectContext("project-a"),
    artifactId: "artifact-a",
    lifecycleState: "DELETE_FAILED",
  });
  assert.equal(retryReadFailure?.lifecycleState, "DELETE_FAILED");
  assert.equal(retryReadFailure?.audit?.eventKind, "ARTIFACT_DELETION_FAILED");
  assert.equal(
    retryReadFailure?.retryAt?.toISOString(),
    "2026-10-03T00:00:00.000Z",
  );
  assert.equal(volume.deleteCalls, 1);
  assert.equal(volume.bodies.size, 1);
  assert.equal(database.rows.get("project-a/artifact-a")?.bodyState, "DELETE_FAILED");

  await assert.rejects(
    repository.deleteBody({
      projectContext: createProjectContext("project-a"),
      artifactId: "artifact-a",
      lifecycleState: "DELETE_FAILED",
      taskTerminal: true,
      hasActiveReference: false,
    }),
    (error: unknown) =>
      error instanceof ArtifactRepositoryError &&
      error.code === "ARTIFACT_REPOSITORY_LIFECYCLE_INVALID",
  );

  volume.failRead = false;
  setNow(new Date("2026-10-03T00:00:00.000Z"));
  const retried = await repository.retryDeletion({
    projectContext: createProjectContext("project-a"),
    artifactId: "artifact-a",
    lifecycleState: "DELETE_FAILED",
  });
  assert.equal(retried?.lifecycleState, "PENDING_DELETION");

  const retryDeleteFailure = await repository.deleteBody({
    projectContext: createProjectContext("project-a"),
    artifactId: "artifact-a",
    lifecycleState: "PENDING_DELETION",
    taskTerminal: true,
    hasActiveReference: false,
  });
  assert.equal(retryDeleteFailure?.lifecycleState, "DELETE_FAILED");
  assert.equal(retryDeleteFailure?.audit?.eventKind, "ARTIFACT_DELETION_FAILED");
  assert.equal(
    retryDeleteFailure?.retryAt?.toISOString(),
    "2026-10-04T00:00:00.000Z",
  );
  assert.equal(volume.deleteCalls, 2);
  assert.equal(volume.bodies.size, 1);
  assert.equal(database.rows.get("project-a/artifact-a")?.bodyState, "DELETE_FAILED");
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

test("R7 refuses to cancel DELETE_FAILED after the Volume body is gone", async () => {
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
    lifecycleState: "ATTACHED",
    referenceReleasedAt: new Date("2025-01-01T00:00:00.000Z"),
    taskTerminal: true,
    hasActiveReference: false,
    deletionReason: "FORGED_REASON",
  });
  assert.equal(failed?.lifecycleState, "DELETE_FAILED");
  assert.equal(volume.bodies.size, 0);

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
  assert.equal(database.rows.get("project-a/artifact-a")?.bodyState, "DELETE_FAILED");
  assert.equal(
    database.rows.get("project-a/artifact-a")?.deletionReason,
    "RETENTION_EXPIRED",
  );

  setNow(new Date("2026-10-02T00:00:00.000Z"));
  const retried = await repository.retryDeletion({
    projectContext: createProjectContext("project-a"),
    artifactId: "artifact-a",
    lifecycleState: "ATTACHED",
    lastAttemptAt: new Date("2025-01-01T00:00:00.000Z"),
    deletionReason: "FORGED_REASON",
  });
  assert.equal(retried?.lifecycleState, "PENDING_DELETION");
  assert.equal(
    retried?.metadata.lastAttemptAt?.toISOString(),
    "2026-10-01T00:00:00.000Z",
  );

  const reconciled = await repository.deleteBody({
    projectContext: createProjectContext("project-a"),
    artifactId: "artifact-a",
    lifecycleState: "ATTACHED",
    taskTerminal: true,
    hasActiveReference: false,
    deletionReason: "FORGED_REASON",
  });
  assert.equal(reconciled?.lifecycleState, "DELETED");
  assert.equal(database.rows.get("project-a/artifact-a")?.bodyState, "DELETED");
  assert.equal(volume.deleteCalls, 1);
});

test("R7 keeps DELETE_FAILED durable when Volume read fails during cancel", async () => {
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
  const failedRow = database.rows.get("project-a/artifact-a");
  assert.ok(failedRow);
  const failedVersion = failedRow.version;
  const failedUpdatedAt = failedRow.updatedAt.toISOString();
  const failedRetryAt = failedRow.retryAt?.toISOString();

  volume.failRead = true;
  await assert.rejects(
    repository.cancelDeletion({
      projectContext: createProjectContext("project-a"),
      artifactId: "artifact-a",
      lifecycleState: "ATTACHED",
      referenceRestored: true,
    }),
    (error: unknown) =>
      error instanceof ArtifactRepositoryError &&
      error.code === ARTIFACT_REPOSITORY_STORE_UNAVAILABLE_CODE,
  );
  assert.equal(failedRow.bodyState, "DELETE_FAILED");
  assert.equal(failedRow.version, failedVersion);
  assert.equal(failedRow.updatedAt.toISOString(), failedUpdatedAt);
  assert.equal(failedRow.retryAt?.toISOString(), failedRetryAt);

  volume.failRead = false;
  const restored = await repository.cancelDeletion({
    projectContext: createProjectContext("project-a"),
    artifactId: "artifact-a",
    lifecycleState: "DELETE_FAILED",
    referenceRestored: true,
  });
  assert.equal(restored?.lifecycleState, "ATTACHED");
  assert.equal(restored?.metadata.referenceReleasedAt, null);
  assert.equal(volume.bodies.size, 1);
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

test("R6 persists failed rollback compensation and converges after restart", async () => {
  const database = new FakeArtifactDatabase();
  const cleanupDatabase = new FakeCleanupDatabase(database);
  const volume = new MemoryVolume();
  volume.failDelete = true;
  let now = new Date("2026-09-01T00:00:00.000Z");
  const first = makeRecoveryRepository(
    database,
    cleanupDatabase,
    volume,
    () => now,
    true,
  );

  await assert.rejects(
    first.repository.create(createInput("project-a", "artifact-r6")),
    (error: unknown) =>
      error instanceof ArtifactRepositoryError &&
      error.code === ARTIFACT_REPOSITORY_STORE_UNAVAILABLE_CODE,
  );
  assert.equal(database.rows.has("project-a/artifact-r6"), false);
  assert.equal(volume.bodies.size, 1);
  const failed = cleanupDatabase.rows.get("project-a/artifact-r6");
  assert.equal(failed?.cleanupState, "DELETE_FAILED");
  assert.equal(failed?.projectId, "project-a");
  assert.equal(failed?.retryAt?.toISOString(), "2026-09-02T00:00:00.000Z");
  assert.deepEqual(
    first.audit.inputs.map((input) => input.eventKind),
    ["ARTIFACT_DELETION_PLANNED", "ARTIFACT_DELETION_FAILED"],
  );

  assert.equal(
    await first.repository.retryCleanup({
      projectContext: createProjectContext("project-b"),
      artifactId: "artifact-r6",
    }),
    null,
  );

  volume.failDelete = false;
  now = new Date("2026-09-02T00:00:00.000Z");
  const restarted = makeRecoveryRepository(
    database,
    cleanupDatabase,
    volume,
    () => now,
  );
  const listed = await restarted.repository.listCleanup({
    projectContext: createProjectContext("project-a"),
  });
  assert.equal(listed.length, 1);
  const completed = await restarted.repository.retryCleanup({
    projectContext: createProjectContext("project-a"),
    artifactId: "artifact-r6",
  });
  assert.equal(completed?.cleanupState, "COMPLETED");
  assert.equal(completed?.record.completedAt?.toISOString(), "2026-09-02T00:00:00.000Z");
  assert.equal(volume.bodies.size, 0);
  assert.equal(cleanupDatabase.rows.get("project-a/artifact-r6")?.retryAt, null);
  assert.equal(cleanupDatabase.rows.get("project-a/artifact-r6")?.completedAt instanceof Date, true);
  assert.deepEqual(
    restarted.audit.inputs.map((input) => input.eventKind),
    ["ARTIFACT_DELETION_RETRIED", "ARTIFACT_DELETION_SUCCEEDED"],
  );
  for (const input of [...first.audit.inputs, ...restarted.audit.inputs]) {
    assert.equal(Object.prototype.hasOwnProperty.call(input, "body"), false);
    assert.equal(Object.prototype.hasOwnProperty.call(input, "key"), false);
    assert.equal(Object.prototype.hasOwnProperty.call(input, "iv"), false);
    assert.equal(Object.prototype.hasOwnProperty.call(input, "authTag"), false);
  }
});

test("R6 schedules typed Volume compensation failures for durable restart cleanup", async () => {
  const database = new FakeArtifactDatabase();
  const cleanupDatabase = new FakeCleanupDatabase(database);
  const volume = new MemoryVolume();
  volume.failDeleteWithRepositoryError = true;
  let now = new Date("2026-09-01T00:00:00.000Z");
  const first = makeRecoveryRepository(
    database,
    cleanupDatabase,
    volume,
    () => now,
    true,
  );

  await assert.rejects(
    first.repository.create(createInput("project-a", "artifact-r6-typed")),
    (error: unknown) =>
      error instanceof ArtifactRepositoryError &&
      error.code === ARTIFACT_REPOSITORY_STORE_UNAVAILABLE_CODE,
  );
  assert.equal(database.rows.has("project-a/artifact-r6-typed"), false);
  assert.equal(volume.bodies.size, 1);
  assert.equal(
    cleanupDatabase.rows.get("project-a/artifact-r6-typed")?.cleanupState,
    "DELETE_FAILED",
  );

  volume.failDeleteWithRepositoryError = false;
  now = new Date("2026-09-02T00:00:00.000Z");
  const restarted = makeRecoveryRepository(
    database,
    cleanupDatabase,
    volume,
    () => now,
  );
  const recovered = await restarted.repository.recoverPendingCleanup({
    projectContext: createProjectContext("project-a"),
  });
  assert.equal(recovered.length, 1);
  assert.equal(recovered[0]?.cleanupState, "COMPLETED");
  assert.equal(volume.bodies.size, 0);
  assert.equal(
    cleanupDatabase.rows.get("project-a/artifact-r6-typed")?.completedAt instanceof Date,
    true,
  );
});

test("R6 keeps retry failures durable and retries DB finalization after restart", async () => {
  const database = new FakeArtifactDatabase();
  const cleanupDatabase = new FakeCleanupDatabase(database);
  const volume = new MemoryVolume();
  volume.failDelete = true;
  let now = new Date("2026-09-01T00:00:00.000Z");
  const first = makeRecoveryRepository(
    database,
    cleanupDatabase,
    volume,
    () => now,
    true,
  );
  await assert.rejects(first.repository.create(createInput("project-a", "artifact-r6-faults")));

  now = new Date("2026-09-02T00:00:00.000Z");
  const retrying = makeRecoveryRepository(
    database,
    cleanupDatabase,
    volume,
    () => now,
  );
  const failedRetry = await retrying.repository.retryCleanup({
    projectContext: createProjectContext("project-a"),
    artifactId: "artifact-r6-faults",
  });
  assert.equal(failedRetry?.cleanupState, "DELETE_FAILED");
  assert.equal(volume.bodies.size, 1);
  assert.equal(failedRetry?.record.retryAt?.toISOString(), "2026-09-03T00:00:00.000Z");

  volume.failDelete = false;
  now = new Date("2026-09-03T00:00:00.000Z");
  cleanupDatabase.failFinalization = true;
  await assert.rejects(
    retrying.repository.retryCleanup({
      projectContext: createProjectContext("project-a"),
      artifactId: "artifact-r6-faults",
    }),
    (error: unknown) =>
      error instanceof ArtifactRepositoryError &&
      error.code === ARTIFACT_REPOSITORY_STORE_UNAVAILABLE_CODE,
  );
  assert.equal(volume.bodies.size, 0);
  const pending = cleanupDatabase.rows.get("project-a/artifact-r6-faults");
  assert.equal(pending?.cleanupState, "PENDING");
  assert.equal(pending?.retryAt?.toISOString(), "2026-09-03T00:00:00.000Z");

  const finalized = await retrying.repository.retryCleanup({
    projectContext: createProjectContext("project-a"),
    artifactId: "artifact-r6-faults",
  });
  assert.equal(finalized?.cleanupState, "COMPLETED");
  assert.equal(volume.deleteCalls, 3);
});

test("R8 fences create while cleanup ownership is active", async () => {
  const database = new FakeArtifactDatabase();
  const cleanupDatabase = new FakeCleanupDatabase(database);
  const volume = new MemoryVolume();
  volume.failDelete = true;
  const now = new Date("2026-09-01T00:00:00.000Z");
  const first = makeRecoveryRepository(
    database,
    cleanupDatabase,
    volume,
    () => now,
    true,
  );

  await assert.rejects(
    first.repository.create(createInput("project-a", "artifact-r8-fence")),
    (error: unknown) =>
      error instanceof ArtifactRepositoryError &&
      error.code === "ARTIFACT_REPOSITORY_STORE_UNAVAILABLE",
  );
  assert.equal(volume.deleteCalls, 1);
  assert.equal(volume.bodies.size, 1);
  assert.equal(database.rows.has("project-a/artifact-r8-fence"), false);
  assert.equal(
    cleanupDatabase.rows.get("project-a/artifact-r8-fence")?.cleanupState,
    "DELETE_FAILED",
  );

  const reShare = makeRepository(
    database,
    volume,
    () => new Date("2026-09-01T00:00:00.000Z"),
    cleanupDatabase,
  );
  await assert.rejects(
    reShare.repository.create(createInput("project-a", "artifact-r8-fence")),
    (error: unknown) =>
      error instanceof ArtifactRepositoryError &&
      error.code === "ARTIFACT_REPOSITORY_LIFECYCLE_INVALID",
  );
  assert.equal(volume.deleteCalls, 1);
  assert.equal(volume.bodies.size, 1);
  assert.equal(database.rows.has("project-a/artifact-r8-fence"), false);

  assert.equal(
    await reShare.repository.retryCleanup({
      projectContext: createProjectContext("project-b"),
      artifactId: "artifact-r8-fence",
    }),
    null,
  );
  assert.equal(
    cleanupDatabase.rows.get("project-a/artifact-r8-fence")?.cleanupState,
    "DELETE_FAILED",
  );
});

test("R8 keeps a committed Artifact body when cleanup sees its Metadata", async () => {
  const database = new FakeArtifactDatabase();
  const volume = new MemoryVolume();
  const { repository, cleanupDatabase } = makeRepository(
    database,
    volume,
    () => new Date("2026-09-02T00:00:00.000Z"),
  );
  const created = await repository.create(
    createInput("project-a", "artifact-r8-committed"),
  );
  const metadata = database.rows.get("project-a/artifact-r8-committed");
  assert.ok(metadata);
  cleanupDatabase.rows.set(
    "project-a/artifact-r8-committed",
    cleanupRowForMetadata(
      metadata,
      new Date("2026-09-01T00:00:00.000Z"),
    ),
  );

  const retried = await repository.retryCleanup({
    projectContext: createProjectContext("project-a"),
    artifactId: created.metadata.artifactId,
  });
  assert.equal(retried?.cleanupState, "DELETE_FAILED");
  assert.equal(
    retried?.record.failureReason,
    ARTIFACT_CLEANUP_FAILURE_REASONS.COMMITTED_ARTIFACT_METADATA_PRESENT,
  );
  assert.equal(volume.deleteCalls, 0);
  assert.equal(volume.bodies.size, 1);
  assert.equal(
    database.rows.get("project-a/artifact-r8-committed")?.bodyState,
    "ATTACHED",
  );
  assert.equal(
    cleanupDatabase.rows.get("project-a/artifact-r8-committed")?.retryAt?.toISOString(),
    "2026-09-03T00:00:00.000Z",
  );
});

test("R10 does not write a Volume body when staging ownership creation fails", async () => {
  const database = new FakeArtifactDatabase();
  const cleanupDatabase = new FakeCleanupDatabase(database);
  cleanupDatabase.failStagingCreate = true;
  const volume = new MemoryVolume();
  const { repository } = makeRepository(
    database,
    volume,
    undefined,
    cleanupDatabase,
  );

  await assert.rejects(
    repository.create(createInput("project-a", "artifact-r10-staging-fault")),
    (error: unknown) =>
      error instanceof ArtifactRepositoryError &&
      error.code === ARTIFACT_REPOSITORY_STORE_UNAVAILABLE_CODE,
  );
  assert.equal(volume.putCalls, 0);
  assert.equal(volume.bodies.size, 0);
  assert.equal(database.rows.has("project-a/artifact-r10-staging-fault"), false);
  assert.equal(
    cleanupDatabase.rows.has("project-a/artifact-r10-staging-fault"),
    false,
  );
});

test("R10 commits staging ownership with a normal Artifact and removes the active fence", async () => {
  const database = new FakeArtifactDatabase();
  const { repository, cleanupDatabase, volume } = makeRepository(database);
  const created = await repository.create(
    createInput("project-a", "artifact-r10-committed"),
  );

  const owner = cleanupDatabase.rows.get("project-a/artifact-r10-committed");
  assert.equal(owner?.cleanupState, "COMMITTED");
  assert.equal(owner?.completedAt?.toISOString(), "2026-09-01T00:00:00.000Z");
  assert.equal(owner?.retryAt, null);
  assert.equal(
    await repository.listCleanup({
      projectContext: createProjectContext("project-a"),
    }).then((records) => records.length),
    0,
  );
  assert.equal(volume.bodies.size, 1);
  assert.deepEqual(
    await repository.read({
      projectContext: createProjectContext("project-a"),
      artifactId: created.metadata.artifactId,
    }),
    created,
  );
});

test("R11 preserves a committed body when compensation sees COMMITTED ownership", async () => {
  const database = new FakeArtifactDatabase();
  const { repository, cleanupDatabase, volume } = makeRepository(database);
  const created = await repository.create(
    createInput("project-a", "artifact-r11-committed-reject"),
  );

  await repository.compensateCreate({
    projectContext: createProjectContext("project-a"),
    artifactId: created.metadata.artifactId,
    artifactKind: created.metadata.artifactKind,
    contentDigest: created.metadata.contentDigest,
    byteSize: created.metadata.byteSize,
    createdByUserId: created.metadata.createdByUserId ?? "user-a",
    restoreGeneration: created.metadata.restoreGeneration,
    createdAt: created.metadata.createdAt,
  });

  assert.equal(volume.deleteCalls, 0);
  assert.equal(volume.bodies.size, 1);
  assert.equal(
    database.rows.get("project-a/artifact-r11-committed-reject")?.bodyState,
    "ATTACHED",
  );
  assert.equal(
    cleanupDatabase.rows.get("project-a/artifact-r11-committed-reject")
      ?.cleanupState,
    "COMMITTED",
  );
});

test("R11 schedules an untracked body instead of deleting on an unknown commit result", async () => {
  const database = new FakeArtifactDatabase();
  const { repository, cleanupDatabase, volume } = makeRepository(database);
  const created = await repository.create(
    createInput("project-a", "artifact-r11-unknown-result"),
  );
  const key = "project-a/artifact-r11-unknown-result";
  database.rows.delete(key);
  cleanupDatabase.rows.delete(key);

  await assert.rejects(
    repository.compensateCreate({
      projectContext: createProjectContext("project-a"),
      artifactId: created.metadata.artifactId,
      artifactKind: created.metadata.artifactKind,
      contentDigest: created.metadata.contentDigest,
      byteSize: created.metadata.byteSize,
      createdByUserId: created.metadata.createdByUserId ?? "user-a",
      restoreGeneration: created.metadata.restoreGeneration,
      createdAt: created.metadata.createdAt,
    }),
    (error: unknown) =>
      error instanceof ArtifactRepositoryError &&
      error.code === ARTIFACT_REPOSITORY_STORE_UNAVAILABLE_CODE,
  );

  assert.equal(volume.deleteCalls, 0);
  assert.equal(volume.bodies.size, 1);
  assert.equal(database.rows.has(key), false);
  assert.equal(cleanupDatabase.rows.get(key)?.cleanupState, "DELETE_FAILED");
});

test("R10 converges a Volume put fault to a completed owner without Metadata", async () => {
  const database = new FakeArtifactDatabase();
  const cleanupDatabase = new FakeCleanupDatabase(database);
  const volume = new MemoryVolume();
  volume.failPut = true;
  const { repository } = makeRepository(
    database,
    volume,
    undefined,
    cleanupDatabase,
  );

  await assert.rejects(
    repository.create(createInput("project-a", "artifact-r10-put-fault")),
    (error: unknown) =>
      error instanceof ArtifactRepositoryError &&
      error.code === ARTIFACT_REPOSITORY_STORE_UNAVAILABLE_CODE,
  );
  assert.equal(volume.putCalls, 1);
  assert.equal(volume.deleteCalls, 1);
  assert.equal(volume.bodies.size, 0);
  assert.equal(database.rows.has("project-a/artifact-r10-put-fault"), false);
  assert.equal(
    cleanupDatabase.rows.get("project-a/artifact-r10-put-fault")?.cleanupState,
    "COMPLETED",
  );
});

test("R10 converges a Metadata create fault after body put without an orphaned body", async () => {
  const database = new FakeArtifactDatabase();
  database.failCreate = true;
  const cleanupDatabase = new FakeCleanupDatabase(database);
  const volume = new MemoryVolume();
  const { repository } = makeRepository(
    database,
    volume,
    undefined,
    cleanupDatabase,
  );

  await assert.rejects(
    repository.create(createInput("project-a", "artifact-r10-metadata-fault")),
    (error: unknown) =>
      error instanceof ArtifactRepositoryError &&
      error.code === ARTIFACT_REPOSITORY_STORE_UNAVAILABLE_CODE,
  );
  assert.equal(volume.putCalls, 1);
  assert.equal(volume.deleteCalls, 1);
  assert.equal(volume.bodies.size, 0);
  assert.equal(database.rows.has("project-a/artifact-r10-metadata-fault"), false);
  assert.equal(
    cleanupDatabase.rows.get("project-a/artifact-r10-metadata-fault")?.cleanupState,
    "COMPLETED",
  );
});

test("R10 converges a staging ownership commit fault after body put without an orphaned body", async () => {
  const database = new FakeArtifactDatabase();
  const cleanupDatabase = new FakeCleanupDatabase(database);
  cleanupDatabase.failStagingCommit = true;
  const volume = new MemoryVolume();
  const { repository } = makeRecoveryRepository(
    database,
    cleanupDatabase,
    volume,
    () => new Date("2026-09-01T00:00:00.000Z"),
  );

  await assert.rejects(
    repository.create(createInput("project-a", "artifact-r10-commit-fault")),
    (error: unknown) =>
      error instanceof ArtifactRepositoryError &&
      error.code === ARTIFACT_REPOSITORY_STORE_UNAVAILABLE_CODE,
  );
  assert.equal(volume.putCalls, 1);
  assert.equal(volume.deleteCalls, 1);
  assert.equal(volume.bodies.size, 0);
  assert.equal(database.rows.has("project-a/artifact-r10-commit-fault"), false);
  assert.equal(
    cleanupDatabase.rows.get("project-a/artifact-r10-commit-fault")?.cleanupState,
    "COMPLETED",
  );
});

test("R10 restarts from STAGING and deletes a body only after Metadata absence is confirmed", async () => {
  const database = new FakeArtifactDatabase();
  const cleanupDatabase = new FakeCleanupDatabase(database);
  const volume = new MemoryVolume();
  const first = makeRepository(database, volume, undefined, cleanupDatabase);
  const created = await first.repository.create(
    createInput("project-a", "artifact-r10-restart"),
  );
  const key = "project-a/artifact-r10-restart";
  const owner = cleanupDatabase.rows.get(key);
  assert.ok(owner);
  database.rows.delete(key);
  cleanupDatabase.rows.set(
    key,
    stagingRowForMetadata(
      {
        ...(created.metadata as unknown as MetadataRow),
        createdAt: new Date(created.metadata.createdAt.getTime()),
      },
      new Date("2026-09-02T00:00:00.000Z"),
    ),
  );

  const restarted = makeRepository(
    database,
    volume,
    () => new Date("2026-09-03T00:00:00.000Z"),
    cleanupDatabase,
  );
  const listed = await restarted.repository.listCleanup({
    projectContext: createProjectContext("project-a"),
  });
  assert.equal(listed.length, 1);
  assert.equal(listed[0]?.cleanupState, "STAGING");

  const recovered = await restarted.repository.recoverPendingCleanup({
    projectContext: createProjectContext("project-a"),
  });
  assert.equal(recovered.length, 1);
  assert.equal(recovered[0]?.cleanupState, "COMPLETED");
  assert.equal(volume.deleteCalls, 1);
  assert.equal(volume.bodies.size, 0);
  assert.equal(database.rows.has(key), false);
  assert.equal(cleanupDatabase.rows.get(key)?.cleanupState, "COMPLETED");
});

test("R10 restart recognizes committed Metadata and never deletes its staged body", async () => {
  const database = new FakeArtifactDatabase();
  const cleanupDatabase = new FakeCleanupDatabase(database);
  const volume = new MemoryVolume();
  const first = makeRepository(database, volume, undefined, cleanupDatabase);
  const created = await first.repository.create(
    createInput("project-a", "artifact-r10-committed-restart"),
  );
  const key = "project-a/artifact-r10-committed-restart";
  const owner = cleanupDatabase.rows.get(key);
  assert.ok(owner);
  cleanupDatabase.rows.set(
    key,
    stagingRowForMetadata(
      created.metadata as unknown as MetadataRow,
      new Date("2026-09-02T00:00:00.000Z"),
    ),
  );

  const restarted = makeRepository(
    database,
    volume,
    () => new Date("2026-09-03T00:00:00.000Z"),
    cleanupDatabase,
  );
  const recovered = await restarted.repository.retryCleanup({
    projectContext: createProjectContext("project-a"),
    artifactId: created.metadata.artifactId,
  });
  assert.equal(recovered?.cleanupState, "COMMITTED");
  assert.equal(recovered?.changed, true);
  assert.equal(recovered?.audit, null);
  assert.equal(volume.deleteCalls, 0);
  assert.equal(volume.bodies.size, 1);
  assert.equal(database.rows.has(key), true);
  assert.equal(cleanupDatabase.rows.get(key)?.cleanupState, "COMMITTED");
  assert.equal(
    await restarted.repository.listCleanup({
      projectContext: createProjectContext("project-a"),
    }).then((records) => records.length),
    0,
  );
});
