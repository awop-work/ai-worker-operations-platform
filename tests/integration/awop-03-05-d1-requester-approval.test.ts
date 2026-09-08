import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { after, before, test } from "node:test";
import { join } from "node:path";
import { PrismaClient } from "@prisma/client";

import type { AuditEventAppendPort } from
  "@/src/control-server/audit/audit-event-contract.js";
import { createProjectContext } from
  "@/src/control-server/persistence/project-context.js";
import {
  createTaskContractApprovalStore,
  TaskContractApprovalError,
  TASK_CONTRACT_APPROVAL_CONFLICT_CODE,
  TASK_CONTRACT_APPROVAL_REQUESTER_NOT_AUTHORIZED_CODE,
  TASK_CONTRACT_APPROVAL_STALE_VERSION_CODE,
  TASK_CONTRACT_APPROVAL_STATE_CONFLICT_CODE,
  TASK_CONTRACT_APPROVAL_STORE_UNAVAILABLE_CODE,
} from "@/src/control-server/persistence/task-contract-approval/store.js";
import { createTaskContractVersionStore } from
  "@/src/control-server/persistence/task-contract-version/store.js";
import { createRequestApi, RequestApiError } from
  "@/src/control-server/request/request-api.js";

const integrationOptIn = process.env.RUN_DATABASE_INTEGRATION === "1";
const testDatabaseUrl = process.env.TEST_DATABASE_URL?.trim();
const localHosts = new Set(["localhost", "127.0.0.1", "::1"]);
const DATABASE_CONFIGURATION_ERROR_CODE =
  "AWOP_03_05_D1_DATABASE_CONFIGURATION_INVALID" as const;

class DatabaseConfigurationError extends Error {
  readonly code = DATABASE_CONFIGURATION_ERROR_CODE;

  constructor() {
    super("AWOP-03-05-D1 database configuration is invalid.");
    this.name = "DatabaseConfigurationError";
  }
}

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

const databaseConfigurationValid = isDedicatedTestDatabaseUrl(testDatabaseUrl);
const databaseIntegrationAvailable =
  integrationOptIn && databaseConfigurationValid;

let prisma: PrismaClient | undefined;
let secondaryPrisma: PrismaClient | undefined;
let fixtureSchema: string | undefined;
let fixtureSequence = 0;
let githubSequence = 0n;

type FixtureCleanupEvidence = Readonly<{
  schemaExistedBeforeDrop: true;
  schemaExistsAfterDrop: false;
  schemaCountAfterDrop: 0;
  cleanupOperation: "DROP_SCHEMA_CASCADE";
  directAuditMutation: "NONE";
  appendOnlyAuditGuards: "PRESENT_AND_ENABLED_BEFORE_DROP";
}>;

let fixtureCleanupEvidence: FixtureCleanupEvidence | undefined;

function createFixtureSchemaName(): string {
  return `awop_03_05_d1_${process.pid}_${randomUUID().replaceAll("-", "")}`;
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

type Fixture = Readonly<{
  userId: string;
  otherUserId: string;
  projectId: string;
  repositoryId: string;
  requestId: string;
  contractRootId: string;
  versionOneId: string;
  versionTwoId: string;
}>;

function database(): PrismaClient {
  if (prisma === undefined) throw new DatabaseConfigurationError();
  return prisma;
}

function secondaryDatabase(): PrismaClient {
  if (secondaryPrisma === undefined) throw new DatabaseConfigurationError();
  return secondaryPrisma;
}

function nextId(kind: string): string {
  fixtureSequence += 1;
  return `awop-03-05-d1-${process.pid}-${Date.now()}-${fixtureSequence}-${kind}`;
}

function nextGithubId(): bigint {
  githubSequence += 1n;
  return (
    BigInt(Date.now()) * 1_000_000n +
    BigInt(process.pid % 100_000) * 1_000n +
    githubSequence
  );
}

function createFixture(): Fixture {
  return {
    userId: nextId("user"),
    otherUserId: nextId("other-user"),
    projectId: nextId("project"),
    repositoryId: nextId("repository"),
    requestId: nextId("request"),
    contractRootId: nextId("contract-root"),
    versionOneId: nextId("version-one"),
    versionTwoId: nextId("version-two"),
  };
}

async function insertFixture(fixture: Fixture): Promise<void> {
  await database().user.createMany({
    data: [
      {
        userId: fixture.userId,
        githubNumericId: nextGithubId(),
        githubAccountName: fixture.userId,
      },
      {
        userId: fixture.otherUserId,
        githubNumericId: nextGithubId(),
        githubAccountName: fixture.otherUserId,
      },
    ],
  });
  await database().project.create({
    data: {
      projectId: fixture.projectId,
      name: "AWOP-03-05-D1 Requester Approval",
      createdByUserId: fixture.userId,
    },
  });
  await database().repository.create({
    data: {
      repositoryId: fixture.repositoryId,
      projectId: fixture.projectId,
      normalizedIdentifier: `${fixture.projectId}/repository`,
      baseBranch: "main",
      currentCommitSha: "base-commit-a",
      status: "ACTIVE",
      createdByUserId: fixture.userId,
    },
  });
  await database().request.create({
    data: {
      requestId: fixture.requestId,
      projectId: fixture.projectId,
      requesterUserId: fixture.userId,
      status: "AWAITING_REQUESTER_APPROVAL",
    },
  });
}

async function withFixture(
  operation: (fixture: Fixture) => Promise<void>,
): Promise<void> {
  const fixture = createFixture();
  await insertFixture(fixture);
  await operation(fixture);
}

function contract(fixture: Fixture, goal: string): Record<string, unknown> {
  return {
    goal,
    acceptanceCriteria: ["The approved Contract Version is immutable."],
    projectId: fixture.projectId,
    repositoryIds: [fixture.repositoryId],
    scope: [{ repositoryId: fixture.repositoryId, path: "src" }],
    forbiddenScope: [{ repositoryId: fixture.repositoryId, path: "prisma" }],
    constraints: ["Requester Approval is separate from Human Gate."],
    nonGoals: ["Copying Conversation into the public Contract."],
    validationRequirements: [{ kind: "TEST", target: "requester approval" }],
    knownRisks: ["A stale Version must not be approved."],
    humanGateConditions: ["No Human Gate is created before Task creation."],
    evidenceRefs: [],
  };
}

async function appendVersion(
  fixture: Fixture,
  versionId: string,
  goal: string,
  createdAt: Date,
) {
  const versionStore = createTaskContractVersionStore(database(), {
    now: () => new Date(createdAt.getTime()),
  });
  return versionStore.append({
    projectContext: createProjectContext(fixture.projectId),
    contract: contract(fixture, goal),
    contractRootId: fixture.contractRootId,
    requestId: fixture.requestId,
    requesterUserId: fixture.userId,
    contractVersionId: versionId,
    createdByUserId: fixture.userId,
    createdAt,
  });
}

function approvalInput(
  fixture: Fixture,
  contractVersionId: string,
  overrides: Readonly<Record<string, unknown>> = {},
) {
  return {
    projectContext: createProjectContext(fixture.projectId),
    requestId: fixture.requestId,
    requesterUserId: fixture.userId,
    contractVersionId,
    expectedVersion: 0,
    restoreGeneration: 0,
    ...overrides,
  };
}

function expectApprovalError(
  code: string,
): (error: unknown) => boolean {
  return (error: unknown): boolean => {
    assert.ok(error instanceof TaskContractApprovalError);
    assert.equal(error.code, code);
    assert.doesNotMatch(error.message, /awop-03-05-d1/iu);
    return true;
  };
}

async function dropFixtureSchema(): Promise<FixtureCleanupEvidence | undefined> {
  const schema = fixtureSchema;
  if (schema === undefined || testDatabaseUrl === undefined) return undefined;

  const client = createMaintenanceClient();
  try {
    await client.$connect();
    const beforeRows = await client.$queryRawUnsafe<Array<{ exists: boolean }>>(
      `
        SELECT EXISTS (
          SELECT 1
          FROM information_schema.schemata
          WHERE schema_name = $1
        ) AS "exists"
      `,
      schema,
    );
    assert.equal(beforeRows[0]?.exists, true);

    const auditGuardRows = await client.$queryRawUnsafe<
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
    assert.deepEqual(auditGuardRows, [
      { triggerName: "audit_events_append_only_row_guard", enabled: "O" },
      { triggerName: "audit_events_append_only_truncate_guard", enabled: "O" },
    ]);

    await client.$executeRawUnsafe(
      `DROP SCHEMA ${quoteFixtureSchema(schema)} CASCADE`,
    );

    const afterRows = await client.$queryRawUnsafe<Array<{ count: number }>>(
      `
        SELECT count(*)::int AS "count"
        FROM information_schema.schemata
        WHERE schema_name = $1
      `,
      schema,
    );
    assert.equal(afterRows[0]?.count, 0);

    const evidence = Object.freeze({
      schemaExistedBeforeDrop: true,
      schemaExistsAfterDrop: false,
      schemaCountAfterDrop: 0,
      cleanupOperation: "DROP_SCHEMA_CASCADE",
      directAuditMutation: "NONE",
      appendOnlyAuditGuards: "PRESENT_AND_ENABLED_BEFORE_DROP",
    } satisfies FixtureCleanupEvidence);
    fixtureCleanupEvidence = evidence;
    fixtureSchema = undefined;
    return evidence;
  } finally {
    await client.$disconnect();
  }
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
    secondaryPrisma = new PrismaClient({
      datasources: { db: { url: fixtureDatabaseUrl(schema) } },
    });
    await Promise.all([database().$connect(), secondaryDatabase().$connect()]);
  } catch (error: unknown) {
    await Promise.allSettled([
      prisma?.$disconnect(),
      secondaryPrisma?.$disconnect(),
    ]);
    prisma = undefined;
    secondaryPrisma = undefined;
    try {
      await adminClient.$executeRawUnsafe(
        `DROP SCHEMA ${quoteFixtureSchema(schema)} CASCADE`,
      );
      fixtureSchema = undefined;
    } catch {
      // Preserve the setup failure; the dedicated gate can clean a uniquely
      // named fixture schema if setup cleanup itself is interrupted.
    }
    throw error;
  } finally {
    await adminClient.$disconnect();
  }
});

after(async () => {
  const connectedClients = [prisma, secondaryPrisma];
  prisma = undefined;
  secondaryPrisma = undefined;

  const disconnectResults = await Promise.allSettled(
    connectedClients
      .filter((client): client is PrismaClient => client !== undefined)
      .map((client) => client.$disconnect()),
  );
  const disconnectErrors = disconnectResults
    .filter(
      (result): result is PromiseRejectedResult => result.status === "rejected",
    )
    .map((result) => result.reason);

  let cleanupError: unknown;
  let evidence: FixtureCleanupEvidence | undefined;
  try {
    evidence = await dropFixtureSchema();
  } catch (error: unknown) {
    cleanupError = error;
  }

  if (disconnectErrors.length > 0 || cleanupError !== undefined) {
    throw new AggregateError(
      [...disconnectErrors, ...(cleanupError === undefined ? [] : [cleanupError])],
      "AWOP-03-05-D1 test teardown failed.",
    );
  }
  if (evidence !== undefined) {
    assert.deepEqual(fixtureCleanupEvidence, evidence);
    assert.deepEqual(evidence, {
      schemaExistedBeforeDrop: true,
      schemaExistsAfterDrop: false,
      schemaCountAfterDrop: 0,
      cleanupOperation: "DROP_SCHEMA_CASCADE",
      directAuditMutation: "NONE",
      appendOnlyAuditGuards: "PRESENT_AND_ENABLED_BEFORE_DROP",
    });
  }
});

test(
  "dedicated Contract Approval integration requires loopback awop_test",
  { skip: !integrationOptIn },
  () => {
    assert.equal(databaseConfigurationValid, true);
  },
);

test(
  "Requester API approves only the latest Version and exposes the approved boundary",
  { skip: !databaseIntegrationAvailable },
  async () => {
    await withFixture(async (fixture) => {
      const version = await appendVersion(
        fixture,
        fixture.versionOneId,
        "Approve the first Contract Version.",
        new Date("2026-09-09T01:00:00.000Z"),
      );
      const api = createRequestApi(database(), {
        now: () => new Date("2026-09-09T01:01:00.000Z"),
      });

      const result = await api.approve(
        approvalInput(fixture, version.contractVersionId),
      );

      assert.equal(result.approval.decision, "APPROVED");
      assert.equal(result.approval.contractVersionId, version.contractVersionId);
      assert.equal(result.approval.requesterUserId, fixture.userId);
      assert.equal(result.request.status, "APPROVED");
      assert.equal(result.request.version, 1);
      assert.equal(result.approvalKind, "INITIAL");

      const storedApprovals = await database().approval.findMany({
        where: { projectId: fixture.projectId },
      });
      assert.equal(storedApprovals.length, 1);
      assert.equal(storedApprovals[0]?.contractVersionId, version.contractVersionId);

      const storedRequest = await database().request.findUnique({
        where: {
          projectId_requestId: {
            projectId: fixture.projectId,
            requestId: fixture.requestId,
          },
        },
      });
      assert.equal(storedRequest?.status, "APPROVED");
      assert.equal(storedRequest?.version, 1);

      const approvalStore = createTaskContractApprovalStore(database());
      assert.equal(
        await approvalStore.readApproved({
          projectContext: createProjectContext(fixture.projectId),
          contractVersionId: version.contractVersionId,
        }).then((record) => record?.approval.approvalId),
        result.approval.approvalId,
      );
      const latestPending = await createTaskContractVersionStore(database()).readLatestPending({
        projectContext: createProjectContext(fixture.projectId),
        requestId: fixture.requestId,
      });
      assert.equal(latestPending, null);

      const auditEvents = await database().auditEvent.findMany({
        where: {
          projectId: fixture.projectId,
          subjectKind: "CONTRACT",
          subjectId: version.contractVersionId,
        },
      });
      assert.equal(auditEvents.length, 1);
      assert.equal(auditEvents[0]?.eventKind, "STATE_CHANGE");
      assert.equal(auditEvents[0]?.outcome, "ACCEPTED");
    });
  },
);

test(
  "Requester, Version, and duplicate Approval checks reject invalid decisions",
  { skip: !databaseIntegrationAvailable },
  async () => {
    await withFixture(async (fixture) => {
      const first = await appendVersion(
        fixture,
        fixture.versionOneId,
        "Keep the old Version pending.",
        new Date("2026-09-09T02:00:00.000Z"),
      );
      const second = await appendVersion(
        fixture,
        fixture.versionTwoId,
        "Approve only the latest Version.",
        new Date("2026-09-09T02:01:00.000Z"),
      );
      const store = createTaskContractApprovalStore(database());

      await assert.rejects(
        () =>
          store.approve(
            approvalInput(fixture, second.contractVersionId, {
              requesterUserId: fixture.otherUserId,
            }),
          ),
        expectApprovalError(TASK_CONTRACT_APPROVAL_REQUESTER_NOT_AUTHORIZED_CODE),
      );
      await assert.rejects(
        () => store.approve(approvalInput(fixture, first.contractVersionId)),
        expectApprovalError(TASK_CONTRACT_APPROVAL_STALE_VERSION_CODE),
      );

      await store.approve(approvalInput(fixture, second.contractVersionId));
      await assert.rejects(
        () => store.approve(approvalInput(fixture, second.contractVersionId)),
        expectApprovalError(TASK_CONTRACT_APPROVAL_STATE_CONFLICT_CODE),
      );
      assert.equal(
        await database().approval.count({
          where: { projectId: fixture.projectId, decision: "APPROVED" },
        }),
        1,
      );
    });
  },
);

test(
  "equal-version concurrent approvals create one Approval and one Request transition",
  { skip: !databaseIntegrationAvailable },
  async () => {
    await withFixture(async (fixture) => {
      const version = await appendVersion(
        fixture,
        fixture.versionOneId,
        "Exercise the concurrent approval boundary.",
        new Date("2026-09-09T03:00:00.000Z"),
      );
      const first = createTaskContractApprovalStore(database(), {
        approvalIdFactory: () => nextId("approval-first"),
      });
      const second = createTaskContractApprovalStore(secondaryDatabase(), {
        approvalIdFactory: () => nextId("approval-second"),
      });

      const results = await Promise.allSettled([
        first.approve(approvalInput(fixture, version.contractVersionId)),
        second.approve(approvalInput(fixture, version.contractVersionId)),
      ]);
      assert.equal(
        results.filter((result) => result.status === "fulfilled").length,
        1,
      );
      const rejected = results.find((result) => result.status === "rejected");
      assert.ok(rejected);
      if (rejected.status === "rejected") {
        assert.ok(
          rejected.reason instanceof TaskContractApprovalError,
          "concurrent loser must cross the stable Approval error boundary",
        );
        const concurrentFailureCodes: readonly string[] = [
          TASK_CONTRACT_APPROVAL_CONFLICT_CODE,
          TASK_CONTRACT_APPROVAL_STALE_VERSION_CODE,
          TASK_CONTRACT_APPROVAL_STATE_CONFLICT_CODE,
        ];
        assert.ok(concurrentFailureCodes.includes(rejected.reason.code));
      }

      assert.equal(
        await database().approval.count({ where: { projectId: fixture.projectId } }),
        1,
      );
      const request = await database().request.findUnique({
        where: {
          projectId_requestId: {
            projectId: fixture.projectId,
            requestId: fixture.requestId,
          },
        },
      });
      assert.equal(request?.status, "APPROVED");
      assert.equal(request?.version, 1);
    });
  },
);

test(
  "Audit failure rolls back Approval and Request together",
  { skip: !databaseIntegrationAvailable },
  async () => {
    await withFixture(async (fixture) => {
      const version = await appendVersion(
        fixture,
        fixture.versionOneId,
        "Rollback the approval when Audit append fails.",
        new Date("2026-09-09T04:00:00.000Z"),
      );
      const failingAudit: AuditEventAppendPort = {
        append: async () => {
          throw new Error("intentional audit failure");
        },
      };
      const store = createTaskContractApprovalStore(database(), {
        auditAppendPort: failingAudit,
      });

      await assert.rejects(
        () => store.approve(approvalInput(fixture, version.contractVersionId)),
        expectApprovalError(TASK_CONTRACT_APPROVAL_STORE_UNAVAILABLE_CODE),
      );
      assert.equal(
        await database().approval.count({ where: { projectId: fixture.projectId } }),
        0,
      );
      const request = await database().request.findUnique({
        where: {
          projectId_requestId: {
            projectId: fixture.projectId,
            requestId: fixture.requestId,
          },
        },
      });
      assert.equal(request?.status, "AWAITING_REQUESTER_APPROVAL");
      assert.equal(request?.version, 0);
      assert.equal(
        await database().auditEvent.count({
          where: { projectId: fixture.projectId },
        }),
        0,
      );
    });
  },
);

test(
  "RequestApi maps an unauthorized approval to the private not-found boundary",
  { skip: !databaseIntegrationAvailable },
  async () => {
    await withFixture(async (fixture) => {
      const version = await appendVersion(
        fixture,
        fixture.versionOneId,
        "Hide requester ownership failures at the API boundary.",
        new Date("2026-09-09T05:00:00.000Z"),
      );
      const api = createRequestApi(database());

      await assert.rejects(
        () =>
          api.approve(
            approvalInput(fixture, version.contractVersionId, {
              requesterUserId: fixture.otherUserId,
            }),
          ),
        (error: unknown) => {
          assert.ok(error instanceof RequestApiError);
          assert.equal(error.code, "REQUEST_API_NOT_FOUND");
          assert.doesNotMatch(error.message, /awop-03-05-d1/iu);
          return true;
        },
      );
    });
  },
);
