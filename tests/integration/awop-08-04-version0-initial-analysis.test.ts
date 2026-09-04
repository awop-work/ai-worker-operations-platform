import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { after, before, test } from "node:test";
import { join } from "node:path";
import { PrismaClient } from "@prisma/client";
import type { Prisma, PrismaClient as PrismaClientType } from "@prisma/client";

import type { AuditEventAppendInput } from "@/src/control-server/audit/audit-event-contract.js";

import {
  createInitialAnalysis,
  INITIAL_ANALYSIS_PROJECT_OPERATION,
  INITIAL_ANALYSIS_RUNNER_CAPABILITIES,
  INITIAL_ANALYSIS_RUNNER_OPERATION,
  type InitialAnalysisBindingRecord,
  type InitialAnalysisStartInput,
} from "@/src/control-server/analysis/initial-analysis.js";
import {
  ProjectRepository,
  type ProjectCreateInput,
} from "@/src/control-server/persistence/project-repository.js";
import { createProjectContext } from "@/src/control-server/persistence/project-context.js";
import {
  createAuditEventAppendPort,
  createAuditEventStore,
  type AuditEventStore,
} from "@/src/control-server/persistence/audit-event-store.js";
import type {
  MembershipAuditAppendInput,
  MembershipAuditAppendPort,
} from "@/src/control-server/persistence/membership-repository.js";
import { parseTaskId } from "@/src/shared/contracts.js";

const CREATED_AT = new Date("2026-09-03T00:00:00.000Z");
const TASK_ID = "task-a";
const parsedTaskId = parseTaskId(TASK_ID);

const integrationOptIn = process.env.RUN_DATABASE_INTEGRATION === "1";
const testDatabaseUrl = process.env.TEST_DATABASE_URL?.trim();
const localHosts = new Set(["localhost", "127.0.0.1", "::1"]);

class SafeConfigurationError extends Error {
  readonly code = "AWOP_08_04_DATABASE_CONFIGURATION_INVALID" as const;

  constructor() {
    super("AWOP-08-04 database configuration is invalid.");
    this.name = "SafeConfigurationError";
  }
}

type DatabaseFailureStage =
  | "SETUP"
  | "SETUP_DISCONNECT"
  | "CLEANUP_PRECONDITION"
  | "CLEANUP_DROP"
  | "CLEANUP_POST_DROP"
  | "CLEANUP_CLIENT_DISCONNECT"
  | "TEST_CLIENT_DISCONNECT"
  | "UNKNOWN";

class SafeDatabaseError extends Error {
  readonly code: "DATABASE_CONNECTION_FAILED" | "DATABASE_UNEXPECTED";
  readonly stage: DatabaseFailureStage;

  constructor(
    code: "DATABASE_CONNECTION_FAILED" | "DATABASE_UNEXPECTED",
    stage: DatabaseFailureStage,
  ) {
    super("AWOP-08-04 database operation failed.");
    this.name = "SafeDatabaseError";
    this.code = code;
    this.stage = stage;
  }
}

function isDedicatedTestDatabaseUrl(value: string | undefined): value is string {
  if (value === undefined || value.length === 0) return false;
  try {
    const parsed = new URL(value);
    const hostname = parsed.hostname.replace(/^\[|\]$/gu, "");
    const databaseName = decodeURIComponent(parsed.pathname.slice(1));
    return (
      (parsed.protocol === "postgres:" || parsed.protocol === "postgresql:") &&
      localHosts.has(hostname) &&
      databaseName === "awop_test"
    );
  } catch {
    return false;
  }
}

const configurationError =
  integrationOptIn && !isDedicatedTestDatabaseUrl(testDatabaseUrl)
    ? new SafeConfigurationError()
    : undefined;
const databaseIntegrationAvailable =
  integrationOptIn && configurationError === undefined;

let prisma: PrismaClientType | undefined;
let fixtureSequence = 0;
let fixtureSchema: string | undefined;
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
  return `awop_08_04_r4_${process.pid}_${randomUUID().replaceAll("-", "")}`;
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

function createMaintenanceClient(): PrismaClientType {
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

function toSafeDatabaseError(
  error: unknown,
  stage: DatabaseFailureStage,
): SafeDatabaseError {
  return error instanceof SafeDatabaseError
    ? error
    : new SafeDatabaseError(classifyDatabaseError(error), stage);
}

async function disconnectClient(
  client: PrismaClientType,
  stage: DatabaseFailureStage,
): Promise<void> {
  try {
    await client.$disconnect();
    return;
  } catch (firstError: unknown) {
    try {
      await client.$disconnect();
    } catch {
      throw toSafeDatabaseError(firstError, stage);
    }
  }
}

async function withCleanupClient<T>(
  operation: (client: PrismaClientType) => Promise<T>,
  failureMessage: string,
  phase: DatabaseFailureStage,
): Promise<T> {
  assert.ok(testDatabaseUrl);
  const client = createMaintenanceClient();
  let operationError: unknown;
  let disconnectError: unknown;
  let outcome:
    | { completed: false }
    | { completed: true; value: T } = { completed: false };
  try {
    await client.$connect();
    outcome = { completed: true, value: await operation(client) };
  } catch (error: unknown) {
    operationError = error;
  } finally {
    try {
      await disconnectClient(client, "CLEANUP_CLIENT_DISCONNECT");
    } catch (error: unknown) {
      disconnectError = error;
    }
  }

  if (operationError !== undefined || disconnectError !== undefined) {
    if (operationError !== undefined && disconnectError !== undefined) {
      throw new AggregateError(
        [
          toSafeDatabaseError(operationError, phase),
          toSafeDatabaseError(disconnectError, "CLEANUP_CLIENT_DISCONNECT"),
        ],
        failureMessage,
      );
    }
    if (operationError !== undefined) throw toSafeDatabaseError(operationError, phase);
    throw toSafeDatabaseError(disconnectError, "CLEANUP_CLIENT_DISCONNECT");
  }
  if (!outcome.completed) {
    throw new SafeDatabaseError("DATABASE_UNEXPECTED", phase);
  }
  return outcome.value;
}

async function dropFixtureSchema(): Promise<FixtureCleanupEvidence | undefined> {
  const schema = fixtureSchema;
  if (schema === undefined || testDatabaseUrl === undefined) return undefined;

  await withCleanupClient(async (client) => {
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
  }, "AWOP-08-04 fixture cleanup precondition failed.", "CLEANUP_PRECONDITION");

  await withCleanupClient(
    (client) =>
      client.$executeRawUnsafe(
        `DROP SCHEMA ${quoteFixtureSchema(schema)} CASCADE`,
      ),
    "AWOP-08-04 fixture cleanup failed.",
    "CLEANUP_DROP",
  );

  const evidence = await withCleanupClient(async (client) => {
    const rows = await client.$queryRawUnsafe<Array<{ count: number }>>(
      `
        SELECT count(*)::int AS "count"
        FROM information_schema.schemata
        WHERE schema_name = $1
      `,
      schema,
    );
    assert.equal(rows[0]?.count, 0);
    return Object.freeze({
      schemaExistedBeforeDrop: true,
      schemaExistsAfterDrop: false,
      schemaCountAfterDrop: 0,
      cleanupOperation: "DROP_SCHEMA_CASCADE",
      directAuditMutation: "NONE",
      appendOnlyAuditGuards: "PRESENT_AND_ENABLED_BEFORE_DROP",
    });
  }, "AWOP-08-04 fixture post-drop verification failed.", "CLEANUP_POST_DROP");
  fixtureCleanupEvidence = evidence;
  fixtureSchema = undefined;
  return evidence;
}

function database(): PrismaClientType {
  assert.ok(prisma, "Database integration is disabled.");
  return prisma;
}

function nextId(kind: string): string {
  fixtureSequence += 1;
  return `awop-08-04-r4-${process.pid}-${fixtureSequence}-${kind}`;
}

function nextGithubId(): bigint {
  fixtureSequence += 1;
  return BigInt(Date.now()) * 1_000_000n + BigInt(process.pid % 1_000) + BigInt(fixtureSequence);
}

class ProjectCreationIntegrationDatabase {
  readonly mapRoots: Array<Record<string, unknown>> = [];
  readonly projects = new Set<string>();

  readonly project = {
    create: async (args: { data: Record<string, unknown> }) => {
      const projectId = args.data.projectId;
      assert.equal(typeof projectId, "string");
      if (typeof projectId !== "string") throw new TypeError("projectId");
      assert.equal(this.projects.has(projectId), false);
      this.projects.add(projectId);

      const mapRoots = args.data.mapRoots as {
        create: Record<string, unknown>;
      };
      this.mapRoots.push(mapRoots.create);

      return {
        projectId,
        name: args.data.name,
        createdByUserId: args.data.createdByUserId,
        version: 0,
        createdAt: new Date(CREATED_AT.getTime()),
        updatedAt: new Date(CREATED_AT.getTime()),
      };
    },
  };

  readonly membership = {
    create: async (args: { data: Record<string, unknown> }) => ({
      projectId: args.data.projectId,
      userId: args.data.userId,
      roleKey: args.data.roleKey,
      status: args.data.status,
      joinedAt: new Date(CREATED_AT.getTime()),
      leftAt: null,
      changedByUserId: null,
      version: 0,
      createdAt: new Date(CREATED_AT.getTime()),
      updatedAt: new Date(CREATED_AT.getTime()),
    }),
  };

  readonly restoreGeneration = {
    findFirst: async () => ({ generation: 0n }),
  };

  readonly auditEvent = {
    create: async () => ({}) as Record<string, unknown>,
  };

  async $transaction<T>(
    callback: (transaction: Prisma.TransactionClient) => Promise<T>,
  ): Promise<T> {
    return callback(this as unknown as Prisma.TransactionClient);
  }

  asPrismaClient(): PrismaClient {
    return this as unknown as PrismaClient;
  }
}
class NoopAuditAppendPort {
  append(): void {}
}

class RecordingMapAuditAppendPort {
  readonly events: AuditEventAppendInput[] = [];

  append(
    _transaction: Prisma.TransactionClient,
    input: AuditEventAppendInput,
  ): void {
    this.events.push(input);
  }
}

class DatabaseMembershipAuditAdapter implements MembershipAuditAppendPort {
  constructor(private readonly store: AuditEventStore) {}

  async append(
    transaction: Prisma.TransactionClient,
    input: MembershipAuditAppendInput,
  ): Promise<void> {
    await this.store.append(transaction, {
      auditEventId: randomUUID(),
      projectContext: input.projectContext,
      actorKind: input.actorKind,
      actorId: input.actorId,
      subjectKind: input.subjectKind,
      subjectId: input.subjectId,
      eventKind: input.eventKind,
      outcome: input.outcome,
      payloadDigest: input.payloadDigest ?? `sha256:${"b".repeat(64)}`,
      safeMetadata: {
        ...input.safeMetadata,
        membershipAction: input.action,
      },
      restoreGeneration: input.restoreGeneration,
      createdAt: input.createdAt,
    });
  }
}

function realProjectInput(
  projectId: string,
  actorId: string,
): ProjectCreateInput {
  return {
    projectContext: createProjectContext(projectId),
    actorKind: "USER",
    actorId,
    restoreGeneration: 0,
    payloadDigest: `sha256:${"c".repeat(64)}`,
    safeMetadata: { source: "awop-08-04-r4-version0-integration" },
    createdAt: CREATED_AT,
    name: "Version 0 Integration Project",
  };
}

function realProjectRepository(): ProjectRepository {
  const store = createAuditEventStore();
  return new ProjectRepository(
    database(),
    new DatabaseMembershipAuditAdapter(store),
    { mapAuditAppendPort: createAuditEventAppendPort(store) },
  );
}

async function insertFixtureUser(userId: string): Promise<void> {
  await database().user.create({
    data: {
      userId,
      githubNumericId: nextGithubId(),
      githubAccountName: userId,
    },
  });
}

function classifyDatabaseError(error: unknown): "DATABASE_CONNECTION_FAILED" | "DATABASE_UNEXPECTED" {
  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    ((error as { code?: unknown }).code === "P1001" ||
      (error as { code?: unknown }).code === "P1002" ||
      (error as { code?: unknown }).code === "P1017")
  ) {
    return "DATABASE_CONNECTION_FAILED";
  }
  return "DATABASE_UNEXPECTED";
}

before(async () => {
  if (configurationError !== undefined) throw configurationError;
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
      await adminClient.$executeRawUnsafe(
        `DROP SCHEMA ${quoteFixtureSchema(schema)} CASCADE`,
      );
      fixtureSchema = undefined;
    } catch {
      // Preserve the safe setup error; the dedicated test database can be reset
      // by the integration gate if setup cleanup itself is unavailable.
    }
    throw toSafeDatabaseError(error, "SETUP");
  } finally {
    try {
      await disconnectClient(adminClient, "SETUP_DISCONNECT");
    } catch (error: unknown) {
      throw toSafeDatabaseError(error, "SETUP_DISCONNECT");
    }
  }
});

after(async () => {
  const connectedClient = prisma;
  prisma = undefined;
  let disconnectError: unknown;
  let cleanupError: unknown;
  try {
    if (connectedClient !== undefined) {
      await disconnectClient(connectedClient, "TEST_CLIENT_DISCONNECT");
    }
  } catch (error: unknown) {
    disconnectError = error;
  }
  let evidence: FixtureCleanupEvidence | undefined;
  try {
    evidence = await dropFixtureSchema();
  } catch (error: unknown) {
    cleanupError = error;
  }
  if (disconnectError !== undefined && cleanupError !== undefined) {
    throw new AggregateError(
      [
        toSafeDatabaseError(disconnectError, "TEST_CLIENT_DISCONNECT"),
        toSafeDatabaseError(cleanupError, "UNKNOWN"),
      ],
      "AWOP-08-04 test teardown failed.",
    );
  }
  if (disconnectError !== undefined) {
    throw toSafeDatabaseError(disconnectError, "TEST_CLIENT_DISCONNECT");
  }
  if (cleanupError !== undefined) throw toSafeDatabaseError(cleanupError, "UNKNOWN");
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

class ProjectAuthorizationStub {
  readonly calls: unknown[] = [];
  allowed = true;

  async authorize(input: unknown): Promise<unknown> {
    this.calls.push(input);
    return this.allowed
      ? {
          outcome: "ALLOWED",
          projectId: "project-a",
          roleKey: "PROJECT_ADMIN",
          operationKey: INITIAL_ANALYSIS_PROJECT_OPERATION,
          projectContext: createProjectContext("project-a"),
          userId: "admin-a",
        }
      : { outcome: "DENIED" };
  }
}

class RunnerAuthorizationStub {
  readonly calls: unknown[] = [];
  allowed = true;

  async authorize(input: unknown): Promise<unknown> {
    this.calls.push(input);
    return this.allowed
      ? {
          outcome: "ALLOWED",
          runnerId: "runner-a",
          operationKey: INITIAL_ANALYSIS_RUNNER_OPERATION,
          recordProjectId: "project-a",
          projectContext: createProjectContext("project-a"),
          analystUserId: "analyst-a",
        }
      : { outcome: "DENIED" };
  }
}

class RunnerDelegationStub {
  readonly calls: unknown[] = [];

  async delegate(input: unknown): Promise<void> {
    this.calls.push(input);
  }
}

class AnalysisBindingStub {
  readonly binding: InitialAnalysisBindingRecord = {
    analysisBindingId: "analysis-binding-a",
    projectId: "project-a" as InitialAnalysisBindingRecord["projectId"],
    repositoryId: "repository-a",
    taskId: parsedTaskId,
    runnerId: "runner-a" as InitialAnalysisBindingRecord["runnerId"],
    analystUserId: "analyst-a",
    analysisMode: "INITIAL",
    capabilities: INITIAL_ANALYSIS_RUNNER_CAPABILITIES,
    baseCommitSha: "commit-a",
    baseMapVersionId: null,
    baseMapRootVersion: 0,
    baseSourceDigest: null,
    status: "ACTIVE",
    issuedAt: CREATED_AT,
    expiresAt: new Date(CREATED_AT.getTime() + 30 * 60 * 1000),
    version: 0,
    createdAt: CREATED_AT,
    updatedAt: CREATED_AT,
  };

  async issue(): Promise<InitialAnalysisBindingRecord> {
    return this.binding;
  }
}

function projectInput(): ProjectCreateInput {
  return {
    projectContext: createProjectContext("project-a"),
    actorKind: "USER",
    actorId: "user-a",
    restoreGeneration: 0,
    createdAt: CREATED_AT,
    name: "Project A",
  };
}

function startInput(): InitialAnalysisStartInput {
  return {
    session: { applicationSessionId: "session-a" },
    projectId: "project-a",
    repositoryId: "repository-a",
    taskId: TASK_ID,
    runnerId: "runner-a",
    runnerPrincipal: { opaque: true },
  };
}

test("Project creation creates exactly one empty Project-owned Version 0 root", async () => {
  const database = new ProjectCreationIntegrationDatabase();
  const mapAudit = new RecordingMapAuditAppendPort();
  const repository = new ProjectRepository(
    database.asPrismaClient(),
    new NoopAuditAppendPort(),
    { mapAuditAppendPort: mapAudit },
  );

  const result = await repository.create(projectInput());

  assert.equal(result.repository, null);
  assert.equal(database.projects.size, 1);
  assert.equal(database.mapRoots.length, 1);
  assert.equal(database.mapRoots[0]?.versionNumber, 0);
  assert.equal(database.mapRoots[0]?.status, "CURRENT");
  assert.equal(typeof database.mapRoots[0]?.mapRootId, "string");
  assert.equal("repositoryId" in (database.mapRoots[0] ?? {}), false);
  assert.equal("baseCommitSha" in (database.mapRoots[0] ?? {}), false);
  assert.equal(mapAudit.events.length, 1);
  assert.equal(mapAudit.events[0]?.subjectKind, "MAP");
  assert.equal(mapAudit.events[0]?.eventKind, "STATE_CHANGE");
  assert.equal(mapAudit.events[0]?.outcome, "ACCEPTED");
});

test("Project creation rejects a missing Map Audit port", async () => {
  const database = new ProjectCreationIntegrationDatabase();
  const repository = new ProjectRepository(
    database.asPrismaClient(),
    new NoopAuditAppendPort(),
  );
  await assert.rejects(() => repository.create(projectInput()), (error: unknown) =>
    error instanceof Error && error.message === "Project persistence invariant violated.",
  );
  assert.equal(database.projects.size, 0);
});

test("initial analysis starts only after Project Admin authorization and delegates a read-only grant", async () => {
  const projectAuthorization = new ProjectAuthorizationStub();
  const runnerAuthorization = new RunnerAuthorizationStub();
  const runnerDelegation = new RunnerDelegationStub();
  const analysisBinding = new AnalysisBindingStub();
  const initialAnalysis = createInitialAnalysis({
    projectAuthorization,
    runnerAuthorization,
    runnerDelegation,
    analysisBinding,
  });

  assert.equal(projectAuthorization.calls.length, 0);
  assert.equal(runnerAuthorization.calls.length, 0);
  assert.equal(runnerDelegation.calls.length, 0);

  const result = await initialAnalysis.start(startInput());

  assert.equal(result.outcome, "STARTED");
  assert.equal(projectAuthorization.calls.length, 1);
  assert.equal(runnerAuthorization.calls.length, 1);
  assert.equal(runnerDelegation.calls.length, 1);

  const projectRequest = projectAuthorization.calls[0] as Record<string, unknown>;
  assert.equal(projectRequest.operationKey, INITIAL_ANALYSIS_PROJECT_OPERATION);
  const runnerRequest = runnerAuthorization.calls[0] as Record<string, unknown>;
  assert.equal(runnerRequest.operationKey, INITIAL_ANALYSIS_RUNNER_OPERATION);

  const delegation = runnerDelegation.calls[0] as Record<string, unknown>;
  assert.equal(delegation.analysisMode, "INITIAL");
  assert.deepEqual(delegation.capabilities, INITIAL_ANALYSIS_RUNNER_CAPABILITIES);
  assert.equal(Object.isFrozen(delegation), true);
  assert.equal(Object.isFrozen(delegation.capabilities), true);
  assert.deepEqual(Object.keys(delegation), [
    "projectId",
    "repositoryId",
    "taskId",
    "runnerId",
    "analystUserId",
    "analysisBindingId",
    "analysisMode",
    "capabilities",
    "baseCommitSha",
    "baseMapVersionId",
    "baseMapRootVersion",
    "baseSourceDigest",
    "expiresAt",
  ]);
});

test("non-Project-Admin authorization cannot start initial analysis", async () => {
  const projectAuthorization = new ProjectAuthorizationStub();
  projectAuthorization.allowed = false;
  const runnerAuthorization = new RunnerAuthorizationStub();
  const runnerDelegation = new RunnerDelegationStub();
  const analysisBinding = new AnalysisBindingStub();
  const initialAnalysis = createInitialAnalysis({
    projectAuthorization,
    runnerAuthorization,
    runnerDelegation,
    analysisBinding,
  });

  const result = await initialAnalysis.start(startInput());

  assert.deepEqual(result, { outcome: "DENIED" });
  assert.equal(runnerAuthorization.calls.length, 0);
  assert.equal(runnerDelegation.calls.length, 0);
});

test(
  "real PostgreSQL creates one Version 0 MapRoot and rejects duplicate and concurrent Project creation",
  { skip: !databaseIntegrationAvailable },
  async () => {
    const actorId = nextId("creator");
    await insertFixtureUser(actorId);

    const projectId = nextId("version0");
    const repository = realProjectRepository();
    const created = await repository.create(realProjectInput(projectId, actorId));
    const root = await database().mapRoot.findUnique({ where: { projectId } });
    assert.ok(root);
    const mapAudit = await database().auditEvent.findMany({
      where: { projectId, subjectKind: "MAP", subjectId: root.mapRootId },
      orderBy: { sequence: "asc" },
    });

    assert.equal(created.repository, null);
    assert.equal(await database().project.count({ where: { projectId } }), 1);
    assert.equal(await database().mapRoot.count({ where: { projectId } }), 1);
    assert.equal(root?.versionNumber, 0);
    assert.equal(root?.status, "CURRENT");
    assert.equal(mapAudit.length, 1);
    assert.equal(mapAudit[0]?.eventKind, "STATE_CHANGE");
    assert.equal(mapAudit[0]?.outcome, "ACCEPTED");

    await assert.rejects(() =>
      repository.create(realProjectInput(projectId, actorId)),
    );
    assert.equal(await database().project.count({ where: { projectId } }), 1);
    assert.equal(await database().mapRoot.count({ where: { projectId } }), 1);

    const concurrentProjectId = nextId("concurrent-version0");
    const concurrentInput = realProjectInput(concurrentProjectId, actorId);
    const outcomes = await Promise.allSettled([
      repository.create(concurrentInput),
      repository.create(concurrentInput),
    ]);
    assert.equal(
      outcomes.filter((outcome) => outcome.status === "fulfilled").length,
      1,
    );
    assert.equal(
      outcomes.filter((outcome) => outcome.status === "rejected").length,
      1,
    );
    assert.equal(
      await database().project.count({ where: { projectId: concurrentProjectId } }),
      1,
    );
    const concurrentRoot = await database().mapRoot.findUnique({
      where: { projectId: concurrentProjectId },
    });
    assert.equal(
      await database().mapRoot.count({ where: { projectId: concurrentProjectId } }),
      1,
    );
    assert.equal(concurrentRoot?.versionNumber, 0);
    assert.equal(concurrentRoot?.status, "CURRENT");
  },
);
