import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { PrismaClient, type Prisma } from "@prisma/client";

import {
  ARTIFACT_REPOSITORY_PROJECT_SCOPE_VIOLATION_CODE,
  ARTIFACT_REPOSITORY_QUOTA_EXCEEDED_CODE,
  ARTIFACT_REPOSITORY_RETRY_NOT_READY_CODE,
  ARTIFACT_REPOSITORY_STORE_UNAVAILABLE_CODE,
  ArtifactRepository,
  ArtifactRepositoryError,
  createArtifactRepository,
  type ArtifactEncryptedBody,
  type ArtifactEncryptionKey,
  type ArtifactCreateInput,
  type ArtifactVolume,
} from "@/src/control-server/persistence/artifact-repository.js";
import { createProjectContext } from "@/src/control-server/persistence/project-context.js";

const integrationOptIn = process.env.RUN_DATABASE_INTEGRATION === "1";
const testDatabaseUrl = process.env.TEST_DATABASE_URL?.trim();
const localHosts = new Set(["localhost", "127.0.0.1", "::1"]);

function isDedicatedTestDatabaseUrl(
  value: string | undefined,
): value is string {
  if (value === undefined || value.length === 0) return false;
  try {
    const parsed = new URL(value);
    const hostname = parsed.hostname.replace(/^\[|\]$/gu, "");
    const databaseName = decodeURIComponent(parsed.pathname.slice(1));
    return (
      ["postgres:", "postgresql:"].includes(parsed.protocol) &&
      localHosts.has(hostname) &&
      databaseName === "awop_test"
    );
  } catch {
    return false;
  }
}

const databaseIntegrationAvailable =
  integrationOptIn && isDedicatedTestDatabaseUrl(testDatabaseUrl);

let prisma: PrismaClient | undefined;
let fixtureSequence = 0;

type Fixtures = Readonly<{
  prefix: string;
  userId: string;
  projectA: string;
  projectB: string;
  requestA: string;
  requestB: string;
  contractRootA: string;
  contractRootB: string;
  contractVersionA: string;
  contractVersionB: string;
  taskPlanA: string;
  taskPlanB: string;
  taskA: string;
  taskB: string;
}>;

function database(): PrismaClient {
  if (prisma === undefined) throw new Error("Database integration is disabled.");
  return prisma;
}

function nextGithubId(): bigint {
  fixtureSequence += 1;
  return BigInt(Date.now()) * 1_000_000n + BigInt(process.pid) * 1_000n + BigInt(fixtureSequence);
}

function createFixtures(): Fixtures {
  fixtureSequence += 1;
  const prefix = `awop-09-08-c0-${process.pid}-${Date.now()}-${fixtureSequence}`;
  const id = (kind: string): string => `${prefix}-${kind}`;
  return {
    prefix,
    userId: id("user"),
    projectA: id("project-a"),
    projectB: id("project-b"),
    requestA: id("request-a"),
    requestB: id("request-b"),
    contractRootA: id("contract-root-a"),
    contractRootB: id("contract-root-b"),
    contractVersionA: id("contract-version-a"),
    contractVersionB: id("contract-version-b"),
    taskPlanA: id("task-plan-a"),
    taskPlanB: id("task-plan-b"),
    taskA: id("task-a"),
    taskB: id("task-b"),
  };
}

class IntegrationVolume implements ArtifactVolume {
  readonly bodies = new Map<string, ArtifactEncryptedBody>();
  deleteCalls = 0;
  failDelete = false;

  async put(artifactId: string, body: ArtifactEncryptedBody): Promise<void> {
    if (this.bodies.has(artifactId)) throw new Error("duplicate artifact body");
    this.bodies.set(artifactId, body);
  }

  async read(artifactId: string): Promise<ArtifactEncryptedBody | null> {
    return this.bodies.get(artifactId) ?? null;
  }

  async delete(artifactId: string): Promise<void> {
    this.deleteCalls += 1;
    if (this.failDelete) throw new Error("artifact body delete failed");
    this.bodies.delete(artifactId);
  }
}

const artifactKey: ArtifactEncryptionKey = {
  key: new Uint8Array(32).fill(31),
  version: "artifact-v1",
};
const backupKey: ArtifactEncryptionKey = {
  key: new Uint8Array(32).fill(32),
  version: "backup-v1",
};

async function execute(
  statement: string,
  ...values: unknown[]
): Promise<void> {
  await database().$executeRawUnsafe(statement, ...values);
}

async function insertFixtures(fixtures: Fixtures): Promise<void> {
  await database().user.create({
    data: {
      userId: fixtures.userId,
      githubNumericId: nextGithubId(),
      githubAccountName: fixtures.userId,
      displayName: "AWOP artifact integration",
    },
  });
  for (const projectId of [fixtures.projectA, fixtures.projectB]) {
    await database().project.create({
      data: {
        projectId,
        name: projectId,
        createdByUserId: fixtures.userId,
      },
    });
  }

  for (const [projectId, requestId, rootId, versionId, planId, taskId] of [
    [fixtures.projectA, fixtures.requestA, fixtures.contractRootA, fixtures.contractVersionA, fixtures.taskPlanA, fixtures.taskA],
    [fixtures.projectB, fixtures.requestB, fixtures.contractRootB, fixtures.contractVersionB, fixtures.taskPlanB, fixtures.taskB],
  ] as const) {
    await execute(
      `INSERT INTO requests (request_id, project_id, requester_user_id, status, updated_at)
       VALUES ($1, $2, $3, 'AWAITING_REQUESTER_APPROVAL', CURRENT_TIMESTAMP)`,
      requestId,
      projectId,
      fixtures.userId,
    );
    await execute(
      `INSERT INTO contract_roots (contract_root_id, project_id, request_id, requester_user_id)
       VALUES ($1, $2, $3, $4)`,
      rootId,
      projectId,
      requestId,
      fixtures.userId,
    );
    await execute(
      `INSERT INTO contract_versions (
         contract_version_id, project_id, contract_root_id, version_number,
         goal, acceptance_criteria, scope, forbidden_scope, constraints,
         non_goals, validation_requirements, known_risks, human_gate_conditions,
         evidence_refs, content_digest, created_by_user_id
       ) VALUES ($1, $2, $3, 1, 'Artifact fixture', '[]'::jsonb, '[]'::jsonb,
         '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, '[]'::jsonb,
         '[]'::jsonb, '[]'::jsonb, $4, $5)`,
      versionId,
      projectId,
      rootId,
      `sha256:${"a".repeat(64)}`,
      fixtures.userId,
    );
    await execute(
      `INSERT INTO task_plans (
         task_plan_id, project_id, request_id, approved_contract_version_id,
         revision_number, status, scope, created_by_user_id, updated_at
       ) VALUES ($1, $2, $3, $4, 1, 'READY', '[]'::jsonb, $5, CURRENT_TIMESTAMP)`,
      planId,
      projectId,
      requestId,
      versionId,
      fixtures.userId,
    );
    await execute(
      `INSERT INTO tasks (
         task_id, project_id, task_plan_id, title, task_kind, display_state,
         scope, created_by_user_id, updated_at
       ) VALUES ($1, $2, $3, 'Artifact fixture', 'IMPLEMENT', 'READY',
         '[]'::jsonb, $4, CURRENT_TIMESTAMP)`,
      taskId,
      projectId,
      planId,
      fixtures.userId,
    );
  }
}

async function cleanupFixtures(fixtures: Fixtures): Promise<void> {
  const pattern = `${fixtures.prefix}-%`;
  for (const [table, column] of [
    ["artifact_metadata", "artifact_id"],
    ["tasks", "task_id"],
    ["task_plans", "task_plan_id"],
    ["contract_versions", "contract_version_id"],
    ["contract_roots", "contract_root_id"],
    ["requests", "request_id"],
    ["projects", "project_id"],
    ["users", "user_id"],
  ] as const) {
    await execute(`DELETE FROM "${table}" WHERE "${column}" LIKE $1`, pattern);
  }
}

async function withFixtures(
  operation: (fixtures: Fixtures) => Promise<void>,
): Promise<void> {
  const fixtures = createFixtures();
  await insertFixtures(fixtures);
  try {
    await operation(fixtures);
  } finally {
    await cleanupFixtures(fixtures);
  }
}

function input(
  fixtures: Fixtures,
  projectId = fixtures.projectA,
  artifactId = `${fixtures.prefix}-artifact`,
  overrides: Record<string, unknown> = {},
): ArtifactCreateInput {
  return {
    projectContext: createProjectContext(projectId),
    artifactId,
    taskId: projectId === fixtures.projectA ? fixtures.taskA : fixtures.taskB,
    artifactKind: "VALIDATION",
    mediaType: "application/json",
    body: Uint8Array.from([1, 2, 3]),
    scanStatus: "PASSED",
    publicationScope: "PROJECT_READERS",
    createdByUserId: fixtures.userId,
    restoreGeneration: 0,
    createdAt: new Date("2026-07-01T00:00:00.000Z"),
    ...overrides,
  };
}

before(async () => {
  if (!databaseIntegrationAvailable || testDatabaseUrl === undefined) return;
  prisma = new PrismaClient({ datasources: { db: { url: testDatabaseUrl } } });
  await prisma.$connect();
});

after(async () => {
  await prisma?.$disconnect();
});

test(
  "dedicated integration requires the loopback awop_test database",
  { skip: !integrationOptIn },
  () => assert.equal(databaseIntegrationAvailable, true),
);

test(
  "stores Artifact Metadata and encrypted body in separate boundaries",
  { skip: !databaseIntegrationAvailable },
  async () => {
    await withFixtures(async (fixtures) => {
      const volume = new IntegrationVolume();
      const repository = createArtifactRepository(database(), {
        volume,
        artifactKey,
        backupKey,
      });
      const artifact = await repository.create(input(fixtures));
      const persisted = await database().artifactMetadata.findUnique({
        where: { artifactId: artifact.metadata.artifactId },
      });

      assert.equal(persisted?.projectId, fixtures.projectA);
      assert.equal(persisted?.taskId, fixtures.taskA);
      assert.equal(persisted?.bodyState, "ATTACHED");
      assert.equal(volume.bodies.size, 1);
      assert.deepEqual(
        await repository.readBody({
          projectContext: createProjectContext(fixtures.projectA),
          artifactId: artifact.metadata.artifactId,
        }),
        Uint8Array.from([1, 2, 3]),
      );
    });
  },
);

test(
  "rejects Project-crossing Task references and reads",
  { skip: !databaseIntegrationAvailable },
  async () => {
    await withFixtures(async (fixtures) => {
      const repository = createArtifactRepository(database(), {
        volume: new IntegrationVolume(),
        artifactKey,
        backupKey,
      });
      await assert.rejects(
        repository.create(
          input(fixtures, fixtures.projectA, `${fixtures.prefix}-cross`, {
            taskId: fixtures.taskB,
          }),
        ),
        (error: unknown) =>
          error instanceof ArtifactRepositoryError &&
          error.code === ARTIFACT_REPOSITORY_PROJECT_SCOPE_VIOLATION_CODE,
      );
      const created = await repository.create(input(fixtures));
      assert.equal(
        await repository.read({
          projectContext: createProjectContext(fixtures.projectB),
          artifactId: created.metadata.artifactId,
        }),
        null,
      );
    });
  },
);

test(
  "rejects a Project quota overflow without automatic deletion",
  { skip: !databaseIntegrationAvailable },
  async () => {
    await withFixtures(async (fixtures) => {
      const volume = new IntegrationVolume();
      const repository = createArtifactRepository(database(), {
        volume,
        artifactKey,
        backupKey,
      });
      const oversizedMetadataId = `${fixtures.prefix}-quota-existing`;
      await database().artifactMetadata.create({
        data: {
          artifactId: oversizedMetadataId,
          projectId: fixtures.projectA,
          taskId: fixtures.taskA,
          artifactKind: "VALIDATION",
          contentDigest: `sha256:${"b".repeat(64)}`,
          mediaType: "application/json",
          byteSize: 1_073_741_823n,
          scanStatus: "PASSED",
          publicationScope: "PROJECT_READERS",
          bodyState: "ATTACHED",
          createdByUserId: fixtures.userId,
          restoreGeneration: 0n,
          createdAt: new Date("2026-07-01T00:00:00.000Z"),
        },
      });

      await assert.rejects(
        repository.create(input(fixtures, fixtures.projectA, `${fixtures.prefix}-quota-new`)),
        (error: unknown) =>
          error instanceof ArtifactRepositoryError &&
          error.code === ARTIFACT_REPOSITORY_QUOTA_EXCEEDED_CODE,
      );
      assert.equal(volume.bodies.size, 0);
      assert.equal(
        await database().artifactMetadata.count({
          where: { artifactId: `${fixtures.prefix}-quota-new` },
        }),
        0,
      );
    });
  },
);

test(
  "persists retention state, retains failed bodies, and retries from durable timestamps",
  { skip: !databaseIntegrationAvailable },
  async () => {
    await withFixtures(async (fixtures) => {
      const volume = new IntegrationVolume();
      let now = new Date("2026-08-30T00:00:00.000Z");
      const repository = new ArtifactRepository(database(), {
        volume,
        artifactKey,
        backupKey,
        now: () => new Date(now.getTime()),
      });
      const artifact = await repository.create(input(fixtures));

      const planned = await repository.planDeletion({
        projectContext: createProjectContext(fixtures.projectA),
        artifactId: artifact.metadata.artifactId,
        lifecycleState: "ATTACHED",
        referenceReleasedAt: new Date("2026-07-01T00:00:00.000Z"),
        taskTerminal: true,
        hasActiveReference: false,
        deletionReason: "RETENTION_EXPIRED",
      });
      assert.equal(planned?.lifecycleState, "PENDING_DELETION");

      const restarted = new ArtifactRepository(database(), {
        volume,
        artifactKey,
        backupKey,
        now: () => new Date(now.getTime()),
      });
      const recovered = await restarted.readMetadata({
        projectContext: createProjectContext(fixtures.projectA),
        artifactId: artifact.metadata.artifactId,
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

      now = new Date("2026-10-01T00:00:00.000Z");
      volume.failDelete = true;
      const failed = await restarted.deleteBody({
        projectContext: createProjectContext(fixtures.projectA),
        artifactId: artifact.metadata.artifactId,
        lifecycleState: "ATTACHED",
        referenceReleasedAt: new Date("2025-01-01T00:00:00.000Z"),
        taskTerminal: true,
        hasActiveReference: false,
        deletionReason: "FORGED_REASON",
      });
      assert.equal(failed?.lifecycleState, "DELETE_FAILED");
      assert.equal(failed?.retryAt?.toISOString(), "2026-10-02T00:00:00.000Z");
      assert.equal(volume.bodies.size, 1);

      const failedRow = await database().artifactMetadata.findUnique({
        where: { artifactId: artifact.metadata.artifactId },
      });
      assert.equal(failedRow?.bodyState, "DELETE_FAILED");
      assert.equal(failedRow?.deletionReason, "RETENTION_EXPIRED");
      assert.equal(
        failedRow?.retryAt?.toISOString(),
        "2026-10-02T00:00:00.000Z",
      );

      await assert.rejects(
        restarted.retryDeletion({
          projectContext: createProjectContext(fixtures.projectA),
          artifactId: artifact.metadata.artifactId,
          lifecycleState: "ATTACHED",
          lastAttemptAt: new Date("2025-01-01T00:00:00.000Z"),
          deletionReason: "FORGED_REASON",
        }),
        (error: unknown) =>
          error instanceof ArtifactRepositoryError &&
          error.code === ARTIFACT_REPOSITORY_RETRY_NOT_READY_CODE,
      );

      now = new Date("2026-10-02T00:00:00.000Z");
      const retried = await restarted.retryDeletion({
        projectContext: createProjectContext(fixtures.projectA),
        artifactId: artifact.metadata.artifactId,
        lifecycleState: "ATTACHED",
        lastAttemptAt: new Date("2025-01-01T00:00:00.000Z"),
        deletionReason: "FORGED_REASON",
      });
      assert.equal(retried?.lifecycleState, "PENDING_DELETION");
      assert.equal(retried?.metadata.deletionReason, "RETENTION_EXPIRED");
    });
  },
);

test(
  "resets an ATTACHED retention start when a reference is restored",
  { skip: !databaseIntegrationAvailable },
  async () => {
    await withFixtures(async (fixtures) => {
      const volume = new IntegrationVolume();
      let now = new Date("2026-08-01T00:00:00.000Z");
      const repository = new ArtifactRepository(database(), {
        volume,
        artifactKey,
        backupKey,
        now: () => new Date(now.getTime()),
      });
      const artifact = await repository.create(input(fixtures));

      const initial = await repository.planDeletion({
        projectContext: createProjectContext(fixtures.projectA),
        artifactId: artifact.metadata.artifactId,
        lifecycleState: "ATTACHED",
        referenceReleasedAt: new Date("2026-07-01T00:00:00.000Z"),
        taskTerminal: true,
        hasActiveReference: false,
      });
      assert.equal(initial?.lifecycleState, "ATTACHED");
      const initialRow = await database().artifactMetadata.findUnique({
        where: { artifactId: artifact.metadata.artifactId },
      });
      assert.equal(
        initialRow?.referenceReleasedAt?.toISOString(),
        "2026-07-01T00:00:00.000Z",
      );

      const restored = await repository.planDeletion({
        projectContext: createProjectContext(fixtures.projectA),
        artifactId: artifact.metadata.artifactId,
        lifecycleState: "ATTACHED",
        referenceReleasedAt: new Date("2026-07-01T00:00:00.000Z"),
        taskTerminal: true,
        hasActiveReference: true,
        deletionReason: "FORGED_REASON",
      });
      assert.equal(restored?.lifecycleState, "ATTACHED");
      assert.equal(restored?.changed, true);
      assert.equal(restored?.metadata.referenceReleasedAt, null);
      const restoredRow = await database().artifactMetadata.findUnique({
        where: { artifactId: artifact.metadata.artifactId },
      });
      assert.equal(restoredRow?.referenceReleasedAt, null);

      now = new Date("2026-08-15T00:00:00.000Z");
      const releasedAgain = await repository.planDeletion({
        projectContext: createProjectContext(fixtures.projectA),
        artifactId: artifact.metadata.artifactId,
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
  },
);

test(
  "reconciles an absent body after the finalization transaction fails",
  { skip: !databaseIntegrationAvailable },
  async () => {
    await withFixtures(async (fixtures) => {
      const volume = new IntegrationVolume();
      let now = new Date("2026-08-30T00:00:00.000Z");
      let transactionCalls = 0;
      let failOnTransaction: number | null = null;
      const runInTransaction = async <T>(
        operation: (transaction: Prisma.TransactionClient) => Promise<T>,
      ): Promise<T> => {
        const call = transactionCalls + 1;
        transactionCalls = call;
        return database().$transaction(async (transaction) => {
          const result = await operation(transaction);
          if (call === failOnTransaction) {
            failOnTransaction = null;
            throw new Error("database finalization failed");
          }
          return result;
        });
      };
      const options = {
        volume,
        artifactKey,
        backupKey,
        now: () => new Date(now.getTime()),
      } as const;
      const makeRepository = () =>
        new ArtifactRepository(database(), options, runInTransaction);
      const repository = makeRepository();
      const artifact = await repository.create(input(fixtures));
      await repository.planDeletion({
        projectContext: createProjectContext(fixtures.projectA),
        artifactId: artifact.metadata.artifactId,
        lifecycleState: "ATTACHED",
        referenceReleasedAt: new Date("2026-07-01T00:00:00.000Z"),
        taskTerminal: true,
        hasActiveReference: false,
        deletionReason: "RETENTION_EXPIRED",
      });

      now = new Date("2026-10-01T00:00:00.000Z");
      failOnTransaction = transactionCalls + 2;
      await assert.rejects(
        repository.deleteBody({
          projectContext: createProjectContext(fixtures.projectA),
          artifactId: artifact.metadata.artifactId,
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
      const pendingRow = await database().artifactMetadata.findUnique({
        where: { artifactId: artifact.metadata.artifactId },
      });
      assert.equal(pendingRow?.bodyState, "PENDING_DELETION");
      assert.equal(pendingRow?.deletedAt, null);

      const reconciler = makeRepository();
      const deleted = await reconciler.deleteBody({
        projectContext: createProjectContext(fixtures.projectA),
        artifactId: artifact.metadata.artifactId,
        lifecycleState: "ATTACHED",
        referenceReleasedAt: new Date("2025-01-01T00:00:00.000Z"),
        taskTerminal: true,
        hasActiveReference: false,
        deletionReason: "FORGED_REASON",
      });
      assert.equal(deleted?.lifecycleState, "DELETED");
      assert.equal(deleted?.deletionReason, "RETENTION_EXPIRED");
      assert.equal(volume.deleteCalls, 1);
      const finalRow = await database().artifactMetadata.findUnique({
        where: { artifactId: artifact.metadata.artifactId },
      });
      assert.equal(finalRow?.bodyState, "DELETED");
      assert.equal(finalRow?.artifactKind, "VALIDATION");
      assert.equal(finalRow?.byteSize, 3n);
      assert.equal(finalRow?.createdByUserId, fixtures.userId);
      assert.equal(finalRow?.contentDigest, artifact.metadata.contentDigest);
      assert.ok(finalRow?.deletedAt instanceof Date);
      assert.equal(finalRow?.deletionReason, "RETENTION_EXPIRED");
    });
  },
);
