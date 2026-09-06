import assert from "node:assert/strict";
import { after, before, test } from "node:test";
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

const databaseIntegrationAvailable =
  integrationOptIn && isDedicatedTestDatabaseUrl(testDatabaseUrl);

let prisma: PrismaClient | undefined;
let fixtureSequence = 0;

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
    if (this.failDelete) throw new Error("artifact body compensation failed");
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

async function cleanupFixtures(value: Fixtures): Promise<void> {
  const pattern = `${value.prefix}-%`;
  for (const [table, column] of [
    ["audit_events", "audit_event_id"],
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
  await database().restoreGeneration.delete({
    where: { generation: BigInt(value.generation) },
  });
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
): ArtifactShareIngress {
  const options = { volume, artifactKey, backupKey } as const;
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
  prisma = new PrismaClient({ datasources: { db: { url: testDatabaseUrl } } });
  await prisma.$connect();
  fixtures = createFixtures();
  await insertFixtures(fixtures);
});

after(async () => {
  if (prisma === undefined) return;
  if (fixtures !== undefined) await cleanupFixtures(fixtures);
  await prisma.$disconnect();
});

test(
  "dedicated integration requires the loopback awop_test database",
  { skip: !integrationOptIn },
  () => assert.equal(databaseIntegrationAvailable, true),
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
  "Audit failure performs no Repository create or Volume write",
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

    assert.equal(factoryTransactions.length, 0);
    assert.equal(volume.putCalls, 0);
    assert.equal(volume.bodies.size, 0);
    assert.equal(
      await database().artifactMetadata.findUnique({
        where: { artifactId },
      }),
      null,
    );
  },
);

test(
  "Repository failure rolls back the preceding Audit append",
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
