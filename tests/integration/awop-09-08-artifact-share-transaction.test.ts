import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { after, before, test } from "node:test";
import { join } from "node:path";
import { PrismaClient, type Prisma } from "@prisma/client";

import {
  ArtifactShareIngress,
  ArtifactShareIngressError,
  type ArtifactShareIngressInput,
  type ArtifactShareTransactionRunner,
} from "@/src/control-server/artifact/artifact-share-ingress.js";
import {
  createAuditEventAppendPort,
  AuditEventStore,
} from "@/src/control-server/persistence/audit-event-store.js";
import type {
  AuditEventAppendPort,
  AuditEventRecord,
} from "@/src/control-server/audit/audit-event-contract.js";
import {
  ArtifactRepositoryError,
  createArtifactRepository,
  createTransactionBoundArtifactRepository,
  type ArtifactEncryptedBody,
  type ArtifactEncryptionKey,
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
  return `awop_09_08_r6_${process.pid}_${randomUUID().replaceAll("-", "")}`;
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
  projectId: string;
  requestId: string;
  contractRootId: string;
  contractVersionId: string;
  taskPlanId: string;
  taskId: string;
  generation: number;
}>;

let fixtures: Fixtures | undefined;

function database(): PrismaClient {
  if (prisma === undefined) throw new Error("Database integration is disabled.");
  return prisma;
}

function nextId(kind: string): string {
  fixtureSequence += 1;
  return `awop-09-08-r3-${process.pid}-${Date.now()}-${fixtureSequence}-${kind}`;
}

function nextGithubId(): bigint {
  fixtureSequence += 1;
  return BigInt(Date.now()) * 1_000_000n + BigInt(process.pid) * 1_000n + BigInt(fixtureSequence);
}

function createFixtures(): Fixtures {
  fixtureSequence += 1;
  const prefix = `awop-09-08-r3-${process.pid}-${Date.now()}-${fixtureSequence}`;
  const id = (kind: string): string => `${prefix}-${kind}`;
  return {
    prefix,
    userId: id("user"),
    projectId: id("project"),
    requestId: id("request"),
    contractRootId: id("contract-root"),
    contractVersionId: id("contract-version"),
    taskPlanId: id("task-plan"),
    taskId: id("task"),
    generation: Date.now() * 1_000 + (process.pid % 1_000),
  };
}

class IntegrationVolume implements ArtifactVolume {
  readonly bodies = new Map<string, ArtifactEncryptedBody>();
  putCalls = 0;
  deleteCalls = 0;
  failPut = false;
  failDelete = false;
  deleteFailuresRemaining = 0;

  async put(artifactId: string, body: ArtifactEncryptedBody): Promise<void> {
    this.putCalls += 1;
    if (this.failPut) throw new Error("artifact body write failed");
    this.bodies.set(artifactId, body);
  }

  async read(artifactId: string): Promise<ArtifactEncryptedBody | null> {
    return this.bodies.get(artifactId) ?? null;
  }

  async delete(artifactId: string): Promise<void> {
    this.deleteCalls += 1;
    if (this.failDelete || this.deleteFailuresRemaining > 0) {
      if (this.deleteFailuresRemaining > 0) this.deleteFailuresRemaining -= 1;
      throw new Error("artifact body compensation failed");
    }
    this.bodies.delete(artifactId);
  }
}

class FailingAuditPort implements AuditEventAppendPort {
  async append(): Promise<AuditEventRecord> {
    throw new Error("audit append failed");
  }
}

const artifactKey: ArtifactEncryptionKey = {
  key: new Uint8Array(32).fill(41),
  version: "artifact-r3-v1",
};
const backupKey: ArtifactEncryptionKey = {
  key: new Uint8Array(32).fill(42),
  version: "backup-r3-v1",
};

async function execute(
  statement: string,
  ...values: unknown[]
): Promise<void> {
  await database().$executeRawUnsafe(statement, ...values);
}

async function insertFixtures(value: Fixtures): Promise<void> {
  await database().user.create({
    data: {
      userId: value.userId,
      githubNumericId: nextGithubId(),
      githubAccountName: value.userId,
      displayName: "AWOP artifact transaction integration",
    },
  });
  await database().project.create({
    data: {
      projectId: value.projectId,
      name: value.projectId,
      createdByUserId: value.userId,
    },
  });
  await execute(
    `INSERT INTO restore_generations (generation, activated_at, reason_code)
     VALUES ($1, CURRENT_TIMESTAMP, 'AWOP_09_08_R3_INTEGRATION')`,
    BigInt(value.generation),
  );
  await execute(
    `INSERT INTO requests (request_id, project_id, requester_user_id, status, updated_at)
     VALUES ($1, $2, $3, 'AWAITING_REQUESTER_APPROVAL', CURRENT_TIMESTAMP)`,
    value.requestId,
    value.projectId,
    value.userId,
  );
  await execute(
    `INSERT INTO contract_roots (contract_root_id, project_id, request_id, requester_user_id)
     VALUES ($1, $2, $3, $4)`,
    value.contractRootId,
    value.projectId,
    value.requestId,
    value.userId,
  );
  await execute(
    `INSERT INTO contract_versions (
       contract_version_id, project_id, contract_root_id, version_number,
       goal, acceptance_criteria, scope, forbidden_scope, constraints,
       non_goals, validation_requirements, known_risks, human_gate_conditions,
       evidence_refs, content_digest, created_by_user_id
     ) VALUES ($1, $2, $3, 1, 'Artifact transaction fixture', '[]'::jsonb,
       '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, '[]'::jsonb,
       '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, $4, $5)`,
    value.contractVersionId,
    value.projectId,
    value.contractRootId,
    `sha256:${"d".repeat(64)}`,
    value.userId,
  );
  await execute(
    `INSERT INTO task_plans (
       task_plan_id, project_id, request_id, approved_contract_version_id,
       revision_number, status, scope, created_by_user_id, updated_at
     ) VALUES ($1, $2, $3, $4, 1, 'READY', '[]'::jsonb, $5, CURRENT_TIMESTAMP)`,
    value.taskPlanId,
    value.projectId,
    value.requestId,
    value.contractVersionId,
    value.userId,
  );
  await execute(
    `INSERT INTO tasks (
       task_id, project_id, task_plan_id, title, task_kind, display_state,
       scope, created_by_user_id, updated_at
     ) VALUES ($1, $2, $3, 'Artifact transaction fixture', 'IMPLEMENT', 'READY',
       '[]'::jsonb, $4, CURRENT_TIMESTAMP)`,
    value.taskId,
    value.projectId,
    value.taskPlanId,
    value.userId,
  );
}

function shareInput(
  value: Fixtures,
  artifactId: string,
  auditEventId: string,
  overrides: Record<string, unknown> = {},
): ArtifactShareIngressInput {
  return {
    projectContext: createProjectContext(value.projectId),
    projectId: value.projectId,
    previewId: `${artifactId}-preview`,
    artifactId,
    taskId: value.taskId,
    artifactKind: "CODE_SNIPPET",
    mediaType: "text/plain",
    body: new TextEncoder().encode("transaction-bound artifact"),
    scanStatus: "PASSED",
    publicationScope: "PROJECT_READERS",
    createdByUserId: value.userId,
    restoreGeneration: value.generation,
    createdAt: new Date("2026-09-06T00:00:00.000Z"),
    auditEventId,
    confirmed: true,
    ...overrides,
  } as ArtifactShareIngressInput;
}

function createIngress(
  volume: IntegrationVolume,
  auditAppendPort: AuditEventAppendPort,
  factoryTransactions: Prisma.TransactionClient[],
  transactionRunner?: ArtifactShareTransactionRunner,
  now?: () => Date,
  cleanupClient: PrismaClient = database(),
): ArtifactShareIngress {
  const options = {
    volume,
    artifactKey,
    backupKey,
    cleanupClient,
    cleanupAuditAppendPort: auditAppendPort,
    ...(now === undefined ? {} : { now }),
  } as const;
  const runner: ArtifactShareTransactionRunner =
    transactionRunner ?? ((operation) => database().$transaction(operation));
  return new ArtifactShareIngress({
    auditAppendPort,
    transactionRepositoryFactory: (transaction) => {
      factoryTransactions.push(transaction);
      return createTransactionBoundArtifactRepository(transaction, options);
    },
    transactionRunner: runner,
  });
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
    fixtures = createFixtures();
    await insertFixtures(fixtures);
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
  "a committed share retires staging ownership without an active cleanup fence",
  { skip: !databaseIntegrationAvailable },
  async () => {
    assert.ok(fixtures);
    const value = fixtures;
    const volume = new IntegrationVolume();
    const factoryTransactions: Prisma.TransactionClient[] = [];
    const artifactId = nextId("normal-share-artifact");
    const auditEventId = nextId("normal-share-event");
    const auditStore = new AuditEventStore(database());
    const ingress = createIngress(
      volume,
      createAuditEventAppendPort(auditStore),
      factoryTransactions,
    );

    const result = await ingress.share(
      shareInput(value, artifactId, auditEventId),
    );
    assert.equal(factoryTransactions.length, 1);
    assert.equal(result.artifact.metadata.bodyState, "ATTACHED");
    assert.equal(result.audit.eventKind, "ARTIFACT_SHARED");
    assert.equal(volume.putCalls, 1);
    assert.equal(volume.bodies.size, 1);
    const owner = await database().artifactCleanupRecovery.findUnique({
      where: { artifactId },
    });
    assert.equal(owner?.cleanupState, "COMMITTED");
    assert.equal(owner?.retryAt, null);
    assert.ok(owner?.completedAt instanceof Date);
    const cleanup = createArtifactRepository(database(), {
      volume,
      artifactKey,
      backupKey,
      cleanupClient: database(),
    });
    assert.deepEqual(
      await cleanup.listCleanup({
        projectContext: createProjectContext(value.projectId),
      }),
      [],
    );
    assert.equal(
      (await database().auditEvent.findUnique({
        where: { auditEventId },
      }))?.eventKind,
      "ARTIFACT_SHARED",
    );
  },
);

test(
  "a post-commit runner rejection preserves the committed Artifact body",
  { skip: !databaseIntegrationAvailable },
  async () => {
    assert.ok(fixtures);
    const value = fixtures;
    const volume = new IntegrationVolume();
    const factoryTransactions: Prisma.TransactionClient[] = [];
    const artifactId = nextId("commit-reject-artifact");
    const auditEventId = nextId("commit-reject-event");
    const auditStore = new AuditEventStore(database());
    const commitThenReject: ArtifactShareTransactionRunner = async (operation) => {
      await database().$transaction(operation);
      throw new Error("transaction response unavailable after commit");
    };
    const ingress = createIngress(
      volume,
      createAuditEventAppendPort(auditStore),
      factoryTransactions,
      commitThenReject,
    );

    await assert.rejects(
      () => ingress.share(shareInput(value, artifactId, auditEventId)),
      /transaction response unavailable after commit/u,
    );

    assert.equal(factoryTransactions.length, 1);
    assert.equal(volume.putCalls, 1);
    assert.equal(volume.deleteCalls, 0);
    assert.equal(volume.bodies.size, 1);
    assert.equal(
      (await database().artifactMetadata.findUnique({
        where: { artifactId },
      }))?.bodyState,
      "ATTACHED",
    );
    assert.equal(
      (await database().artifactCleanupRecovery.findUnique({
        where: { artifactId },
      }))?.cleanupState,
      "COMMITTED",
    );
    assert.equal(
      (await database().auditEvent.findUnique({
        where: { auditEventId },
      }))?.eventKind,
      "ARTIFACT_SHARED",
    );
  },
);

test(
  "a staging ownership transaction fault prevents a transaction-bound share Volume write",
  { skip: !databaseIntegrationAvailable },
  async () => {
    assert.ok(fixtures);
    const value = fixtures;
    const volume = new IntegrationVolume();
    const factoryTransactions: Prisma.TransactionClient[] = [];
    const artifactId = nextId("staging-fault-share-artifact");
    const auditEventId = nextId("staging-fault-share-event");
    const auditStore = new AuditEventStore(database());
    const cleanupClient = new Proxy(database(), {
      get(target, property, receiver) {
        if (property === "$transaction") {
          return async () => {
            throw new Error("staging ownership transaction failed");
          };
        }
        return Reflect.get(target, property, receiver);
      },
    }) as PrismaClient;
    const ingress = createIngress(
      volume,
      createAuditEventAppendPort(auditStore),
      factoryTransactions,
      undefined,
      undefined,
      cleanupClient,
    );

    await assert.rejects(
      () => ingress.share(shareInput(value, artifactId, auditEventId)),
      (error: unknown) =>
        error instanceof ArtifactRepositoryError &&
        error.code === "ARTIFACT_REPOSITORY_STORE_UNAVAILABLE",
    );
    assert.equal(factoryTransactions.length, 1);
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
    assert.equal(
      await database().auditEvent.findUnique({ where: { auditEventId } }),
      null,
    );
  },
);

test(
  "an outer transaction rollback removes Audit and Artifact Metadata together",
  { skip: !databaseIntegrationAvailable },
  async () => {
    assert.ok(fixtures);
    const value = fixtures;
    const volume = new IntegrationVolume();
    const factoryTransactions: Prisma.TransactionClient[] = [];
    const auditEventId = nextId("outer-rollback-event");
    const artifactId = nextId("outer-rollback-artifact");
    const auditStore = new AuditEventStore(database());
    const rollbackRunner: ArtifactShareTransactionRunner = async (operation) =>
      database().$transaction(async (transaction) => {
        await operation(transaction);
        throw new Error("intentional outer transaction rollback");
      });
    const ingress = createIngress(
      volume,
      createAuditEventAppendPort(auditStore),
      factoryTransactions,
      rollbackRunner,
    );

    await assert.rejects(
      () => ingress.share(shareInput(value, artifactId, auditEventId)),
      /intentional outer transaction rollback/u,
    );

    assert.equal(factoryTransactions.length, 1);
    assert.equal(
      await database().artifactMetadata.findUnique({
        where: { artifactId },
      }),
      null,
    );
    assert.equal(
      await database().auditEvent.findUnique({
        where: { auditEventId },
      }),
      null,
    );
    assert.equal(volume.putCalls, 1);
    assert.equal(volume.deleteCalls, 1);
    assert.equal(volume.bodies.size, 0);
  },
);

test(
  "a rollback compensation failure is reported and does not look committed",
  { skip: !databaseIntegrationAvailable },
  async () => {
    assert.ok(fixtures);
    const value = fixtures;
    const volume = new IntegrationVolume();
    volume.failDelete = true;
    const factoryTransactions: Prisma.TransactionClient[] = [];
    const auditEventId = nextId("compensation-failure-event");
    const artifactId = nextId("compensation-failure-artifact");
    const auditStore = new AuditEventStore(database());
    const rollbackRunner: ArtifactShareTransactionRunner = async (operation) =>
      database().$transaction(async (transaction) => {
        await operation(transaction);
        throw new Error("intentional compensation rollback");
      });
    const ingress = createIngress(
      volume,
      createAuditEventAppendPort(auditStore),
      factoryTransactions,
      rollbackRunner,
    );

    await assert.rejects(
      () => ingress.share(shareInput(value, artifactId, auditEventId)),
      (error: unknown) =>
        error instanceof ArtifactRepositoryError &&
        error.code === "ARTIFACT_REPOSITORY_STORE_UNAVAILABLE",
    );
    assert.equal(factoryTransactions.length, 1);
    assert.equal(volume.putCalls, 1);
    assert.equal(volume.deleteCalls, 1);
    assert.equal(volume.bodies.size, 1);
    const cleanup = await database().artifactCleanupRecovery.findUnique({
      where: { artifactId },
    });
    assert.equal(cleanup?.projectId, value.projectId);
    assert.equal(cleanup?.cleanupState, "DELETE_FAILED");
    assert.ok(cleanup?.retryAt instanceof Date);
    assert.equal(
      await database().artifactMetadata.findUnique({
        where: { artifactId },
      }),
      null,
    );
    assert.equal(
      await database().auditEvent.findUnique({
        where: { auditEventId },
      }),
      null,
    );
  },
);

test(
  "a failed rollback compensation is durable and converges after repository restart",
  { skip: !databaseIntegrationAvailable },
  async () => {
    assert.ok(fixtures);
    const value = fixtures;
    const volume = new IntegrationVolume();
    volume.failDelete = true;
    const factoryTransactions: Prisma.TransactionClient[] = [];
    const auditEventId = nextId("durable-cleanup-event");
    const artifactId = nextId("durable-cleanup-artifact");
    const auditStore = new AuditEventStore(database());
    let now = new Date("2026-09-06T00:00:00.000Z");
    const rollbackRunner: ArtifactShareTransactionRunner = async (operation) =>
      database().$transaction(async (transaction) => {
        await operation(transaction);
        throw new Error("intentional durable cleanup rollback");
      });
    const ingress = createIngress(
      volume,
      createAuditEventAppendPort(auditStore),
      factoryTransactions,
      rollbackRunner,
      () => new Date(now.getTime()),
    );

    await assert.rejects(
      () => ingress.share(shareInput(value, artifactId, auditEventId)),
      (error: unknown) =>
        error instanceof ArtifactRepositoryError &&
        error.code === "ARTIFACT_REPOSITORY_STORE_UNAVAILABLE",
    );
    assert.equal(
      await database().artifactMetadata.findUnique({
        where: { artifactId },
      }),
      null,
    );
    assert.equal(
      await database().auditEvent.findUnique({
        where: { auditEventId },
      }),
      null,
    );
    const scheduled = await database().artifactCleanupRecovery.findUnique({
      where: { artifactId },
    });
    assert.equal(scheduled?.projectId, value.projectId);
    assert.equal(scheduled?.cleanupState, "DELETE_FAILED");
    assert.equal(
      scheduled?.retryAt?.toISOString(),
      "2026-09-07T00:00:00.000Z",
    );
    assert.equal(volume.bodies.size, 1);

    volume.failDelete = false;
    now = new Date("2026-09-07T00:00:00.000Z");
    const restarted = createArtifactRepository(database(), {
      volume,
      artifactKey,
      backupKey,
      now: () => new Date(now.getTime()),
      cleanupAuditAppendPort: createAuditEventAppendPort(auditStore),
    });
    const recovered = await restarted.retryCleanup({
      projectContext: createProjectContext(value.projectId),
      artifactId,
    });
    assert.equal(recovered?.cleanupState, "COMPLETED");
    assert.equal(volume.bodies.size, 0);
    const completed = await database().artifactCleanupRecovery.findUnique({
      where: { artifactId },
    });
    assert.equal(completed?.cleanupState, "COMPLETED");
    assert.equal(completed?.retryAt, null);
    assert.ok(completed?.completedAt instanceof Date);
    const cleanupAudit = await database().auditEvent.findMany({
      where: { projectId: value.projectId, subjectId: artifactId },
      orderBy: { sequence: "asc" },
      select: { eventKind: true },
    });
    assert.deepEqual(
      cleanupAudit.map((event) => event.eventKind),
      [
        "ARTIFACT_DELETION_PLANNED",
        "ARTIFACT_DELETION_FAILED",
        "ARTIFACT_DELETION_RETRIED",
        "ARTIFACT_DELETION_SUCCEEDED",
      ],
    );
  },
);

test(
  "Audit failure rolls back Repository create and compensates the Volume write",
  { skip: !databaseIntegrationAvailable },
  async () => {
    assert.ok(fixtures);
    const value = fixtures;
    const volume = new IntegrationVolume();
    const factoryTransactions: Prisma.TransactionClient[] = [];
    const artifactId = nextId("audit-failure-artifact");
    const auditEventId = nextId("audit-failure-event");
    const ingress = createIngress(
      volume,
      new FailingAuditPort(),
      factoryTransactions,
    );

    await assert.rejects(
      () => ingress.share(shareInput(value, artifactId, auditEventId)),
      (error: unknown) =>
        error instanceof ArtifactShareIngressError &&
        error.code === "ARTIFACT_SHARE_INGRESS_INVARIANT_VIOLATION",
    );

    assert.equal(factoryTransactions.length, 1);
    assert.equal(volume.putCalls, 1);
    assert.equal(volume.deleteCalls, 1);
    assert.equal(volume.bodies.size, 0);
    assert.equal(
      await database().artifactMetadata.findUnique({
        where: { artifactId },
      }),
      null,
    );
    assert.equal(
      (
        await database().artifactCleanupRecovery.findUnique({
          where: { artifactId },
        })
      )?.cleanupState,
      "COMPLETED",
    );
  },
);

test(
  "Repository failure prevents the later Audit append",
  { skip: !databaseIntegrationAvailable },
  async () => {
    assert.ok(fixtures);
    const value = fixtures;
    const volume = new IntegrationVolume();
    volume.failPut = true;
    const factoryTransactions: Prisma.TransactionClient[] = [];
    const artifactId = nextId("repository-failure-artifact");
    const auditEventId = nextId("repository-failure-event");
    const auditStore = new AuditEventStore(database());
    const ingress = createIngress(
      volume,
      createAuditEventAppendPort(auditStore),
      factoryTransactions,
    );

    await assert.rejects(
      () => ingress.share(shareInput(value, artifactId, auditEventId)),
      (error: unknown) =>
        error instanceof ArtifactRepositoryError &&
        error.code === "ARTIFACT_REPOSITORY_STORE_UNAVAILABLE",
    );

    assert.equal(factoryTransactions.length, 1);
    assert.equal(volume.putCalls, 1);
    assert.equal(
      await database().auditEvent.findUnique({
        where: { auditEventId },
      }),
      null,
    );
    assert.equal(
      await database().artifactMetadata.findUnique({
        where: { artifactId },
      }),
      null,
    );
  },
);
