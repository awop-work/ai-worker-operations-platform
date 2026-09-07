import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { after, before, test } from "node:test";
import { join } from "node:path";
import { PrismaClient, type Prisma } from "@prisma/client";

import {
  createAuditEventAppendPort,
  AuditEventStore,
} from "@/src/control-server/persistence/audit-event-store.js";
import {
  ARTIFACT_CLEANUP_FAILURE_REASONS,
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

function createFixtureSchemaName(): string {
  return `awop_09_08_r6_storage_${process.pid}_${randomUUID().replaceAll("-", "")}`;
}

function quoteFixtureSchema(schema: string): string {
  assert.match(schema, /^[a-z][a-z0-9_]{0,62}$/u);
  return `"${schema}"`;
}

function fixtureDatabaseUrl(schema: string): string {
  assert.ok(testDatabaseUrl);
  const url = new URL(testDatabaseUrl);
  url.searchParams.set("schema", schema);
  return url.toString();
}

function maintenanceDatabaseUrl(): string {
  assert.ok(testDatabaseUrl);
  const url = new URL(testDatabaseUrl);
  url.searchParams.set("schema", "public");
  return url.toString();
}

function createMaintenanceClient(): PrismaClient {
  return new PrismaClient({
    datasources: { db: { url: maintenanceDatabaseUrl() } },
  });
}

function prismaCommand(): string {
  return join(
    process.cwd(),
    "node_modules",
    ".bin",
    process.platform === "win32" ? "prisma.cmd" : "prisma",
  );
}

async function dropFixtureSchema(): Promise<void> {
  const schema = fixtureSchema;
  if (schema === undefined || testDatabaseUrl === undefined) return;

  const client = createMaintenanceClient();
  try {
    await client.$connect();
    const guardRows = await client.$queryRawUnsafe<
      Array<{ triggerName: string; enabled: string }>
    >(
      `
        SELECT pg_trigger.tgname AS "triggerName", pg_trigger.tgenabled::text AS "enabled"
        FROM pg_trigger
        JOIN pg_class ON pg_class.oid = pg_trigger.tgrelid
        JOIN pg_namespace ON pg_namespace.oid = pg_class.relnamespace
        WHERE pg_namespace.nspname = $1
          AND pg_class.relname = 'audit_events'
          AND pg_trigger.tgname IN (
            'audit_events_append_only_row_guard',
            'audit_events_append_only_truncate_guard'
          )
          AND NOT pg_trigger.tgisinternal
        ORDER BY pg_trigger.tgname
      `,
      schema,
    );
    assert.deepEqual(guardRows, [
      { triggerName: "audit_events_append_only_row_guard", enabled: "O" },
      { triggerName: "audit_events_append_only_truncate_guard", enabled: "O" },
    ]);
    await client.$executeRawUnsafe(
      `DROP SCHEMA ${quoteFixtureSchema(schema)} CASCADE`,
    );
  } finally {
    fixtureSchema = undefined;
    await client.$disconnect();
  }
}

const databaseIntegrationAvailable =
  integrationOptIn && isDedicatedTestDatabaseUrl(testDatabaseUrl);

let prisma: PrismaClient | undefined;
let fixtureSequence = 0;
let fixtureSchema: string | undefined;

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
  putCalls = 0;
  failPut = false;
  deleteCalls = 0;
  failDelete = false;
  failRead = false;
  readCalls = 0;
  failReadOnCall: number | null = null;
  deleteFailuresRemaining = 0;
  failDeleteAfterRemovingBody = false;

  async put(artifactId: string, body: ArtifactEncryptedBody): Promise<void> {
    this.putCalls += 1;
    if (this.bodies.has(artifactId)) throw new Error("duplicate artifact body");
    this.bodies.set(artifactId, body);
    if (this.failPut) throw new Error("artifact body write acknowledgement failed");
  }

  async read(artifactId: string): Promise<ArtifactEncryptedBody | null> {
    this.readCalls += 1;
    const failOnThisCall = this.failReadOnCall === this.readCalls;
    if (failOnThisCall) this.failReadOnCall = null;
    if (this.failRead || failOnThisCall) {
      throw new Error("artifact body read failed");
    }
    return this.bodies.get(artifactId) ?? null;
  }

  async delete(artifactId: string): Promise<void> {
    this.deleteCalls += 1;
    if (this.failDelete || this.deleteFailuresRemaining > 0) {
      if (this.deleteFailuresRemaining > 0) this.deleteFailuresRemaining -= 1;
      throw new Error("artifact body delete failed");
    }
    this.bodies.delete(artifactId);
    if (this.failDeleteAfterRemovingBody) {
      this.failDeleteAfterRemovingBody = false;
      throw new Error("artifact body delete acknowledgement failed");
    }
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

async function withFixtures(
  operation: (fixtures: Fixtures) => Promise<void>,
): Promise<void> {
  const fixtures = createFixtures();
  await insertFixtures(fixtures);
  await operation(fixtures);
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
  const schema = createFixtureSchemaName();
  const adminClient = createMaintenanceClient();
  try {
    await adminClient.$connect();
    await adminClient.$executeRawUnsafe(
      `CREATE SCHEMA ${quoteFixtureSchema(schema)}`,
    );
    fixtureSchema = schema;
    execFileSync(
      prismaCommand(),
      ["migrate", "deploy", "--schema=prisma"],
      {
        cwd: process.cwd(),
        env: { ...process.env, DATABASE_URL: fixtureDatabaseUrl(schema) },
        stdio: "ignore",
      },
    );
    prisma = new PrismaClient({
      datasources: { db: { url: fixtureDatabaseUrl(schema) } },
    });
    await prisma.$connect();
  } catch (error: unknown) {
    try {
      await prisma?.$disconnect();
      prisma = undefined;
      await adminClient.$executeRawUnsafe(
        `DROP SCHEMA ${quoteFixtureSchema(schema)} CASCADE`,
      );
      fixtureSchema = undefined;
    } catch {
      // Preserve the setup failure; a later dedicated gate can clean the
      // uniquely named fixture schema if setup cleanup is interrupted.
    }
    throw error;
  } finally {
    await adminClient.$disconnect();
  }
});

after(async () => {
  const connectedClient = prisma;
  prisma = undefined;
  if (connectedClient !== undefined) await connectedClient.$disconnect();
  await dropFixtureSchema();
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
  "R10 does not write a Volume body when the staging transaction faults",
  { skip: !databaseIntegrationAvailable },
  async () => {
    await withFixtures(async (fixtures) => {
      const volume = new IntegrationVolume();
      const cleanupClient = new Proxy(database(), {
        get(target, property, receiver) {
          if (property === "$transaction") {
            return async () => {
              throw new Error("staging transaction failed");
            };
          }
          return Reflect.get(target, property, receiver);
        },
      }) as PrismaClient;
      const repository = createArtifactRepository(database(), {
        volume,
        artifactKey,
        backupKey,
        cleanupClient,
      });
      const artifactId = `${fixtures.prefix}-r10-staging-fault`;

      await assert.rejects(
        () => repository.create(input(fixtures, fixtures.projectA, artifactId)),
        (error: unknown) =>
          error instanceof ArtifactRepositoryError &&
          error.code === ARTIFACT_REPOSITORY_STORE_UNAVAILABLE_CODE,
      );
      assert.equal(volume.putCalls, 0);
      assert.equal(volume.bodies.size, 0);
      assert.equal(
        await database().artifactMetadata.findUnique({ where: { artifactId } }),
        null,
      );
      assert.equal(
        await database().artifactCleanupRecovery.findUnique({
          where: { artifactId },
        }),
        null,
      );
    });
  },
);

test(
  "R10 commits a normal owner outside the active cleanup fence",
  { skip: !databaseIntegrationAvailable },
  async () => {
    await withFixtures(async (fixtures) => {
      const volume = new IntegrationVolume();
      const repository = createArtifactRepository(database(), {
        volume,
        artifactKey,
        backupKey,
        cleanupClient: database(),
      });
      const artifact = await repository.create(
        input(fixtures, fixtures.projectA, `${fixtures.prefix}-r10-commit`),
      );
      const owner = await database().artifactCleanupRecovery.findUnique({
        where: { artifactId: artifact.metadata.artifactId },
      });
      assert.equal(owner?.cleanupState, "COMMITTED");
      assert.equal(owner?.retryAt, null);
      assert.ok(owner?.completedAt instanceof Date);
      assert.deepEqual(
        await repository.listCleanup({
          projectContext: createProjectContext(fixtures.projectA),
        }),
        [],
      );
      assert.equal(volume.putCalls, 1);
      assert.equal(volume.bodies.size, 1);
      assert.equal(
        (await database().artifactMetadata.findUnique({
          where: { artifactId: artifact.metadata.artifactId },
        }))?.bodyState,
        "ATTACHED",
      );
    });
  },
);

test(
  "R10 rolls back Metadata after the body put and completes durable compensation",
  { skip: !databaseIntegrationAvailable },
  async () => {
    await withFixtures(async (fixtures) => {
      const volume = new IntegrationVolume();
      const auditStore = new AuditEventStore(database());
      const rollbackRunner = async <T>(
        operation: (transaction: Prisma.TransactionClient) => Promise<T>,
      ): Promise<T> =>
        database().$transaction(async (transaction) => {
          const result = await operation(transaction);
          void result;
          throw new Error("metadata transaction rolled back");
        });
      const repository = new ArtifactRepository(
        database(),
        {
          volume,
          artifactKey,
          backupKey,
          cleanupClient: database(),
          cleanupAuditAppendPort: createAuditEventAppendPort(auditStore),
        },
        rollbackRunner,
      );
      const artifactId = `${fixtures.prefix}-r10-rollback`;

      await assert.rejects(
        () => repository.create(input(fixtures, fixtures.projectA, artifactId)),
        (error: unknown) =>
          error instanceof ArtifactRepositoryError &&
          error.code === ARTIFACT_REPOSITORY_STORE_UNAVAILABLE_CODE,
      );
      assert.equal(volume.putCalls, 1);
      assert.equal(volume.deleteCalls, 1);
      assert.equal(volume.bodies.size, 0);
      assert.equal(
        await database().artifactMetadata.findUnique({ where: { artifactId } }),
        null,
      );
      assert.equal(
        (await database().artifactCleanupRecovery.findUnique({
          where: { artifactId },
        }))?.cleanupState,
        "COMPLETED",
      );
    });
  },
);

test(
  "R10 restart reconciles STAGING according to committed Metadata presence",
  { skip: !databaseIntegrationAvailable },
  async () => {
    await withFixtures(async (fixtures) => {
      const volume = new IntegrationVolume();
      const repository = createArtifactRepository(database(), {
        volume,
        artifactKey,
        backupKey,
        cleanupClient: database(),
      });
      const artifact = await repository.create(
        input(fixtures, fixtures.projectA, `${fixtures.prefix}-r10-restart`),
      );
      const artifactId = artifact.metadata.artifactId;
      await database().artifactMetadata.delete({ where: { artifactId } });
      await database().artifactCleanupRecovery.update({
        where: { artifactId },
        data: {
          cleanupState: "STAGING",
          lastAttemptAt: null,
          retryAt: null,
          completedAt: null,
          failureReason: null,
          auditRecorded: false,
          version: { increment: 1 },
        },
      });

      const restarted = createArtifactRepository(database(), {
        volume,
        artifactKey,
        backupKey,
        cleanupClient: database(),
      });
      const listed = await restarted.listCleanup({
        projectContext: createProjectContext(fixtures.projectA),
      });
      assert.equal(listed.length, 1);
      assert.equal(listed[0]?.cleanupState, "STAGING");
      const recovered = await restarted.recoverPendingCleanup({
        projectContext: createProjectContext(fixtures.projectA),
      });
      assert.equal(recovered[0]?.cleanupState, "COMPLETED");
      assert.equal(volume.deleteCalls, 1);
      assert.equal(volume.bodies.size, 0);
      assert.equal(
        (await database().artifactCleanupRecovery.findUnique({
          where: { artifactId },
        }))?.cleanupState,
        "COMPLETED",
      );
    });
  },
);

test(
  "R10 restart preserves a staged body when committed Metadata is present",
  { skip: !databaseIntegrationAvailable },
  async () => {
    await withFixtures(async (fixtures) => {
      const volume = new IntegrationVolume();
      const repository = createArtifactRepository(database(), {
        volume,
        artifactKey,
        backupKey,
        cleanupClient: database(),
      });
      const artifact = await repository.create(
        input(fixtures, fixtures.projectA, `${fixtures.prefix}-r10-commit-reconcile`),
      );
      const artifactId = artifact.metadata.artifactId;
      await database().artifactCleanupRecovery.update({
        where: { artifactId },
        data: {
          cleanupState: "STAGING",
          lastAttemptAt: null,
          retryAt: null,
          completedAt: null,
          failureReason: null,
          auditRecorded: false,
          version: { increment: 1 },
        },
      });

      const recovered = await repository.retryCleanup({
        projectContext: createProjectContext(fixtures.projectA),
        artifactId,
      });
      assert.equal(recovered?.cleanupState, "COMMITTED");
      assert.equal(recovered?.changed, true);
      assert.equal(volume.deleteCalls, 0);
      assert.equal(volume.bodies.size, 1);
      assert.equal(
        (await database().artifactCleanupRecovery.findUnique({
          where: { artifactId },
        }))?.cleanupState,
        "COMMITTED",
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
  "rejects cancel after DELETE_FAILED removes the body and reconciles on retry",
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

      await repository.planDeletion({
        projectContext: createProjectContext(fixtures.projectA),
        artifactId: artifact.metadata.artifactId,
        lifecycleState: "ATTACHED",
        referenceReleasedAt: new Date("2026-07-01T00:00:00.000Z"),
        taskTerminal: true,
        hasActiveReference: false,
      });

      now = new Date("2026-10-01T00:00:00.000Z");
      volume.failDeleteAfterRemovingBody = true;
      const failed = await repository.deleteBody({
        projectContext: createProjectContext(fixtures.projectA),
        artifactId: artifact.metadata.artifactId,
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
          projectContext: createProjectContext(fixtures.projectA),
          artifactId: artifact.metadata.artifactId,
          lifecycleState: "ATTACHED",
          referenceRestored: true,
        }),
        (error: unknown) =>
          error instanceof ArtifactRepositoryError &&
          error.code === "ARTIFACT_REPOSITORY_LIFECYCLE_INVALID",
      );
      const stillFailed = await database().artifactMetadata.findUnique({
        where: { artifactId: artifact.metadata.artifactId },
      });
      assert.equal(stillFailed?.bodyState, "DELETE_FAILED");
      assert.equal(stillFailed?.deletionReason, "RETENTION_EXPIRED");

      now = new Date("2026-10-02T00:00:00.000Z");
      const retried = await repository.retryDeletion({
        projectContext: createProjectContext(fixtures.projectA),
        artifactId: artifact.metadata.artifactId,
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
        projectContext: createProjectContext(fixtures.projectA),
        artifactId: artifact.metadata.artifactId,
        lifecycleState: "ATTACHED",
        taskTerminal: true,
        hasActiveReference: false,
        deletionReason: "FORGED_REASON",
      });
      assert.equal(reconciled?.lifecycleState, "DELETED");
      assert.equal(volume.deleteCalls, 1);
      const deleted = await database().artifactMetadata.findUnique({
        where: { artifactId: artifact.metadata.artifactId },
      });
      assert.equal(deleted?.bodyState, "DELETED");
      assert.ok(deleted?.deletedAt instanceof Date);
    });
  },
);

test(
  "R9 durably records Volume read and verification uncertainty",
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
      volume.failRead = true;
      const initialReadFailure = await repository.deleteBody({
        projectContext: createProjectContext(fixtures.projectA),
        artifactId: artifact.metadata.artifactId,
        lifecycleState: "PENDING_DELETION",
        taskTerminal: true,
        hasActiveReference: false,
      });
      assert.equal(initialReadFailure?.lifecycleState, "DELETE_FAILED");
      assert.equal(
        initialReadFailure?.audit?.eventKind,
        "ARTIFACT_DELETION_FAILED",
      );
      assert.equal(
        initialReadFailure?.retryAt?.toISOString(),
        "2026-10-02T00:00:00.000Z",
      );
      assert.equal(volume.deleteCalls, 0);
      assert.equal(volume.bodies.size, 1);
      assert.equal(
        (
          await database().artifactMetadata.findUnique({
            where: { artifactId: artifact.metadata.artifactId },
          })
        )?.bodyState,
        "DELETE_FAILED",
      );

      volume.failRead = false;
      now = new Date("2026-10-02T00:00:00.000Z");
      const retried = await repository.retryDeletion({
        projectContext: createProjectContext(fixtures.projectA),
        artifactId: artifact.metadata.artifactId,
        lifecycleState: "DELETE_FAILED",
      });
      assert.equal(retried?.lifecycleState, "PENDING_DELETION");

      volume.failReadOnCall = volume.readCalls + 2;
      const verificationFailure = await repository.deleteBody({
        projectContext: createProjectContext(fixtures.projectA),
        artifactId: artifact.metadata.artifactId,
        lifecycleState: "PENDING_DELETION",
        taskTerminal: true,
        hasActiveReference: false,
      });
      assert.equal(verificationFailure?.lifecycleState, "DELETE_FAILED");
      assert.equal(
        verificationFailure?.audit?.eventKind,
        "ARTIFACT_DELETION_FAILED",
      );
      assert.equal(
        verificationFailure?.retryAt?.toISOString(),
        "2026-10-03T00:00:00.000Z",
      );
      assert.equal(volume.deleteCalls, 1);
      assert.equal(volume.bodies.size, 0);
      const failedRow = await database().artifactMetadata.findUnique({
        where: { artifactId: artifact.metadata.artifactId },
      });
      assert.equal(failedRow?.bodyState, "DELETE_FAILED");
      assert.equal(
        failedRow?.retryAt?.toISOString(),
        "2026-10-03T00:00:00.000Z",
      );
    });
  },
);

test(
  "R9 keeps DELETE_FAILED durable across retry read and delete faults",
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

      await repository.planDeletion({
        projectContext: createProjectContext(fixtures.projectA),
        artifactId: artifact.metadata.artifactId,
        lifecycleState: "ATTACHED",
        referenceReleasedAt: new Date("2026-07-01T00:00:00.000Z"),
        taskTerminal: true,
        hasActiveReference: false,
      });

      now = new Date("2026-10-01T00:00:00.000Z");
      volume.failDelete = true;
      const initialDeleteFailure = await repository.deleteBody({
        projectContext: createProjectContext(fixtures.projectA),
        artifactId: artifact.metadata.artifactId,
        lifecycleState: "PENDING_DELETION",
        taskTerminal: true,
        hasActiveReference: false,
      });
      assert.equal(initialDeleteFailure?.lifecycleState, "DELETE_FAILED");

      now = new Date("2026-10-02T00:00:00.000Z");
      volume.failRead = true;
      const retryReadFailure = await repository.retryDeletion({
        projectContext: createProjectContext(fixtures.projectA),
        artifactId: artifact.metadata.artifactId,
        lifecycleState: "DELETE_FAILED",
      });
      assert.equal(retryReadFailure?.lifecycleState, "DELETE_FAILED");
      assert.equal(
        retryReadFailure?.audit?.eventKind,
        "ARTIFACT_DELETION_FAILED",
      );
      assert.equal(
        retryReadFailure?.retryAt?.toISOString(),
        "2026-10-03T00:00:00.000Z",
      );
      assert.equal(volume.deleteCalls, 1);
      assert.equal(volume.bodies.size, 1);

      await assert.rejects(
        repository.deleteBody({
          projectContext: createProjectContext(fixtures.projectA),
          artifactId: artifact.metadata.artifactId,
          lifecycleState: "DELETE_FAILED",
          taskTerminal: true,
          hasActiveReference: false,
        }),
        (error: unknown) =>
          error instanceof ArtifactRepositoryError &&
          error.code === "ARTIFACT_REPOSITORY_LIFECYCLE_INVALID",
      );

      volume.failRead = false;
      now = new Date("2026-10-03T00:00:00.000Z");
      const retried = await repository.retryDeletion({
        projectContext: createProjectContext(fixtures.projectA),
        artifactId: artifact.metadata.artifactId,
        lifecycleState: "DELETE_FAILED",
      });
      assert.equal(retried?.lifecycleState, "PENDING_DELETION");

      const retryDeleteFailure = await repository.deleteBody({
        projectContext: createProjectContext(fixtures.projectA),
        artifactId: artifact.metadata.artifactId,
        lifecycleState: "PENDING_DELETION",
        taskTerminal: true,
        hasActiveReference: false,
      });
      assert.equal(retryDeleteFailure?.lifecycleState, "DELETE_FAILED");
      assert.equal(
        retryDeleteFailure?.audit?.eventKind,
        "ARTIFACT_DELETION_FAILED",
      );
      assert.equal(
        retryDeleteFailure?.retryAt?.toISOString(),
        "2026-10-04T00:00:00.000Z",
      );
      assert.equal(volume.deleteCalls, 2);
      assert.equal(volume.bodies.size, 1);
      const failedRow = await database().artifactMetadata.findUnique({
        where: { artifactId: artifact.metadata.artifactId },
      });
      assert.equal(failedRow?.bodyState, "DELETE_FAILED");
      assert.equal(
        failedRow?.retryAt?.toISOString(),
        "2026-10-04T00:00:00.000Z",
      );
    });
  },
);

test(
  "keeps DELETE_FAILED unchanged when Volume read fails during cancel",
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

      await repository.planDeletion({
        projectContext: createProjectContext(fixtures.projectA),
        artifactId: artifact.metadata.artifactId,
        lifecycleState: "ATTACHED",
        referenceReleasedAt: new Date("2026-07-01T00:00:00.000Z"),
        taskTerminal: true,
        hasActiveReference: false,
      });
      now = new Date("2026-10-01T00:00:00.000Z");
      volume.failDelete = true;
      const failed = await repository.deleteBody({
        projectContext: createProjectContext(fixtures.projectA),
        artifactId: artifact.metadata.artifactId,
        lifecycleState: "PENDING_DELETION",
        referenceReleasedAt: new Date("2025-01-01T00:00:00.000Z"),
        taskTerminal: true,
        hasActiveReference: false,
        deletionReason: "FORGED_REASON",
      });
      assert.equal(failed?.lifecycleState, "DELETE_FAILED");
      const failedRow = await database().artifactMetadata.findUnique({
        where: { artifactId: artifact.metadata.artifactId },
      });
      assert.ok(failedRow);
      const failedVersion = failedRow.version;
      const failedUpdatedAt = failedRow.updatedAt.toISOString();
      const failedRetryAt = failedRow.retryAt?.toISOString();

      volume.failRead = true;
      await assert.rejects(
        repository.cancelDeletion({
          projectContext: createProjectContext(fixtures.projectA),
          artifactId: artifact.metadata.artifactId,
          lifecycleState: "ATTACHED",
          referenceRestored: true,
        }),
        (error: unknown) =>
          error instanceof ArtifactRepositoryError &&
          error.code === ARTIFACT_REPOSITORY_STORE_UNAVAILABLE_CODE,
      );
      const unchanged = await database().artifactMetadata.findUnique({
        where: { artifactId: artifact.metadata.artifactId },
      });
      assert.equal(unchanged?.bodyState, "DELETE_FAILED");
      assert.equal(unchanged?.version, failedVersion);
      assert.equal(unchanged?.updatedAt.toISOString(), failedUpdatedAt);
      assert.equal(unchanged?.retryAt?.toISOString(), failedRetryAt);

      volume.failRead = false;
      const restored = await repository.cancelDeletion({
        projectContext: createProjectContext(fixtures.projectA),
        artifactId: artifact.metadata.artifactId,
        lifecycleState: "DELETE_FAILED",
        referenceRestored: true,
      });
      assert.equal(restored?.lifecycleState, "ATTACHED");
      assert.equal(restored?.metadata.referenceReleasedAt, null);
      assert.equal(volume.bodies.size, 1);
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
        cleanupClient: database(),
        cleanupAuditAppendPort: createAuditEventAppendPort(
          new AuditEventStore(database()),
        ),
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

test(
  "R6 retries durable rollback cleanup across Volume and database faults",
  { skip: !databaseIntegrationAvailable },
  async () => {
    await withFixtures(async (fixtures) => {
      const volume = new IntegrationVolume();
      volume.failDelete = true;
      let now = new Date("2026-09-01T00:00:00.000Z");
      let cleanupTransactionCalls = 0;
      let failOnCleanupTransaction: number | null = null;
      const cleanupClient = new Proxy(database(), {
        get(target, property, receiver) {
          if (property === "$transaction") {
            return (
              operation: (
                transaction: Prisma.TransactionClient,
              ) => Promise<unknown>,
            ) =>
              target.$transaction(async (transaction) => {
                const call = cleanupTransactionCalls + 1;
                cleanupTransactionCalls = call;
                const result = await operation(transaction);
                if (call === failOnCleanupTransaction) {
                  failOnCleanupTransaction = null;
                  throw new Error("cleanup database finalization failed");
                }
                return result;
              });
          }
          return Reflect.get(target, property, receiver);
        },
      }) as PrismaClient;
      const auditStore = new AuditEventStore(database());
      const options = {
        volume,
        artifactKey,
        backupKey,
        now: () => new Date(now.getTime()),
        cleanupClient,
        cleanupAuditAppendPort: createAuditEventAppendPort(auditStore),
      } as const;
      const rollbackRunner = async <T>(
        operation: (transaction: Prisma.TransactionClient) => Promise<T>,
      ): Promise<T> =>
        database().$transaction(async (transaction) => {
          await operation(transaction);
          throw new Error("intentional cleanup source rollback");
        });
      const repository = new ArtifactRepository(
        database(),
        options,
        rollbackRunner,
      );
      const artifactId = `${fixtures.prefix}-r6-fault-artifact`;

      await assert.rejects(
        () => repository.create(input(fixtures, fixtures.projectA, artifactId)),
        (error: unknown) =>
          error instanceof ArtifactRepositoryError &&
          error.code === ARTIFACT_REPOSITORY_STORE_UNAVAILABLE_CODE,
      );
      // Initial compensation: outer rollback attempts to delete the body and
      // fails, leaving the durable cleanup record behind.
      assert.equal(volume.deleteCalls, 1);
      assert.equal(volume.bodies.size, 1);
      const scheduled = await database().artifactCleanupRecovery.findUnique({
        where: { artifactId },
      });
      assert.equal(scheduled?.cleanupState, "DELETE_FAILED");
      assert.equal(
        scheduled?.retryAt?.toISOString(),
        "2026-09-02T00:00:00.000Z",
      );

      now = new Date("2026-09-02T00:00:00.000Z");
      const failedVolumeRetry = await repository.recoverPendingCleanup({
        projectContext: createProjectContext(fixtures.projectA),
      });
      // Retry 1: the first durable cleanup retry attempts the Volume delete
      // and fails again, recording the first RETRIED audit event.
      assert.equal(volume.deleteCalls, 2);
      assert.equal(failedVolumeRetry[0]?.cleanupState, "DELETE_FAILED");
      assert.equal(volume.bodies.size, 1);
      assert.equal(
        failedVolumeRetry[0]?.record.retryAt?.toISOString(),
        "2026-09-03T00:00:00.000Z",
      );

      volume.failDelete = false;
      now = new Date("2026-09-03T00:00:00.000Z");
      // Retry 2: this retry first transitions DELETE_FAILED -> PENDING,
      // records a second RETRIED audit event, deletes the Volume body, and
      // only then runs the PENDING -> COMPLETED transaction.
      // Retry 2 opens one transaction for the state transition, one for the
      // R8 committed-Metadata fence, and one for finalization. Inject the
      // fault into the intended finalization transaction.
      failOnCleanupTransaction = cleanupTransactionCalls + 3;
      await assert.rejects(
        () =>
          repository.recoverPendingCleanup({
            projectContext: createProjectContext(fixtures.projectA),
          }),
        (error: unknown) =>
          error instanceof ArtifactRepositoryError &&
          error.code === ARTIFACT_REPOSITORY_STORE_UNAVAILABLE_CODE,
      );
      // The body delete succeeds, but database finalization fails. The
      // durable PENDING record keeps this retry eligible for recovery.
      assert.equal(volume.deleteCalls, 3);
      assert.equal(volume.bodies.size, 0);
      const pending = await database().artifactCleanupRecovery.findUnique({
        where: { artifactId },
      });
      assert.equal(pending?.cleanupState, "PENDING");
      assert.equal(pending?.retryAt?.toISOString(), "2026-09-03T00:00:00.000Z");

      // Retry 3: the final retry records a third RETRIED audit event, observes
      // the absent body, and commits cleanup completion without another delete.
      const recovered = await repository.recoverPendingCleanup({
        projectContext: createProjectContext(fixtures.projectA),
      });
      assert.equal(recovered[0]?.cleanupState, "COMPLETED");
      assert.equal(volume.deleteCalls, 3);
      const completed = await database().artifactCleanupRecovery.findUnique({
        where: { artifactId },
      });
      assert.equal(completed?.cleanupState, "COMPLETED");
      assert.equal(completed?.retryAt, null);
      const events = await database().auditEvent.findMany({
        where: { projectId: fixtures.projectA, subjectId: artifactId },
        orderBy: { sequence: "asc" },
        select: { eventKind: true },
      });
      assert.deepEqual(
        events.map((event) => event.eventKind),
        [
          "ARTIFACT_DELETION_PLANNED",
          "ARTIFACT_DELETION_FAILED",
          "ARTIFACT_DELETION_RETRIED",
          "ARTIFACT_DELETION_FAILED",
          "ARTIFACT_DELETION_RETRIED",
          "ARTIFACT_DELETION_RETRIED",
          "ARTIFACT_DELETION_SUCCEEDED",
        ],
      );
    });
  },
);

test(
  "R8 rejects re-share while cleanup ownership is active",
  { skip: !databaseIntegrationAvailable },
  async () => {
    await withFixtures(async (fixtures) => {
      const volume = new IntegrationVolume();
      volume.failDelete = true;
      const now = new Date("2026-09-01T00:00:00.000Z");
      const auditStore = new AuditEventStore(database());
      const options = {
        volume,
        artifactKey,
        backupKey,
        now: () => new Date(now.getTime()),
        cleanupClient: database(),
        cleanupAuditAppendPort: createAuditEventAppendPort(auditStore),
      } as const;
      const rollbackRunner = async <T>(
        operation: (transaction: Prisma.TransactionClient) => Promise<T>,
      ): Promise<T> =>
        database().$transaction(async (transaction) => {
          await operation(transaction);
          throw new Error("intentional cleanup source rollback");
        });
      const repository = new ArtifactRepository(
        database(),
        options,
        rollbackRunner,
      );
      const artifactId = `${fixtures.prefix}-r8-fence-artifact`;

      await assert.rejects(
        () => repository.create(input(fixtures, fixtures.projectA, artifactId)),
        (error: unknown) =>
          error instanceof ArtifactRepositoryError &&
          error.code === ARTIFACT_REPOSITORY_STORE_UNAVAILABLE_CODE,
      );
      assert.equal(volume.deleteCalls, 1);
      assert.equal(volume.bodies.size, 1);
      assert.equal(
        await database().artifactMetadata.count({ where: { artifactId } }),
        0,
      );

      const active = await database().artifactCleanupRecovery.findUnique({
        where: { artifactId },
      });
      assert.equal(active?.projectId, fixtures.projectA);
      assert.equal(active?.cleanupState, "DELETE_FAILED");

      await assert.rejects(
        () => repository.create(input(fixtures, fixtures.projectA, artifactId)),
        (error: unknown) =>
          error instanceof ArtifactRepositoryError &&
          error.code === "ARTIFACT_REPOSITORY_LIFECYCLE_INVALID",
      );
      assert.equal(volume.deleteCalls, 1);
      assert.equal(volume.bodies.size, 1);
      assert.equal(
        await database().artifactMetadata.count({ where: { artifactId } }),
        0,
      );

      assert.equal(
        await repository.retryCleanup({
          projectContext: createProjectContext(fixtures.projectB),
          artifactId,
        }),
        null,
      );
      assert.equal(volume.deleteCalls, 1);
      assert.equal(
        (await database().artifactCleanupRecovery.findUnique({
          where: { artifactId },
        }))?.cleanupState,
        "DELETE_FAILED",
      );
    });
  },
);

test(
  "R8 does not delete a body when cleanup finds committed Metadata",
  { skip: !databaseIntegrationAvailable },
  async () => {
    await withFixtures(async (fixtures) => {
      const volume = new IntegrationVolume();
      const now = new Date("2026-09-02T00:00:00.000Z");
      const auditStore = new AuditEventStore(database());
      const repository = new ArtifactRepository(database(), {
        volume,
        artifactKey,
        backupKey,
        now: () => new Date(now.getTime()),
        cleanupClient: database(),
        cleanupAuditAppendPort: createAuditEventAppendPort(auditStore),
      });
      const artifact = await repository.create(
        input(fixtures, fixtures.projectA, `${fixtures.prefix}-r8-committed`),
      );
      const scheduledAt = new Date("2026-09-01T00:00:00.000Z");
      await database().artifactCleanupRecovery.update({
        where: { artifactId: artifact.metadata.artifactId },
        data: {
          cleanupState: "DELETE_FAILED",
          scheduledAt,
          lastAttemptAt: scheduledAt,
          retryAt: scheduledAt,
          completedAt: null,
          failureReason: "COMPENSATION_DELETE_FAILED",
          auditRecorded: true,
          updatedAt: scheduledAt,
          version: { increment: 1 },
        },
      });

      const result = await repository.retryCleanup({
        projectContext: createProjectContext(fixtures.projectA),
        artifactId: artifact.metadata.artifactId,
      });
      assert.equal(result?.cleanupState, "DELETE_FAILED");
      assert.equal(
        result?.record.failureReason,
        ARTIFACT_CLEANUP_FAILURE_REASONS.COMMITTED_ARTIFACT_METADATA_PRESENT,
      );
      assert.equal(volume.deleteCalls, 0);
      assert.equal(volume.bodies.size, 1);
      assert.equal(
        (await database().artifactMetadata.findUnique({
          where: { artifactId: artifact.metadata.artifactId },
        }))?.bodyState,
        "ATTACHED",
      );
      assert.equal(
        (
          await database().artifactCleanupRecovery.findUnique({
            where: { artifactId: artifact.metadata.artifactId },
          })
        )?.retryAt?.toISOString(),
        "2026-09-03T00:00:00.000Z",
      );
      const events = await database().auditEvent.findMany({
        where: {
          projectId: fixtures.projectA,
          subjectId: artifact.metadata.artifactId,
        },
        orderBy: { sequence: "asc" },
        select: { eventKind: true },
      });
      assert.deepEqual(
        events.map((event) => event.eventKind),
        ["ARTIFACT_DELETION_RETRIED", "ARTIFACT_DELETION_FAILED"],
      );
    });
  },
);
