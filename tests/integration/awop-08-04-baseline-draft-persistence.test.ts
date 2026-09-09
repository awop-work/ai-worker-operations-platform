import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { after, before, test } from "node:test";
import { join } from "node:path";
import { PrismaClient } from "@prisma/client";
import type { Prisma, PrismaClient as PrismaClientType } from "@prisma/client";

import type {
  AuditEventAppendInput,
  AuditEventAppendPort,
  AuditEventRecord,
} from "@/src/control-server/audit/audit-event-contract.js";
import { createAuditEventStore } from "@/src/control-server/persistence/audit-event-store.js";
import {
  ANALYSIS_BINDING_REPOSITORY_STATE_CONFLICT_CODE,
  BASELINE_DRAFT_REPOSITORY_ANALYST_CONFLICT_CODE,
  BASELINE_DRAFT_REPOSITORY_INPUT_INVALID_CODE,
  BASELINE_DRAFT_REPOSITORY_STATE_CONFLICT_CODE,
  BASELINE_DRAFT_REPOSITORY_UNAVAILABLE_CODE,
  BASELINE_DRAFT_REPOSITORY_VERSION_CONFLICT_CODE,
  BaselineDraftRepositoryError,
  INITIAL_ANALYSIS_BINDING_DEFAULT_TTL_MS,
  createAnalysisBindingRepository,
  createBaselineDraftRepository,
} from "@/src/control-server/persistence/baseline-draft-repository.js";
import { createProjectContext } from "@/src/control-server/persistence/project-context.js";
import {
  parseProjectId,
  parseRunnerId,
  parseTaskId,
  type TaskId,
} from "@/src/awop-protocol/contracts";

const CREATED_AT = new Date("2026-09-03T00:00:00.000Z");
const projectContext = createProjectContext("project-a");
const payloadDigest = `sha256:${"a".repeat(64)}`;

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

type Row = Record<string, unknown>;

type State = {
  drafts: Map<string, Row>;
  histories: Row[];
  repositories: Map<string, Row>;
  tasks: Map<string, Row>;
  taskRepositories: Map<string, Row>;
  runners: Map<string, Row>;
  runnerBindings: Map<string, Row>;
  repositoryRunnerBindings: Map<string, Row>;
  memberships: Map<string, Row>;
  analysisBindings: Map<string, Row>;
  mapRoots: Map<string, Row>;
  mapVersions: Map<string, Row>;
  mapNodes: Map<string, Row>;
  mapVersionNodes: Map<string, Row>;
  mapEdges: Map<string, Row>;
  evidence: Map<string, Row>;
  failMapEdgeCreate: boolean;
  failEvidenceCreate: boolean;
  auditEvents: AuditEventAppendInput[];
};

function cloneRow(row: Row): Row {
  return Object.fromEntries(
    Object.entries(row).map(([key, value]) => [
      key,
      value instanceof Date ? new Date(value.getTime()) : value,
    ]),
  );
}

function cloneState(source: State): State {
  return {
    drafts: new Map([...source.drafts].map(([key, row]) => [key, cloneRow(row)])),
    histories: source.histories.map(cloneRow),
    repositories: new Map([...source.repositories].map(([key, row]) => [key, cloneRow(row)])),
    tasks: new Map([...source.tasks].map(([key, row]) => [key, cloneRow(row)])),
    taskRepositories: new Map([...source.taskRepositories].map(([key, row]) => [key, cloneRow(row)])),
    runners: new Map([...source.runners].map(([key, row]) => [key, cloneRow(row)])),
    runnerBindings: new Map([...source.runnerBindings].map(([key, row]) => [key, cloneRow(row)])),
    repositoryRunnerBindings: new Map([...source.repositoryRunnerBindings].map(([key, row]) => [key, cloneRow(row)])),
    memberships: new Map([...source.memberships].map(([key, row]) => [key, cloneRow(row)])),
    analysisBindings: new Map([...source.analysisBindings].map(([key, row]) => [key, cloneRow(row)])),
    mapRoots: new Map([...source.mapRoots].map(([key, row]) => [key, cloneRow(row)])),
    mapVersions: new Map([...source.mapVersions].map(([key, row]) => [key, cloneRow(row)])),
    mapNodes: new Map([...source.mapNodes].map(([key, row]) => [key, cloneRow(row)])),
    mapVersionNodes: new Map([...source.mapVersionNodes].map(([key, row]) => [key, cloneRow(row)])),
    mapEdges: new Map([...source.mapEdges].map(([key, row]) => [key, cloneRow(row)])),
    evidence: new Map([...source.evidence].map(([key, row]) => [key, cloneRow(row)])),
    failMapEdgeCreate: source.failMapEdgeCreate,
    failEvidenceCreate: source.failEvidenceCreate,
    auditEvents: source.auditEvents.slice(),
  };
}

function copyState(target: State, source: State): void {
  target.drafts = source.drafts;
  target.histories = source.histories;
  target.repositories = source.repositories;
  target.tasks = source.tasks;
  target.taskRepositories = source.taskRepositories;
  target.runners = source.runners;
  target.runnerBindings = source.runnerBindings;
  target.repositoryRunnerBindings = source.repositoryRunnerBindings;
  target.memberships = source.memberships;
  target.analysisBindings = source.analysisBindings;
  target.mapRoots = source.mapRoots;
  target.mapVersions = source.mapVersions;
  target.mapNodes = source.mapNodes;
  target.mapVersionNodes = source.mapVersionNodes;
  target.mapEdges = source.mapEdges;
  target.evidence = source.evidence;
  target.failMapEdgeCreate = source.failMapEdgeCreate;
  target.failEvidenceCreate = source.failEvidenceCreate;
  target.auditEvents = source.auditEvents;
}

function draftKey(projectId: string, baselineDraftId: string): string {
  return `${projectId}\u0000${baselineDraftId}`;
}

function mapVersionKey(projectId: string, mapVersionId: string): string {
  return `${projectId}\u0000${mapVersionId}`;
}

function mapNodeKey(projectId: string, mapNodeId: string): string {
  return `${projectId}\u0000${mapNodeId}`;
}

function mapVersionNodeKey(projectId: string, mapVersionNodeId: string): string {
  return `${projectId}\u0000${mapVersionNodeId}`;
}

function mapEdgeKey(projectId: string, mapEdgeId: string): string {
  return `${projectId}\u0000${mapEdgeId}`;
}

function projectRunnerKey(projectId: string, runnerId: string): string {
  return `${projectId}\u0000${runnerId}`;
}

function projectRepositoryRunnerKey(projectId: string, repositoryId: string, runnerId: string): string {
  return `${projectId}\u0000${repositoryId}\u0000${runnerId}`;
}

function projectUserKey(projectId: string, userId: string): string {
  return `${projectId}\u0000${userId}`;
}

function taskKey(projectId: string, taskId: string): string {
  return `${projectId}\u0000${taskId}`;
}

function taskRepositoryKey(
  projectId: string,
  taskId: string,
  repositoryId: string,
): string {
  return `${projectId}\u0000${taskId}\u0000${repositoryId}`;
}

function evidenceKey(projectId: string, evidenceId: string): string {
  return `${projectId}\u0000${evidenceId}`;
}

function makeDelegates(state: State): Record<string, unknown> {
  return {
    repository: {
      findUnique: async (args: { where: { projectId_repositoryId: { projectId: string; repositoryId: string } } }) => {
        const value = args.where.projectId_repositoryId;
        const row = state.repositories.get(value.repositoryId);
        return row === undefined || row.projectId !== value.projectId ? null : cloneRow(row);
      },
      findFirst: async (args: { where: Row }) => {
        const matches = [...state.repositories.values()].filter(
          (row) => row.projectId === args.where.projectId && row.status === args.where.status,
        );
        matches.sort((left, right) => {
          const leftUpdated = (left.updatedAt as Date).getTime();
          const rightUpdated = (right.updatedAt as Date).getTime();
          if (leftUpdated !== rightUpdated) return rightUpdated - leftUpdated;
          return String(left.repositoryId).localeCompare(String(right.repositoryId));
        });
        return matches[0] === undefined ? null : cloneRow(matches[0]);
      },
    },
    task: {
      findUnique: async (args: { where: { projectId_taskId: { projectId: string; taskId: string } } }) => {
        const value = args.where.projectId_taskId;
        const row = state.tasks.get(taskKey(value.projectId, value.taskId));
        return row === undefined ? null : cloneRow(row);
      },
    },
    taskRepository: {
      findUnique: async (args: { where: { projectId_taskId_repositoryId: { projectId: string; taskId: string; repositoryId: string } } }) => {
        const value = args.where.projectId_taskId_repositoryId;
        const row = state.taskRepositories.get(
          taskRepositoryKey(value.projectId, value.taskId, value.repositoryId),
        );
        return row === undefined ? null : cloneRow(row);
      },
    },
    runner: {
      findUnique: async (args: { where: { runnerId: string } }) => {
        const row = state.runners.get(args.where.runnerId);
        return row === undefined ? null : cloneRow(row);
      },
    },
    runnerBinding: {
      findUnique: async (args: { where: { projectId_runnerId: { projectId: string; runnerId: string } } }) => {
        const value = args.where.projectId_runnerId;
        const row = state.runnerBindings.get(projectRunnerKey(value.projectId, value.runnerId));
        return row === undefined ? null : cloneRow(row);
      },
    },
    repositoryRunnerBinding: {
      findUnique: async (args: { where: { projectId_repositoryId_runnerId: { projectId: string; repositoryId: string; runnerId: string } } }) => {
        const value = args.where.projectId_repositoryId_runnerId;
        const row = state.repositoryRunnerBindings.get(projectRepositoryRunnerKey(value.projectId, value.repositoryId, value.runnerId));
        return row === undefined ? null : cloneRow(row);
      },
    },
    membership: {
      findUnique: async (args: { where: { projectId_userId: { projectId: string; userId: string } } }) => {
        const value = args.where.projectId_userId;
        const row = state.memberships.get(projectUserKey(value.projectId, value.userId));
        return row === undefined ? null : cloneRow(row);
      },
    },
    analysisBinding: {
      findUnique: async (args: { where: { projectId_analysisBindingId: { projectId: string; analysisBindingId: string } } }) => {
        const value = args.where.projectId_analysisBindingId;
        const row = state.analysisBindings.get(draftKey(value.projectId, value.analysisBindingId));
        return row === undefined ? null : cloneRow(row);
      },
      updateMany: async (args: { where: Row; data: Row }) => {
        const key = draftKey(String(args.where.projectId), String(args.where.analysisBindingId));
        const current = state.analysisBindings.get(key);
        if (current === undefined || current.status !== args.where.status) return { count: 0 };
        state.analysisBindings.set(key, {
          ...current,
          ...args.data,
          version: Number(current.version) + 1,
        });
        return { count: 1 };
      },
    },
    mapRoot: {
      findUnique: async (args: { where: { projectId: string } }) =>
        state.mapRoots.get(args.where.projectId) === undefined
          ? null
          : cloneRow(state.mapRoots.get(args.where.projectId) as Row),
      updateMany: async (args: { where: Row; data: Row }) => {
        const current = state.mapRoots.get(String(args.where.projectId));
        if (
          current === undefined ||
          current.versionNumber !== args.where.versionNumber ||
          current.status !== args.where.status
        ) {
          return { count: 0 };
        }
        state.mapRoots.set(String(args.where.projectId), {
          ...current,
          ...args.data,
        });
        return { count: 1 };
      },
    },
    mapVersion: {
      findUnique: async (args: { where: { projectId_mapVersionId: { projectId: string; mapVersionId: string } } }) => {
        const value = args.where.projectId_mapVersionId;
        const row = state.mapVersions.get(mapVersionKey(value.projectId, value.mapVersionId));
        return row === undefined ? null : cloneRow(row);
      },
      findMany: async (args: { where: Row }) =>
        [...state.mapVersions.values()]
          .filter((row) =>
            Object.entries(args.where).every(([key, value]) => row[key] === value),
          )
          .map(cloneRow),
      findFirst: async (args: { where: Row }) => {
        const matches = [...state.mapVersions.values()].filter(
          (row) =>
            row.projectId === args.where.projectId &&
            row.repositoryId === args.where.repositoryId &&
            row.mapKind === args.where.mapKind &&
            row.status === args.where.status,
        );
        matches.sort((left, right) => {
          const versionDifference = Number(right.versionNumber) - Number(left.versionNumber);
          if (versionDifference !== 0) return versionDifference;
          return String(left.mapVersionId).localeCompare(String(right.mapVersionId));
        });
        return matches[0] === undefined ? null : cloneRow(matches[0]);
      },
      updateMany: async (args: { where: Row; data: Row }) => {
        const key = mapVersionKey(String(args.where.projectId), String(args.where.mapVersionId));
        const current = state.mapVersions.get(key);
        if (
          current === undefined ||
          !Object.entries(args.where).every(([field, value]) => current[field] === value)
        ) {
          return { count: 0 };
        }
        state.mapVersions.set(key, { ...current, ...args.data });
        return { count: 1 };
      },
      create: async (args: { data: Row }) => {
        const key = mapVersionKey(String(args.data.projectId), String(args.data.mapVersionId));
        if (state.mapVersions.has(key)) throw { code: "P2002" };
        const row = cloneRow(args.data);
        state.mapVersions.set(key, row);
        return row;
      },
    },
    mapNode: {
      findUnique: async (args: { where: Row }) => {
        const scopedIdentity = args.where.projectId_repositoryId_mapKind_identityKey as
          | { projectId: string; repositoryId: string; mapKind: string; identityKey: string }
          | undefined;
        const mapNode = args.where.projectId_mapNodeId as
          | { projectId: string; mapNodeId: string }
          | undefined;
        const row = [...state.mapNodes.values()].find((candidate) =>
          scopedIdentity !== undefined
            ? candidate.projectId === scopedIdentity.projectId &&
              candidate.repositoryId === scopedIdentity.repositoryId &&
              candidate.mapKind === scopedIdentity.mapKind &&
              candidate.identityKey === scopedIdentity.identityKey
            : mapNode !== undefined &&
              candidate.projectId === mapNode.projectId &&
              candidate.mapNodeId === mapNode.mapNodeId,
        );
        return row === undefined ? null : cloneRow(row);
      },
      create: async (args: { data: Row }) => {
        const key = mapNodeKey(String(args.data.projectId), String(args.data.mapNodeId));
        if (state.mapNodes.has(key)) throw { code: "P2002" };
        const duplicate = [...state.mapNodes.values()].some(
          (row) =>
            args.data.repositoryId !== null &&
            args.data.repositoryId !== undefined &&
            row.projectId === args.data.projectId &&
            row.repositoryId === args.data.repositoryId &&
            row.mapKind === args.data.mapKind &&
            row.identityKey === args.data.identityKey,
        );
        if (duplicate) throw { code: "P2002" };
        const row = cloneRow(args.data);
        state.mapNodes.set(key, row);
        return row;
      },
    },
    mapVersionNode: {
      findMany: async (args: { where: Row }) =>
        [...state.mapVersionNodes.values()]
          .filter((row) =>
            Object.entries(args.where).every(([key, value]) => row[key] === value),
          )
          .map(cloneRow),
      create: async (args: { data: Row }) => {
        const key = mapVersionNodeKey(String(args.data.projectId), String(args.data.mapVersionNodeId));
        if (state.mapVersionNodes.has(key)) throw { code: "P2002" };
        const duplicate = [...state.mapVersionNodes.values()].some(
          (row) =>
            row.projectId === args.data.projectId &&
            row.mapVersionId === args.data.mapVersionId &&
            row.mapNodeId === args.data.mapNodeId,
        );
        if (duplicate) throw { code: "P2002" };
        const row = cloneRow(args.data);
        state.mapVersionNodes.set(key, row);
        return row;
      },
    },
    mapEdge: {
      findMany: async (args: { where: Row }) =>
        [...state.mapEdges.values()]
          .filter((row) =>
            Object.entries(args.where).every(([key, value]) => row[key] === value),
          )
          .map(cloneRow),
      create: async (args: { data: Row }) => {
        if (state.failMapEdgeCreate) throw new Error("map edge create failed");
        const key = mapEdgeKey(String(args.data.projectId), String(args.data.mapEdgeId));
        if (state.mapEdges.has(key)) throw { code: "P2002" };
        const duplicate = [...state.mapEdges.values()].some(
          (row) =>
            row.projectId === args.data.projectId &&
            row.mapVersionId === args.data.mapVersionId &&
            row.sourceNodeId === args.data.sourceNodeId &&
            row.targetNodeId === args.data.targetNodeId &&
            row.relationKind === args.data.relationKind,
        );
        if (duplicate) throw { code: "P2002" };
        const row = cloneRow(args.data);
        state.mapEdges.set(key, row);
        return row;
      },
    },
    evidence: {
      create: async (args: { data: Row }) => {
        if (state.failEvidenceCreate) throw new Error("evidence create failed");
        const key = evidenceKey(String(args.data.projectId), String(args.data.evidenceId));
        if (state.evidence.has(key)) throw { code: "P2002" };
        const row = cloneRow(args.data);
        state.evidence.set(key, row);
        return row;
      },
    },
    baselineDraft: {
      create: async (args: { data: Row }) => {
        const key = draftKey(String(args.data.projectId), String(args.data.baselineDraftId));
        if (state.drafts.has(key)) throw { code: "P2002" };
        const row = cloneRow(args.data);
        state.drafts.set(key, row);
        return row;
      },
      findFirst: async (args: { where: { projectId: string; baselineDraftId: string } }) => {
        const row = state.drafts.get(draftKey(args.where.projectId, args.where.baselineDraftId));
        return row === undefined ? null : cloneRow(row);
      },
      updateMany: async (args: { where: Row; data: Row }) => {
        const key = draftKey(String(args.where.projectId), String(args.where.baselineDraftId));
        const current = state.drafts.get(key);
        if (
          current === undefined ||
          current.version !== args.where.version ||
          current.status !== args.where.status
        ) {
          return { count: 0 };
        }
        state.drafts.set(key, {
          ...current,
          ...args.data,
          version: Number(current.version) + 1,
        });
        return { count: 1 };
      },
    },
    baselineDraftHistory: {
      create: async (args: { data: Row }) => {
        const row = cloneRow(args.data);
        state.histories.push(row);
        return row;
      },
      findMany: async () => state.histories.map(cloneRow),
    },
  };
}

class TransactionalDraftDatabase {
  state: State = {
    drafts: new Map(),
    histories: [],
    repositories: new Map([
      ["repository-a", {
        projectId: "project-a",
        repositoryId: "repository-a",
        currentCommitSha: "commit-a",
        status: "ACTIVE",
        updatedAt: new Date(CREATED_AT.getTime()),
      }],
    ]),
    tasks: new Map([
      [taskKey("project-a", "task-a"), {
        projectId: "project-a",
        taskId: "task-a",
        taskKind: "EXPLORE",
      }],
    ]),
    taskRepositories: new Map([
      [taskRepositoryKey("project-a", "task-a", "repository-a"), {
        projectId: "project-a",
        taskId: "task-a",
        repositoryId: "repository-a",
      }],
    ]),
    runners: new Map([
      ["runner-a", {
        runnerId: "runner-a",
        ownerUserId: "analyst-a",
        status: "AVAILABLE",
      }],
    ]),
    runnerBindings: new Map([
      [projectRunnerKey("project-a", "runner-a"), {
        projectId: "project-a",
        runnerId: "runner-a",
        status: "ACTIVE",
      }],
    ]),
    repositoryRunnerBindings: new Map([
      [projectRepositoryRunnerKey("project-a", "repository-a", "runner-a"), {
        projectId: "project-a",
        repositoryId: "repository-a",
        runnerId: "runner-a",
        status: "ALLOWED",
      }],
    ]),
    memberships: new Map([
      [projectUserKey("project-a", "analyst-a"), {
        projectId: "project-a",
        userId: "analyst-a",
        status: "ACTIVE",
        leftAt: null,
      }],
    ]),
    analysisBindings: new Map([
      [draftKey("project-a", "binding-a"), {
        analysisBindingId: "binding-a",
        projectId: "project-a",
        taskId: "task-a",
        repositoryId: "repository-a",
        runnerId: "runner-a",
        analystUserId: "analyst-a",
        analysisMode: "INITIAL",
        capabilities: ["REPOSITORY_READ", "MAP_DRAFT_SUBMIT"],
        baseCommitSha: "commit-a",
        baseMapVersionId: null,
        baseMapRootVersion: 0,
        baseSourceDigest: null,
        status: "ACTIVE",
        issuedAt: CREATED_AT,
        expiresAt: new Date(CREATED_AT.getTime() + 30 * 60 * 1000),
        claimedAt: null,
        version: 0,
        createdAt: CREATED_AT,
        updatedAt: CREATED_AT,
      }],
    ]),
    mapRoots: new Map([
      ["project-a", {
        projectId: "project-a",
        versionNumber: 0,
        status: "CURRENT",
      }],
    ]),
    mapVersions: new Map(),
    mapNodes: new Map(),
    mapVersionNodes: new Map(),
    mapEdges: new Map(),
    evidence: new Map(),
    failMapEdgeCreate: false,
    failEvidenceCreate: false,
    auditEvents: [],
  };

  private readonly delegates = makeDelegates(this.state);

  get repository(): unknown { return this.delegates.repository; }
  get task(): unknown { return this.delegates.task; }
  get taskRepository(): unknown { return this.delegates.taskRepository; }
  get runner(): unknown { return this.delegates.runner; }
  get runnerBinding(): unknown { return this.delegates.runnerBinding; }
  get repositoryRunnerBinding(): unknown { return this.delegates.repositoryRunnerBinding; }
  get membership(): unknown { return this.delegates.membership; }
  get analysisBinding(): unknown { return this.delegates.analysisBinding; }
  get mapRoot(): unknown { return this.delegates.mapRoot; }
  get mapVersion(): unknown { return this.delegates.mapVersion; }
  get mapNode(): unknown { return this.delegates.mapNode; }
  get mapVersionNode(): unknown { return this.delegates.mapVersionNode; }
  get mapEdge(): unknown { return this.delegates.mapEdge; }
  get evidence(): unknown { return this.delegates.evidence; }
  get baselineDraft(): unknown { return this.delegates.baselineDraft; }
  get baselineDraftHistory(): unknown { return this.delegates.baselineDraftHistory; }

  async $transaction<T>(
    callback: (transaction: Prisma.TransactionClient) => Promise<T>,
  ): Promise<T> {
    const transaction = new DraftTransaction(cloneState(this.state));
    const result = await callback(transaction.asTransaction());
    copyState(this.state, transaction.state);
    return result;
  }

  asPrismaClient(): PrismaClient { return this as unknown as PrismaClient; }
}

class DraftTransaction {
  private readonly delegates: Record<string, unknown>;

  constructor(public state: State) {
    this.delegates = makeDelegates(state);
  }

  get repository(): unknown { return this.delegates.repository; }
  get task(): unknown { return this.delegates.task; }
  get taskRepository(): unknown { return this.delegates.taskRepository; }
  get runner(): unknown { return this.delegates.runner; }
  get runnerBinding(): unknown { return this.delegates.runnerBinding; }
  get repositoryRunnerBinding(): unknown { return this.delegates.repositoryRunnerBinding; }
  get membership(): unknown { return this.delegates.membership; }
  get analysisBinding(): unknown { return this.delegates.analysisBinding; }
  get mapRoot(): unknown { return this.delegates.mapRoot; }
  get mapVersion(): unknown { return this.delegates.mapVersion; }
  get mapNode(): unknown { return this.delegates.mapNode; }
  get mapVersionNode(): unknown { return this.delegates.mapVersionNode; }
  get mapEdge(): unknown { return this.delegates.mapEdge; }
  get evidence(): unknown { return this.delegates.evidence; }
  get baselineDraft(): unknown { return this.delegates.baselineDraft; }
  get baselineDraftHistory(): unknown { return this.delegates.baselineDraftHistory; }

  asTransaction(): Prisma.TransactionClient { return this as unknown as Prisma.TransactionClient; }
}

class RecordingAuditPort implements AuditEventAppendPort {
  fail = false;

  async append(
    transaction: Prisma.TransactionClient,
    input: AuditEventAppendInput,
  ): Promise<AuditEventRecord> {
    if (this.fail) throw new Error("audit append failed");
    const state = (transaction as unknown as DraftTransaction).state;
    state.auditEvents.push(input);
    return {
      ...input,
      sequence: BigInt(state.auditEvents.length - 1),
    } as unknown as AuditEventRecord;
  }
}

function baselineContent(
  options: Readonly<{
    displayName?: string;
    responsibility?: string;
    baseMapVersionId?: string;
    baseCommitSha?: string;
    projectId?: string;
    repositoryId?: string;
    taskId?: string;
  }> = {},
): Record<string, unknown> {
  const baseCommitSha = options.baseCommitSha ?? "commit-a";
  return {
    schemaVersion: 1,
    projectId: options.projectId ?? "project-a",
    taskId: options.taskId ?? "task-a",
    repositoryId: options.repositoryId ?? "repository-a",
    ...(options.baseMapVersionId === undefined
      ? {}
      : { baseMapVersionId: options.baseMapVersionId }),
    mapKind: "REPOSITORY_CODE_GRAPH",
    applyStatus: "PROPOSED",
    analyzerId: "generic",
    analyzerInterfaceVersion: 1,
    analyzerVersion: "1.0.0",
    analysisMode: "INITIAL",
    baseCommitSha,
    targetCommitSha: baseCommitSha,
    gitTreeSha: "tree-a",
    analysisScope: {
      mode: "INITIAL",
      kind: "REPOSITORY",
      paths: ["src", "src/index.ts", "src/helper.ts"],
    },
    nodes: [
      {
        mapKind: "REPOSITORY_CODE_GRAPH",
        nodeKind: "DIRECTORY",
        status: "PROPOSED",
        identityKey: "directory:src",
        path: "src",
        operation: "ADD",
        entryKind: "DIRECTORY",
        mode: "040000",
        objectId: "directory-object",
        displayName: "src",
        responsibility: "Source files",
      },
      {
        mapKind: "REPOSITORY_CODE_GRAPH",
        nodeKind: "FILE",
        status: "PROPOSED",
        identityKey: "file:src/index.ts",
        path: "src/index.ts",
        operation: "ADD",
        entryKind: "FILE",
        mode: "100644",
        objectId: "index-object",
        displayName: options.displayName ?? "index.ts",
        responsibility: options.responsibility ?? "Entry point",
      },
      {
        mapKind: "REPOSITORY_CODE_GRAPH",
        nodeKind: "FILE",
        status: "PROPOSED",
        identityKey: "file:src/helper.ts",
        path: "src/helper.ts",
        operation: "ADD",
        entryKind: "FILE",
        mode: "100644",
        objectId: "helper-object",
        displayName: "helper.ts",
        responsibility: "Shared helper",
      },
    ],
    edges: [
      {
        sourceIdentityKey: "directory:src",
        targetIdentityKey: "file:src/index.ts",
        relationKind: "CONTAINS",
        operation: "ADD",
        status: "PROPOSED",
      },
      {
        sourceIdentityKey: "directory:src",
        targetIdentityKey: "file:src/helper.ts",
        relationKind: "CONTAINS",
        operation: "ADD",
        status: "PROPOSED",
      },
    ],
    evidence: [
      {
        evidenceKind: "ANALYZER_RESULT",
        sourceKind: "GENERIC_ANALYZER",
        summary: {
          analyzerId: "generic",
          analyzerInterfaceVersion: 1,
          analyzerVersion: "1.0.0",
          analysisMode: "INITIAL",
          baseCommitSha,
          targetCommitSha: baseCommitSha,
          gitTreeSha: "tree-a",
          analyzedPathCount: 3,
          changeCount: 3,
          unsupportedFormatCount: 0,
          unconfirmedItemCount: 0,
        },
      },
    ],
    unsupportedFormats: [],
    unconfirmedItems: [],
  };
}

function unreadableBaselineContent(): Record<string, unknown> {
  const content = baselineContent();
  content.analysisScope = {
    mode: "INITIAL",
    kind: "REPOSITORY",
    paths: ["src", "src/index.ts", "src/helper.ts", "src/unreadable.ts"],
  };
  content.nodes = [
    ...(content.nodes as readonly Record<string, unknown>[]),
    {
      mapKind: "REPOSITORY_CODE_GRAPH",
      nodeKind: "FILE",
      status: "PROPOSED",
      identityKey: "file:src/unreadable.ts",
      path: "src/unreadable.ts",
      operation: "ADD",
      entryKind: "FILE",
      mode: "100644",
      objectId: "unreadable-object",
      displayName: "unreadable.ts",
      responsibility: "Unreadable source file",
    },
  ];
  content.edges = [
    ...(content.edges as readonly Record<string, unknown>[]),
    {
      sourceIdentityKey: "directory:src",
      targetIdentityKey: "file:src/unreadable.ts",
      relationKind: "CONTAINS",
      operation: "ADD",
      status: "PROPOSED",
    },
  ];
  content.evidence = (content.evidence as readonly Record<string, unknown>[]).map(
    (item) => ({
      ...item,
      summary: {
        ...(item.summary as Record<string, unknown>),
        analyzedPathCount: 4,
        changeCount: 4,
        unconfirmedItemCount: 1,
      },
    }),
  );
  content.unconfirmedItems = [
    { path: "src/unreadable.ts", reason: "UNREADABLE_FILE" },
  ];
  return content;
}

function assertNodeStatuses(content: unknown, expectedStatus: "PROPOSED" | "ACTIVE"): void {
  assert.ok(typeof content === "object" && content !== null && !Array.isArray(content));
  const nodes = (content as { nodes?: unknown }).nodes;
  assert.ok(Array.isArray(nodes));
  for (const node of nodes) {
    assert.ok(typeof node === "object" && node !== null && !Array.isArray(node));
    assert.equal((node as { status?: unknown }).status, expectedStatus);
  }
}

function auditEvent(
  auditEventId: string,
  actorId: string,
  baselineDraftId = "draft-a",
): AuditEventAppendInput {
  return {
    auditEventId,
    projectContext,
    actorKind: "USER",
    actorId,
    subjectKind: "MAP",
    subjectId: baselineDraftId,
    eventKind: "STATE_CHANGE",
    outcome: "ACCEPTED",
    payloadDigest,
    restoreGeneration: 0,
    createdAt: CREATED_AT,
  };
}

function input(
  overrides: Record<string, unknown> & { expectedVersion: unknown },
): import("@/src/control-server/persistence/baseline-draft-repository.js").BaselineDraftMutationInput;
function input(
  overrides?: Record<string, unknown>,
): import("@/src/control-server/persistence/baseline-draft-repository.js").BaselineDraftCreateInput;
function input(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  const baselineDraftId =
    typeof overrides.baselineDraftId === "string"
      ? overrides.baselineDraftId
      : "draft-a";
  const defaults: Record<string, unknown> = {
    projectContext,
    baselineDraftId,
    analysisBindingId: "binding-a",
    actorUserId: "analyst-a",
    auditEvent: auditEvent("audit-default", "analyst-a", baselineDraftId),
  };
  if (!Object.prototype.hasOwnProperty.call(overrides, "expectedVersion")) {
    defaults.content = baselineContent();
  }
  return { ...defaults, ...overrides };
}

function activeAnalysisBinding(
  options: Readonly<{
    analysisBindingId: string;
    repositoryId: string;
    baseCommitSha: string;
    baseMapRootVersion: number;
    taskId?: string;
    baseMapVersionId?: string | null;
    baseSourceDigest?: string | null;
  }>,
): Row {
  const baseMapVersionId = options.baseMapVersionId ?? null;
  const baseSourceDigest = options.baseSourceDigest ?? null;
  return {
    analysisBindingId: options.analysisBindingId,
    projectId: "project-a",
    taskId: options.taskId ?? "task-a",
    repositoryId: options.repositoryId,
    runnerId: "runner-a",
    analystUserId: "analyst-a",
    analysisMode: "INITIAL",
    capabilities: ["REPOSITORY_READ", "MAP_DRAFT_SUBMIT"],
    baseCommitSha: options.baseCommitSha,
    baseMapVersionId,
    baseMapRootVersion: options.baseMapRootVersion,
    baseSourceDigest,
    status: "ACTIVE",
    issuedAt: CREATED_AT,
    expiresAt: new Date(CREATED_AT.getTime() + 30 * 60 * 1000),
    claimedAt: null,
    version: 0,
    createdAt: CREATED_AT,
    updatedAt: CREATED_AT,
  };
}

function repository(
  database: TransactionalDraftDatabase,
  auditEventAppendPort?: AuditEventAppendPort,
  now: () => Date = () => CREATED_AT,
) {
  return createBaselineDraftRepository(database.asPrismaClient(), {
    idFactory: (() => {
      let sequence = 0;
      return () => `generated-${++sequence}`;
    })(),
    now,
    ...(auditEventAppendPort === undefined ? {} : { auditEventAppendPort }),
  });
}

function classifyDatabaseError(
  error: unknown,
): "DATABASE_CONNECTION_FAILED" | "DATABASE_UNEXPECTED" {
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

class FailingAuditPort implements AuditEventAppendPort {
  append(): never {
    throw new Error("injected audit append failure");
  }
}

function realAuditEvent(
  context: ReturnType<typeof createProjectContext>,
  baselineDraftId: string,
  auditEventId: string,
  actorId: string,
): AuditEventAppendInput {
  return {
    auditEventId,
    projectContext: context,
    actorKind: "USER",
    actorId,
    subjectKind: "MAP",
    subjectId: baselineDraftId,
    eventKind: "STATE_CHANGE",
    outcome: "ACCEPTED",
    payloadDigest: `sha256:${"f".repeat(64)}`,
    restoreGeneration: 0,
    createdAt: CREATED_AT,
  };
}

async function insertRealFixtureUser(userId: string): Promise<void> {
  await database().user.create({
    data: {
      userId,
      githubNumericId: nextGithubId(),
      githubAccountName: userId,
    },
  });
}

async function insertRealDraftFixture(
  projectId: string,
  repositoryId: string,
  analystId: string,
  adminId: string,
): Promise<{
  context: ReturnType<typeof createProjectContext>;
  analysisBindingId: string;
  taskId: TaskId;
}> {
  const context = createProjectContext(projectId);
  const runnerId = `${projectId}-runner-a`;
  const taskId = parseTaskId(`${projectId}-initial-analysis-task`);
  await Promise.all([
    insertRealFixtureUser(analystId),
    insertRealFixtureUser(adminId),
  ]);
  await database().project.create({
    data: {
      projectId,
      name: "Baseline Draft Integration Project",
      createdByUserId: adminId,
      version: 0,
      createdAt: CREATED_AT,
      updatedAt: CREATED_AT,
    },
  });
  await database().projectRole.create({
    data: {
      projectId,
      roleKey: "MEMBER",
      version: 0,
      createdAt: CREATED_AT,
      updatedAt: CREATED_AT,
    },
  });
  await database().membership.create({
    data: {
      projectId,
      userId: analystId,
      roleKey: "MEMBER",
      status: "ACTIVE",
      joinedAt: CREATED_AT,
      leftAt: null,
      changedByUserId: adminId,
      version: 0,
      createdAt: CREATED_AT,
      updatedAt: CREATED_AT,
    },
  });
  await database().repository.create({
    data: {
      repositoryId,
      projectId,
      normalizedIdentifier: `owner/${projectId}`,
      baseBranch: "main",
      currentCommitSha: "commit-a",
      status: "ACTIVE",
      createdByUserId: adminId,
      version: 0,
      createdAt: CREATED_AT,
      updatedAt: CREATED_AT,
      disabledAt: null,
    },
  });
  const requestId = `${projectId}-initial-analysis-request`;
  const contractRootId = `${projectId}-initial-analysis-contract-root`;
  const contractVersionId = `${projectId}-initial-analysis-contract-version`;
  const taskPlanId = `${projectId}-initial-analysis-task-plan`;
  const taskScope = [{ repositoryId, path: "." }];
  await database().request.create({
    data: {
      requestId,
      projectId,
      requesterUserId: adminId,
      status: "APPROVED",
      version: 0,
      createdAt: CREATED_AT,
      updatedAt: CREATED_AT,
    },
  });
  await database().contractRoot.create({
    data: {
      contractRootId,
      projectId,
      requestId,
      requesterUserId: adminId,
      createdAt: CREATED_AT,
    },
  });
  await database().contractVersion.create({
    data: {
      contractVersionId,
      projectId,
      contractRootId,
      versionNumber: 1,
      goal: "Initial repository analysis",
      acceptanceCriteria: [],
      scope: taskScope,
      forbiddenScope: [],
      constraints: [],
      nonGoals: [],
      validationRequirements: [],
      knownRisks: [],
      humanGateConditions: [],
      evidenceRefs: [],
      contentDigest: `sha256:${"1".repeat(64)}`,
      createdByUserId: adminId,
      createdAt: CREATED_AT,
    },
  });
  await database().taskPlan.create({
    data: {
      taskPlanId,
      projectId,
      requestId,
      approvedContractVersionId: contractVersionId,
      revisionNumber: 1,
      status: "READY",
      scope: taskScope,
      version: 0,
      createdByUserId: adminId,
      createdAt: CREATED_AT,
      updatedAt: CREATED_AT,
    },
  });
  await database().task.create({
    data: {
      taskId,
      projectId,
      taskPlanId,
      title: "Initial repository analysis",
      taskKind: "EXPLORE",
      displayState: "READY",
      internalStage: null,
      scope: taskScope,
      version: 0,
      createdByUserId: analystId,
      createdAt: CREATED_AT,
      updatedAt: CREATED_AT,
      completedAt: null,
    },
  });
  await database().taskRepository.create({
    data: {
      projectId,
      taskId,
      repositoryId,
      baseBranch: "main",
      baseCommitSha: "commit-a",
      scope: taskScope,
      scopeDigest: `sha256:${"2".repeat(64)}`,
    },
  });
  await database().mapRoot.create({
    data: {
      mapRootId: `root-${projectId}`,
      projectId,
      versionNumber: 0,
      status: "CURRENT",
      createdAt: CREATED_AT,
      updatedAt: CREATED_AT,
    },
  });
  await database().runner.create({
    data: {
      runnerId,
      ownerUserId: analystId,
      displayName: "Runner A",
      platform: "MACOS",
      status: "AVAILABLE",
      version: 0,
      createdAt: CREATED_AT,
      updatedAt: CREATED_AT,
    },
  });
  await database().runnerBinding.create({
    data: {
      runnerBindingId: `${projectId}-runner-binding-a`,
      projectId,
      runnerId,
      status: "ACTIVE",
      changedByUserId: adminId,
      version: 0,
      createdAt: CREATED_AT,
      updatedAt: CREATED_AT,
    },
  });
  await database().repositoryRunnerBinding.create({
    data: {
      repositoryRunnerBindingId: `${projectId}-repository-runner-binding-a`,
      projectId,
      repositoryId,
      runnerId,
      status: "ALLOWED",
      authorizedByUserId: adminId,
      authorizedAt: CREATED_AT,
      version: 0,
      createdAt: CREATED_AT,
      updatedAt: CREATED_AT,
    },
  });
  const analysisBinding = await createAnalysisBindingRepository({
    client: database(),
    bindingIdFactory: () => `${projectId}-analysis-binding-a`,
    now: () => CREATED_AT,
  }).issue({
    projectContext: context,
    projectId: context.projectId,
    repositoryId,
    taskId,
    runnerId: parseRunnerId(runnerId),
    analystUserId: analystId,
    analysisMode: "INITIAL",
    capabilities: ["REPOSITORY_READ", "MAP_DRAFT_SUBMIT"],
  });
  return { context, analysisBindingId: analysisBinding.analysisBindingId, taskId };
}

test("initial-analysis binding requires an existing EXPLORE Task relationship", async () => {
  const issue = (
    database: TransactionalDraftDatabase,
    taskId: TaskId = parseTaskId("task-a"),
  ) =>
    createAnalysisBindingRepository({
      client: database.asPrismaClient(),
      bindingIdFactory: () => "generated-analysis-binding",
      now: () => CREATED_AT,
    }).issue({
      projectContext,
      projectId: parseProjectId("project-a"),
      repositoryId: "repository-a",
      taskId,
      runnerId: parseRunnerId("runner-a"),
      analystUserId: "analyst-a",
      analysisMode: "INITIAL",
      capabilities: ["REPOSITORY_READ", "MAP_DRAFT_SUBMIT"],
    });

  const invalidations: readonly ((database: TransactionalDraftDatabase) => void)[] = [
    (database) => database.state.tasks.delete(taskKey("project-a", "task-a")),
    (database) =>
      database.state.tasks.set(taskKey("project-a", "task-a"), {
        projectId: "project-a",
        taskId: "task-a",
        taskKind: "IMPLEMENT",
      }),
    (database) =>
      database.state.taskRepositories.delete(
        taskRepositoryKey("project-a", "task-a", "repository-a"),
      ),
  ];

  for (const invalidate of invalidations) {
    const database = new TransactionalDraftDatabase();
    invalidate(database);
    await assert.rejects(
      () => issue(database),
      (error: unknown) =>
        error instanceof BaselineDraftRepositoryError &&
        error.code === ANALYSIS_BINDING_REPOSITORY_STATE_CONFLICT_CODE,
    );
    assert.equal(database.state.analysisBindings.size, 1);
  }

  const database = new TransactionalDraftDatabase();
  await assert.rejects(
    () => issue(database, parseTaskId("task-b")),
    (error: unknown) =>
      error instanceof BaselineDraftRepositoryError &&
      error.code === ANALYSIS_BINDING_REPOSITORY_STATE_CONFLICT_CODE,
  );
  assert.equal(database.state.analysisBindings.size, 1);
});

test("an expired ACTIVE binding cannot claim a new Draft", async () => {
  const database = new TransactionalDraftDatabase();
  const audit = new RecordingAuditPort();
  const expiry = new Date(
    CREATED_AT.getTime() + INITIAL_ANALYSIS_BINDING_DEFAULT_TTL_MS,
  );
  const draftRepository = repository(database, audit, () => expiry);

  await assert.rejects(
    () => draftRepository.create(input()),
    (error: unknown) =>
      error instanceof BaselineDraftRepositoryError &&
      error.code === BASELINE_DRAFT_REPOSITORY_STATE_CONFLICT_CODE,
  );
  assert.equal(database.state.analysisBindings.get(draftKey("project-a", "binding-a"))?.status, "ACTIVE");
  assert.equal(database.state.analysisBindings.get(draftKey("project-a", "binding-a"))?.claimedAt, null);
  assert.equal(database.state.drafts.size, 0);
  assert.equal(database.state.histories.length, 0);
  assert.equal(database.state.auditEvents.length, 0);
});

test("a CLAIMED binding keeps its Draft lifecycle available after expiry", async () => {
  const database = new TransactionalDraftDatabase();
  const audit = new RecordingAuditPort();
  let currentTime = CREATED_AT;
  const draftRepository = repository(
    database,
    audit,
    () => new Date(currentTime.getTime()),
  );

  await draftRepository.create(input());
  currentTime = new Date(
    CREATED_AT.getTime() + INITIAL_ANALYSIS_BINDING_DEFAULT_TTL_MS,
  );

  const edited = await draftRepository.edit(
    input({
      expectedVersion: 0,
      content: baselineContent({ displayName: "Reviewed" }),
      auditEvent: auditEvent("audit-expired-edit", "analyst-a"),
    }),
  );
  const submitted = await draftRepository.submit(
    input({
      expectedVersion: edited.draft.version,
      auditEvent: auditEvent("audit-expired-submit", "analyst-a"),
    }),
  );
  const confirmed = await draftRepository.confirm(
    input({
      actorUserId: "admin-a",
      expectedVersion: submitted.draft.version,
      auditEvent: auditEvent("audit-expired-confirm", "admin-a"),
    }),
  );

  assert.equal(confirmed.draft.status, "CONFIRMED");
  assert.equal(confirmed.draft.confirmedByUserId, "admin-a");
  assert.equal(database.state.analysisBindings.get(draftKey("project-a", "binding-a"))?.status, "CLAIMED");
  assert.equal(
    (
      database.state.analysisBindings.get(draftKey("project-a", "binding-a"))
        ?.expiresAt as Date
    ).getTime(),
    CREATED_AT.getTime() + INITIAL_ANALYSIS_BINDING_DEFAULT_TTL_MS,
  );
  assert.equal(database.state.mapRoots.get("project-a")?.versionNumber, 1);
  assert.equal(database.state.mapVersions.size, 1);
  assert.equal(database.state.evidence.size, 1);
  assert.equal(database.state.histories.length, 4);
  assert.equal(database.state.auditEvents.length, 5);
  assert.equal(
    database.state.auditEvents.filter(
      (event) =>
        (event.safeMetadata as Record<string, unknown> | undefined)?.mapAction ===
        "BASELINE_VERSION_UPDATE",
    ).length,
    1,
  );
});

test("Draft binding, lifecycle Audit, and confirm atomically publish the Baseline Map", async () => {
  const database = new TransactionalDraftDatabase();
  const audit = new RecordingAuditPort();
  const draftRepository = repository(database, audit);

  const created = await draftRepository.create(
    input({ content: baselineContent({ displayName: "Initial" }), reason: "Analyzer result" }),
  );
  await draftRepository.edit(
    input({
      expectedVersion: 0,
      content: baselineContent({
        displayName: "Renamed",
        responsibility: "Renamed entry",
      }),
      auditEvent: auditEvent("audit-edit", "analyst-a"),
    }),
  );
  await draftRepository.submit(
    input({
      expectedVersion: 1,
      auditEvent: auditEvent("audit-submit", "analyst-a"),
    }),
  );
  const confirmed = await draftRepository.confirm(
    input({
      actorUserId: "admin-a",
      expectedVersion: 2,
      auditEvent: auditEvent("audit-confirm", "admin-a"),
    }),
  );

  assert.equal(created.draft.repositoryId, "repository-a");
  assert.equal(created.draft.baseCommitSha, "commit-a");
  assert.equal(created.draft.baseMapVersionId, null);
  assert.equal(created.draft.baseMapRootVersion, 0);
  assert.equal(created.draft.baseSourceDigest, null);
  assert.equal(confirmed.draft.status, "CONFIRMED");
  assert.equal(confirmed.draft.confirmedByUserId, "admin-a");
  assert.equal(database.state.mapRoots.get("project-a")?.versionNumber, 1);
  assert.equal(database.state.mapVersions.size, 1);
  const mapVersion = [...database.state.mapVersions.values()][0];
  assert.equal(mapVersion?.projectId, "project-a");
  assert.equal(mapVersion?.repositoryId, "repository-a");
  assert.equal(mapVersion?.baseCommitSha, "commit-a");
  assert.equal(mapVersion?.status, "CURRENT");
  assert.equal(mapVersion?.createdByRunnerId, "runner-a");
  assert.equal(typeof mapVersion?.sourceDigest, "string");
  assert.match(String(mapVersion?.sourceDigest), /^sha256:[0-9a-f]{64}$/u);
  assert.equal(database.state.evidence.size, 1);
  const evidence = [...database.state.evidence.values()][0];
  assert.equal(evidence?.projectId, "project-a");
  assert.equal(evidence?.taskId, "task-a");
  assert.equal(evidence?.mapVersionId, mapVersion?.mapVersionId);
  assert.equal(evidence?.evidenceKind, "VALIDATION");
  assert.equal(evidence?.sourceKind, "RUNNER");
  assert.equal(evidence?.status, "CONFIRMED");
  assert.equal((evidence?.safeSummary as Row | undefined)?.runnerId, "runner-a");
  assert.equal(database.state.mapNodes.size, 3);
  assert.equal(database.state.mapVersionNodes.size, 3);
  assert.equal(database.state.mapEdges.size, 2);
  const projectedDirectory = [...database.state.mapNodes.values()].find(
    (row) => row.identityKey === "directory:src",
  );
  const projectedEntry = [...database.state.mapNodes.values()].find(
    (row) => row.identityKey === "file:src/index.ts",
  );
  assert.ok(projectedDirectory);
  assert.ok(projectedEntry);
  const directorySnapshot = [...database.state.mapVersionNodes.values()].find(
    (row) => row.mapVersionId === mapVersion?.mapVersionId && row.mapNodeId === projectedDirectory.mapNodeId,
  );
  const entrySnapshot = [...database.state.mapVersionNodes.values()].find(
    (row) => row.mapVersionId === mapVersion?.mapVersionId && row.mapNodeId === projectedEntry.mapNodeId,
  );
  assert.equal(directorySnapshot?.displayName, "src");
  assert.equal(directorySnapshot?.responsibility, "Source files");
  assert.equal(directorySnapshot?.parentNodeId, null);
  assert.equal(directorySnapshot?.status, "ACTIVE");
  assert.equal(entrySnapshot?.displayName, "Renamed");
  assert.equal(entrySnapshot?.responsibility, "Renamed entry");
  assert.equal(entrySnapshot?.parentNodeId, projectedDirectory.mapNodeId);
  assert.equal(entrySnapshot?.status, "ACTIVE");
  const projectedEdge = [...database.state.mapEdges.values()][0];
  assert.equal(projectedEdge?.sourceNodeId, projectedDirectory.mapNodeId);
  assert.equal(projectedEdge?.targetNodeId, projectedEntry.mapNodeId);
  assert.equal(projectedEdge?.relationKind, "CONTAINS");
  assert.equal(projectedEdge?.status, "PROPOSED");
  assertNodeStatuses(database.state.drafts.get(draftKey("project-a", "draft-a"))?.content, "PROPOSED");
  for (const history of database.state.histories.filter(
    (row) => row.projectId === "project-a" && row.baselineDraftId === "draft-a",
  )) {
    if (history.beforeContent !== undefined && history.beforeContent !== null) {
      assertNodeStatuses(history.beforeContent, "PROPOSED");
    }
    assertNodeStatuses(history.afterContent, "PROPOSED");
  }
  assert.equal(database.state.histories.length, 4);
  assert.equal(database.state.auditEvents.length, 5);
  assert.equal(database.state.auditEvents.at(-1)?.subjectKind, "MAP");
  assert.equal(
    (database.state.auditEvents.at(-1)?.safeMetadata as Record<string, unknown>)?.mapAction,
    "BASELINE_VERSION_UPDATE",
  );
});

test("confirm preserves an unreadable File Node, its Edge, and uncertainty provenance", async () => {
  const database = new TransactionalDraftDatabase();
  const audit = new RecordingAuditPort();
  const draftRepository = repository(database, audit);

  const created = await draftRepository.create(
    input({
      content: unreadableBaselineContent(),
      reason: "Analyzer result includes an unreadable file.",
    }),
  );
  await draftRepository.submit(
    input({
      expectedVersion: created.draft.version,
      auditEvent: auditEvent("audit-submit-unreadable", "analyst-a"),
    }),
  );
  const confirmed = await draftRepository.confirm(
    input({
      actorUserId: "admin-a",
      expectedVersion: 1,
      auditEvent: auditEvent("audit-confirm-unreadable", "admin-a"),
    }),
  );

  const confirmedContent = confirmed.draft.content as Record<string, unknown>;
  const confirmedNodes = confirmedContent.nodes as readonly Record<string, unknown>[];
  assert.ok(
    confirmedNodes.some(
      (node) =>
        node.path === "src/unreadable.ts" &&
        node.nodeKind === "FILE" &&
        node.mode === "100644" &&
        node.objectId === "unreadable-object",
    ),
  );
  assert.deepEqual(confirmedContent.unconfirmedItems, [
    { path: "src/unreadable.ts", reason: "UNREADABLE_FILE" },
  ]);

  const mapVersion = [...database.state.mapVersions.values()][0];
  assert.ok(mapVersion);
  assert.equal(database.state.mapNodes.size, 4);
  assert.equal(database.state.mapVersionNodes.size, 4);
  assert.equal(database.state.mapEdges.size, 3);
  const unreadableNode = [...database.state.mapNodes.values()].find(
    (row) => row.identityKey === "file:src/unreadable.ts",
  );
  const directoryNode = [...database.state.mapNodes.values()].find(
    (row) => row.identityKey === "directory:src",
  );
  assert.ok(unreadableNode);
  assert.ok(directoryNode);
  const unreadableSnapshot = [...database.state.mapVersionNodes.values()].find(
    (row) =>
      row.mapVersionId === mapVersion.mapVersionId &&
      row.mapNodeId === unreadableNode.mapNodeId,
  );
  assert.equal(unreadableSnapshot?.status, "ACTIVE");
  assert.equal(unreadableSnapshot?.parentNodeId, directoryNode.mapNodeId);
  assert.ok(
    [...database.state.mapEdges.values()].some(
      (row) =>
        row.mapVersionId === mapVersion.mapVersionId &&
        row.sourceNodeId === directoryNode.mapNodeId &&
        row.targetNodeId === unreadableNode.mapNodeId &&
        row.relationKind === "CONTAINS",
    ),
  );

  const evidence = [...database.state.evidence.values()][0];
  assert.equal(evidence?.mapVersionId, mapVersion.mapVersionId);
  assert.deepEqual(evidence?.safeSummary, {
    runnerId: "runner-a",
    analyzerId: "generic",
    analyzerInterfaceVersion: 1,
    analyzerVersion: "1.0.0",
    analysisMode: "INITIAL",
    baseCommitSha: "commit-a",
    targetCommitSha: "commit-a",
    gitTreeSha: "tree-a",
    analyzedPathCount: 4,
    changeCount: 4,
    unsupportedFormatCount: 0,
    unconfirmedItemCount: 1,
  });
  const histories = database.state.histories.filter(
    (row) => row.projectId === "project-a" && row.baselineDraftId === "draft-a",
  );
  assert.equal(histories.length, 3);
  assert.deepEqual(
    (histories.at(-1)?.afterContent as Record<string, unknown>).unconfirmedItems,
    [{ path: "src/unreadable.ts", reason: "UNREADABLE_FILE" }],
  );
});

test("unreadable File Node projection rolls back without losing the Draft uncertainty", async () => {
  const database = new TransactionalDraftDatabase();
  const audit = new RecordingAuditPort();
  const draftRepository = repository(database, audit);

  await draftRepository.create(input({ content: unreadableBaselineContent() }));
  await draftRepository.submit(
    input({
      expectedVersion: 0,
      auditEvent: auditEvent("audit-submit-unreadable-rollback", "analyst-a"),
    }),
  );
  database.state.failMapEdgeCreate = true;

  await assert.rejects(() =>
    draftRepository.confirm(
      input({
        actorUserId: "admin-a",
        expectedVersion: 1,
        auditEvent: auditEvent("audit-confirm-unreadable-rollback", "admin-a"),
      }),
    ),
  );

  const stored = database.state.drafts.get(draftKey("project-a", "draft-a"));
  assert.equal(stored?.status, "SUBMITTED");
  assert.equal(stored?.version, 1);
  const storedContent = stored?.content as Record<string, unknown>;
  assert.ok(
    (storedContent.nodes as readonly Record<string, unknown>[]).some(
      (node) => node.path === "src/unreadable.ts" && node.nodeKind === "FILE",
    ),
  );
  assert.deepEqual(storedContent.unconfirmedItems, [
    { path: "src/unreadable.ts", reason: "UNREADABLE_FILE" },
  ]);
  assert.equal(database.state.mapRoots.get("project-a")?.versionNumber, 0);
  assert.equal(database.state.mapVersions.size, 0);
  assert.equal(database.state.mapNodes.size, 0);
  assert.equal(database.state.mapVersionNodes.size, 0);
  assert.equal(database.state.mapEdges.size, 0);
  assert.equal(database.state.evidence.size, 0);
});

test("confirm reuses canonical MapNodes while appending a new version snapshot", async () => {
  const database = new TransactionalDraftDatabase();
  const audit = new RecordingAuditPort();
  const draftRepository = repository(database, audit);

  await draftRepository.create(input());
  await draftRepository.submit(
    input({
      expectedVersion: 0,
      auditEvent: auditEvent("audit-submit-reuse-a", "analyst-a"),
    }),
  );
  await draftRepository.confirm(
    input({
      actorUserId: "admin-a",
      expectedVersion: 1,
      auditEvent: auditEvent("audit-confirm-reuse-a", "admin-a"),
    }),
  );
  const firstVersion = [...database.state.mapVersions.values()].find(
    (row) => row.status === "CURRENT",
  );
  assert.ok(firstVersion);
  const firstMapVersionId = String(firstVersion.mapVersionId);

  database.state.analysisBindings.set(draftKey("project-a", "binding-b"), {
    analysisBindingId: "binding-b",
    projectId: "project-a",
    taskId: "task-a",
    repositoryId: "repository-a",
    runnerId: "runner-a",
    analystUserId: "analyst-a",
    analysisMode: "INITIAL",
    capabilities: ["REPOSITORY_READ", "MAP_DRAFT_SUBMIT"],
    baseCommitSha: "commit-a",
    baseMapVersionId: firstMapVersionId,
    baseMapRootVersion: 1,
    baseSourceDigest: firstVersion.sourceDigest,
    status: "ACTIVE",
    issuedAt: CREATED_AT,
    expiresAt: new Date(CREATED_AT.getTime() + 30 * 60 * 1000),
    claimedAt: null,
    version: 0,
    createdAt: CREATED_AT,
    updatedAt: CREATED_AT,
  });

  await draftRepository.create(
    input({
      baselineDraftId: "draft-b",
      analysisBindingId: "binding-b",
      content: baselineContent({ baseMapVersionId: firstMapVersionId }),
      auditEvent: auditEvent("audit-create-reuse-b", "analyst-a", "draft-b"),
    }),
  );
  await draftRepository.submit(
    input({
      baselineDraftId: "draft-b",
      analysisBindingId: "binding-b",
      expectedVersion: 0,
      auditEvent: auditEvent("audit-submit-reuse-b", "analyst-a", "draft-b"),
    }),
  );
  await draftRepository.confirm(
    input({
      baselineDraftId: "draft-b",
      analysisBindingId: "binding-b",
      actorUserId: "admin-a",
      expectedVersion: 1,
      auditEvent: auditEvent("audit-confirm-reuse-b", "admin-a", "draft-b"),
    }),
  );

  const versions = [...database.state.mapVersions.values()];
  const secondVersion = versions.find((row) => row.status === "CURRENT");
  assert.ok(secondVersion);
  assert.notEqual(secondVersion.mapVersionId, firstVersion.mapVersionId);
  assert.equal(
    database.state.mapVersions.get(mapVersionKey("project-a", firstMapVersionId))?.status,
    "SUPERSEDED",
  );
  assert.equal(database.state.mapRoots.get("project-a")?.versionNumber, 2);
  assert.equal(database.state.mapNodes.size, 3);
  assert.equal(database.state.mapVersionNodes.size, 6);
  assert.equal(database.state.mapEdges.size, 4);

  for (const mapVersionId of [String(firstVersion.mapVersionId), String(secondVersion.mapVersionId)]) {
    const snapshots = [...database.state.mapVersionNodes.values()].filter(
      (row) => row.mapVersionId === mapVersionId,
    );
    assert.equal(snapshots.length, 3);
    assert.ok(snapshots.every((snapshot) => snapshot.status === "ACTIVE"));
  }

  const firstNodeIds = new Map(
    [...database.state.mapNodes.values()].map((row) => [row.identityKey, row.mapNodeId]),
  );
  for (const snapshot of database.state.mapVersionNodes.values()) {
    const identity = [...firstNodeIds.entries()].find(([, mapNodeId]) => mapNodeId === snapshot.mapNodeId)?.[0];
    assert.ok(identity);
    assert.equal(snapshot.mapNodeId, firstNodeIds.get(identity));
  }
});

test("confirm advances one Project-global version and carries forward other Repository snapshots", async () => {
  const database = new TransactionalDraftDatabase();
  const audit = new RecordingAuditPort();
  const draftRepository = repository(database, audit);

  database.state.repositories.set("repository-b", {
    projectId: "project-a",
    repositoryId: "repository-b",
    currentCommitSha: "commit-b",
    status: "ACTIVE",
    updatedAt: new Date(CREATED_AT.getTime() + 1_000),
  });
  database.state.taskRepositories.set(
    taskRepositoryKey("project-a", "task-a", "repository-b"),
    {
      projectId: "project-a",
      taskId: "task-a",
      repositoryId: "repository-b",
    },
  );
  database.state.repositoryRunnerBindings.set(
    projectRepositoryRunnerKey("project-a", "repository-b", "runner-a"),
    {
      projectId: "project-a",
      repositoryId: "repository-b",
      runnerId: "runner-a",
      status: "ALLOWED",
    },
  );

  const snapshotNodes = (mapVersionId: string) =>
    [...database.state.mapVersionNodes.values()]
      .filter((row) => row.mapVersionId === mapVersionId)
      .map((row) => ({
        mapNodeId: row.mapNodeId,
        displayName: row.displayName,
        responsibility: row.responsibility,
        parentNodeId: row.parentNodeId,
        status: row.status,
        mergeTargetNodeId: row.mergeTargetNodeId,
      }))
      .sort((left, right) => String(left.mapNodeId).localeCompare(String(right.mapNodeId)));
  const snapshotEdges = (mapVersionId: string) =>
    [...database.state.mapEdges.values()]
      .filter((row) => row.mapVersionId === mapVersionId)
      .map((row) => ({
        sourceNodeId: row.sourceNodeId,
        targetNodeId: row.targetNodeId,
        relationKind: row.relationKind,
        status: row.status,
        evidenceId: row.evidenceId,
      }))
      .sort((left, right) =>
        `${left.sourceNodeId}\u0000${left.targetNodeId}`.localeCompare(
          `${right.sourceNodeId}\u0000${right.targetNodeId}`,
        ),
      );
  const canonicalNodeIds = (repositoryId: string) =>
    new Map(
      [...database.state.mapNodes.values()]
        .filter((row) => row.repositoryId === repositoryId)
        .map((row) => [String(row.identityKey), String(row.mapNodeId)]),
    );

  await draftRepository.create(input({
    content: baselineContent({ displayName: "A initial" }),
  }));
  await draftRepository.submit(input({
    expectedVersion: 0,
    auditEvent: auditEvent("audit-submit-global-a", "analyst-a"),
  }));
  await draftRepository.confirm(input({
    actorUserId: "admin-a",
    expectedVersion: 1,
    auditEvent: auditEvent("audit-confirm-global-a", "admin-a"),
  }));

  const firstA = [...database.state.mapVersions.values()].find(
    (row) => row.repositoryId === "repository-a" && row.status === "CURRENT",
  );
  assert.ok(firstA);
  const firstANodes = snapshotNodes(String(firstA.mapVersionId));
  const firstAEdges = snapshotEdges(String(firstA.mapVersionId));
  const firstACanonicalNodeIds = canonicalNodeIds("repository-a");
  assert.ok(firstANodes.length > 0);
  assert.ok(firstANodes.every((node) => node.status === "ACTIVE"));
  assert.equal(firstACanonicalNodeIds.size, 3);
  assert.equal(database.state.mapRoots.get("project-a")?.versionNumber, 1);
  assert.equal(database.state.mapVersions.size, 1);

  database.state.analysisBindings.set(
    draftKey("project-a", "binding-b"),
    activeAnalysisBinding({
      analysisBindingId: "binding-b",
      repositoryId: "repository-b",
      baseCommitSha: "commit-b",
      baseMapRootVersion: 1,
    }),
  );
  await draftRepository.create(input({
    baselineDraftId: "draft-b",
    analysisBindingId: "binding-b",
    content: baselineContent({
      repositoryId: "repository-b",
      baseCommitSha: "commit-b",
      displayName: "B baseline",
    }),
    auditEvent: auditEvent("audit-create-global-b", "analyst-a", "draft-b"),
  }));
  await draftRepository.submit(input({
    baselineDraftId: "draft-b",
    analysisBindingId: "binding-b",
    expectedVersion: 0,
    auditEvent: auditEvent("audit-submit-global-b", "analyst-a", "draft-b"),
  }));
  await draftRepository.confirm(input({
    baselineDraftId: "draft-b",
    analysisBindingId: "binding-b",
    actorUserId: "admin-a",
    expectedVersion: 1,
    auditEvent: auditEvent("audit-confirm-global-b", "admin-a", "draft-b"),
  }));

  const versionsAfterB = [...database.state.mapVersions.values()];
  const currentAfterB = versionsAfterB.filter((row) => row.status === "CURRENT");
  const carriedA = currentAfterB.find((row) => row.repositoryId === "repository-a");
  const secondB = currentAfterB.find((row) => row.repositoryId === "repository-b");
  const secondBCanonicalNodeIds = canonicalNodeIds("repository-b");
  assert.ok(carriedA);
  assert.ok(secondB);
  assert.equal(database.state.mapNodes.size, 6);
  assert.equal(secondBCanonicalNodeIds.size, firstACanonicalNodeIds.size);
  for (const [identityKey, mapNodeId] of firstACanonicalNodeIds) {
    assert.notEqual(secondBCanonicalNodeIds.get(identityKey), mapNodeId);
  }
  assert.equal(database.state.mapRoots.get("project-a")?.versionNumber, 2);
  assert.equal(currentAfterB.length, 2);
  assert.equal(versionsAfterB.length, 3);
  assert.equal(carriedA.versionNumber, 2);
  assert.equal(secondB.versionNumber, 2);
  assert.equal(carriedA.baseCommitSha, firstA.baseCommitSha);
  assert.equal(carriedA.sourceDigest, firstA.sourceDigest);
  assert.deepEqual(snapshotNodes(String(carriedA.mapVersionId)), firstANodes);
  assert.deepEqual(snapshotEdges(String(carriedA.mapVersionId)), firstAEdges);
  assert.deepEqual(
    new Set(snapshotNodes(String(secondB.mapVersionId)).map((node) => node.mapNodeId)),
    new Set(secondBCanonicalNodeIds.values()),
  );

  database.state.analysisBindings.set(
    draftKey("project-a", "binding-a-after-b"),
    activeAnalysisBinding({
      analysisBindingId: "binding-a-after-b",
      repositoryId: "repository-a",
      baseCommitSha: "commit-a",
      baseMapVersionId: String(carriedA.mapVersionId),
      baseMapRootVersion: 2,
      baseSourceDigest: String(carriedA.sourceDigest),
    }),
  );
  await draftRepository.create(input({
    baselineDraftId: "draft-a-after-b",
    analysisBindingId: "binding-a-after-b",
    content: baselineContent({
      displayName: "A after B",
      baseMapVersionId: String(carriedA.mapVersionId),
    }),
    auditEvent: auditEvent(
      "audit-create-global-a-after-b",
      "analyst-a",
      "draft-a-after-b",
    ),
  }));
  await draftRepository.submit(input({
    baselineDraftId: "draft-a-after-b",
    analysisBindingId: "binding-a-after-b",
    expectedVersion: 0,
    auditEvent: auditEvent(
      "audit-submit-global-a-after-b",
      "analyst-a",
      "draft-a-after-b",
    ),
  }));
  await draftRepository.confirm(input({
    baselineDraftId: "draft-a-after-b",
    analysisBindingId: "binding-a-after-b",
    actorUserId: "admin-a",
    expectedVersion: 1,
    auditEvent: auditEvent(
      "audit-confirm-global-a-after-b",
      "admin-a",
      "draft-a-after-b",
    ),
  }));

  const versionsAfterA = [...database.state.mapVersions.values()];
  const currentAfterA = versionsAfterA.filter((row) => row.status === "CURRENT");
  const thirdA = currentAfterA.find((row) => row.repositoryId === "repository-a");
  const carriedB = currentAfterA.find((row) => row.repositoryId === "repository-b");
  assert.ok(thirdA);
  assert.ok(carriedB);
  assert.equal(database.state.mapRoots.get("project-a")?.versionNumber, 3);
  assert.equal(currentAfterA.length, 2);
  assert.equal(versionsAfterA.length, 5);
  assert.equal(thirdA.versionNumber, 3);
  assert.equal(carriedB.versionNumber, 3);
  assert.notEqual(thirdA.mapVersionId, carriedA.mapVersionId);
  assert.deepEqual(
    new Set(snapshotNodes(String(thirdA.mapVersionId)).map((node) => node.mapNodeId)),
    new Set(firstANodes.map((node) => node.mapNodeId)),
  );
  assert.equal(carriedB.baseCommitSha, secondB.baseCommitSha);
  assert.equal(carriedB.sourceDigest, secondB.sourceDigest);
  assert.deepEqual(
    snapshotNodes(String(carriedB.mapVersionId)),
    snapshotNodes(String(secondB.mapVersionId)),
  );
  assert.deepEqual(
    snapshotEdges(String(carriedB.mapVersionId)),
    snapshotEdges(String(secondB.mapVersionId)),
  );
  assert.equal(
    database.state.mapVersions.get(
      mapVersionKey("project-a", String(firstA.mapVersionId)),
    )?.status,
    "SUPERSEDED",
  );
  assert.equal(
    database.state.mapVersions.get(
      mapVersionKey("project-a", String(carriedA.mapVersionId)),
    )?.status,
    "SUPERSEDED",
  );

  database.state.analysisBindings.set(
    draftKey("project-a", "binding-b-after-a"),
    activeAnalysisBinding({
      analysisBindingId: "binding-b-after-a",
      repositoryId: "repository-b",
      baseCommitSha: "commit-b",
      baseMapVersionId: String(carriedB.mapVersionId),
      baseMapRootVersion: 3,
      baseSourceDigest: String(carriedB.sourceDigest),
    }),
  );
  await draftRepository.create(input({
    baselineDraftId: "draft-b-after-a",
    analysisBindingId: "binding-b-after-a",
    content: baselineContent({
      repositoryId: "repository-b",
      baseCommitSha: "commit-b",
      displayName: "B after A",
      baseMapVersionId: String(carriedB.mapVersionId),
    }),
    auditEvent: auditEvent(
      "audit-create-global-b-after-a",
      "analyst-a",
      "draft-b-after-a",
    ),
  }));
  await draftRepository.submit(input({
    baselineDraftId: "draft-b-after-a",
    analysisBindingId: "binding-b-after-a",
    expectedVersion: 0,
    auditEvent: auditEvent(
      "audit-submit-global-b-after-a",
      "analyst-a",
      "draft-b-after-a",
    ),
  }));
  await draftRepository.confirm(input({
    baselineDraftId: "draft-b-after-a",
    analysisBindingId: "binding-b-after-a",
    actorUserId: "admin-a",
    expectedVersion: 1,
    auditEvent: auditEvent(
      "audit-confirm-global-b-after-a",
      "admin-a",
      "draft-b-after-a",
    ),
  }));

  const currentAfterBAgain = [...database.state.mapVersions.values()].filter(
    (row) => row.status === "CURRENT",
  );
  const fourthB = currentAfterBAgain.find((row) => row.repositoryId === "repository-b");
  assert.ok(fourthB);
  assert.equal(database.state.mapRoots.get("project-a")?.versionNumber, 4);
  assert.equal(currentAfterBAgain.length, 2);
  assert.equal(database.state.mapNodes.size, 6);
  assert.deepEqual(
    new Set(snapshotNodes(String(fourthB.mapVersionId)).map((node) => node.mapNodeId)),
    new Set(snapshotNodes(String(secondB.mapVersionId)).map((node) => node.mapNodeId)),
  );
  assert.equal(
    database.state.mapVersions.get(
      mapVersionKey("project-a", String(secondB.mapVersionId)),
    )?.status,
    "SUPERSEDED",
  );
});

test("malformed, cross-Project, cross-Version, and legacy content has no Draft side effects", async () => {
  const database = new TransactionalDraftDatabase();
  const audit = new RecordingAuditPort();
  const draftRepository = repository(database, audit);

  await assert.rejects(
    () => draftRepository.create(input({ content: { displayName: "legacy" } })),
    (error: unknown) =>
      error instanceof BaselineDraftRepositoryError &&
      error.code === BASELINE_DRAFT_REPOSITORY_INPUT_INVALID_CODE,
  );
  const unknownField = { ...baselineContent(), unknownField: true };
  await assert.rejects(
    () => draftRepository.create(input({ content: unknownField })),
    (error: unknown) =>
      error instanceof BaselineDraftRepositoryError &&
      error.code === BASELINE_DRAFT_REPOSITORY_INPUT_INVALID_CODE,
  );
  const missingReference = baselineContent();
  missingReference.edges = [
    ...(missingReference.edges as unknown[]),
    {
      sourceIdentityKey: "directory:src",
      targetIdentityKey: "file:src/missing.ts",
      relationKind: "CONTAINS",
      operation: "ADD",
      status: "PROPOSED",
    },
  ];
  await assert.rejects(
    () => draftRepository.create(input({ content: missingReference })),
    (error: unknown) =>
      error instanceof BaselineDraftRepositoryError &&
      error.code === BASELINE_DRAFT_REPOSITORY_INPUT_INVALID_CODE,
  );
  await assert.rejects(
    () => draftRepository.create(input({ content: baselineContent({ projectId: "project-b" }) })),
    (error: unknown) =>
      error instanceof BaselineDraftRepositoryError &&
      error.code === "BASELINE_DRAFT_REPOSITORY_PROJECT_SCOPE_DENIED",
  );
  await assert.rejects(
    () => draftRepository.create(input({ content: baselineContent({ baseMapVersionId: "old-map-version" }) })),
    (error: unknown) =>
      error instanceof BaselineDraftRepositoryError &&
      error.code === BASELINE_DRAFT_REPOSITORY_VERSION_CONFLICT_CODE,
  );
  assert.equal(database.state.drafts.size, 0);
  assert.equal(database.state.histories.length, 0);
  assert.equal(database.state.mapVersions.size, 0);
  assert.equal(database.state.mapNodes.size, 0);
  assert.equal(database.state.mapVersionNodes.size, 0);
  assert.equal(database.state.mapEdges.size, 0);
  assert.equal(database.state.evidence.size, 0);
  assert.equal(database.state.auditEvents.length, 0);
});

function withEvidenceSummaryPatch(
  patch: Record<string, unknown>,
): Record<string, unknown> {
  const content = baselineContent();
  const evidence = content.evidence as Array<Record<string, unknown>>;
  const firstEvidence = evidence[0];
  if (firstEvidence === undefined) throw new Error("test fixture is missing evidence");
  content.evidence = evidence.map((item) => ({
    ...item,
    summary: {
      ...(firstEvidence.summary as Record<string, unknown>),
      ...patch,
    },
  }));
  return content;
}

function withAnalyzerIdChange(): Record<string, unknown> {
  const content = baselineContent();
  content.analyzerId = "alternate";
  const evidence = content.evidence as Array<Record<string, unknown>>;
  content.evidence = evidence.map((item) => ({
    ...item,
    summary: {
      ...(item.summary as Record<string, unknown>),
      analyzerId: "alternate",
    },
  }));
  return content;
}

function withPartialNodes(): Record<string, unknown> {
  const content = baselineContent();
  content.nodes = (content.nodes as readonly unknown[]).slice(0, 2);
  content.edges = (content.edges as readonly unknown[]).slice(0, 1);
  return content;
}

function withPartialEdges(): Record<string, unknown> {
  const content = baselineContent();
  content.edges = [];
  return content;
}

function withPartialScope(): Record<string, unknown> {
  const content = baselineContent();
  content.analysisScope = {
    mode: "INITIAL",
    kind: "REPOSITORY",
    paths: ["src", "src/helper.ts"],
  };
  return content;
}

function assertDraftMutationRejected(error: unknown): boolean {
  return (
    error instanceof BaselineDraftRepositoryError &&
    (error.code === BASELINE_DRAFT_REPOSITORY_INPUT_INVALID_CODE ||
      error.code === BASELINE_DRAFT_REPOSITORY_STATE_CONFLICT_CODE ||
      error.code === BASELINE_DRAFT_REPOSITORY_VERSION_CONFLICT_CODE)
  );
}

test("INITIAL Draft metadata and structure remain immutable across lifecycle inputs", async () => {
  const database = new TransactionalDraftDatabase();
  const audit = new RecordingAuditPort();
  const draftRepository = repository(database, audit);

  await assert.rejects(
    () =>
      draftRepository.create(
        input({
          content: withEvidenceSummaryPatch({ baseCommitSha: "commit-z" }),
        }),
      ),
    assertDraftMutationRejected,
  );
  assert.equal(database.state.drafts.size, 0);
  assert.equal(database.state.histories.length, 0);
  assert.equal(database.state.auditEvents.length, 0);

  await draftRepository.create(input());
  const rejectedContents = [
    withEvidenceSummaryPatch({ changeCount: 99 }),
    withAnalyzerIdChange(),
    withPartialNodes(),
    withPartialEdges(),
    withPartialScope(),
  ];
  for (const [index, content] of rejectedContents.entries()) {
    await assert.rejects(
      () =>
        draftRepository.edit(
          input({
            expectedVersion: 0,
            content,
            auditEvent: auditEvent(`audit-rejected-edit-${index}`, "analyst-a"),
          }),
        ),
      assertDraftMutationRejected,
    );
  }
  assert.equal(database.state.drafts.get(draftKey("project-a", "draft-a"))?.status, "DRAFT");
  assert.equal(database.state.drafts.get(draftKey("project-a", "draft-a"))?.version, 0);
  assert.equal(database.state.histories.length, 1);
  assert.equal(database.state.mapVersions.size, 0);
  assert.equal(database.state.evidence.size, 0);
  assert.equal(database.state.auditEvents.length, 1);

  await assert.rejects(
    () =>
      draftRepository.submit(
        input({
          expectedVersion: 0,
          content: withAnalyzerIdChange(),
          auditEvent: auditEvent("audit-rejected-submit", "analyst-a"),
        }),
      ),
    assertDraftMutationRejected,
  );
  assert.equal(database.state.drafts.get(draftKey("project-a", "draft-a"))?.status, "DRAFT");
  assert.equal(database.state.drafts.get(draftKey("project-a", "draft-a"))?.version, 0);
  assert.equal(database.state.histories.length, 1);
  assert.equal(database.state.auditEvents.length, 1);

  await draftRepository.submit(
    input({
      expectedVersion: 0,
      auditEvent: auditEvent("audit-submit-immutable", "analyst-a"),
    }),
  );
  await assert.rejects(
    () =>
      draftRepository.confirm(
        input({
          actorUserId: "admin-a",
          expectedVersion: 1,
          content: withPartialScope(),
          auditEvent: auditEvent("audit-rejected-confirm", "admin-a"),
        }),
      ),
    assertDraftMutationRejected,
  );
  assert.equal(database.state.drafts.get(draftKey("project-a", "draft-a"))?.status, "SUBMITTED");
  assert.equal(database.state.drafts.get(draftKey("project-a", "draft-a"))?.version, 1);
  assert.equal(database.state.histories.length, 2);
  assert.equal(database.state.mapVersions.size, 0);
  assert.equal(database.state.evidence.size, 0);
  assert.equal(database.state.auditEvents.length, 2);
});

test("Map projection failure rolls back Draft, history, MapVersion, nodes, and edges", async () => {
  const database = new TransactionalDraftDatabase();
  const audit = new RecordingAuditPort();
  const draftRepository = repository(database, audit);

  await draftRepository.create(input());
  await draftRepository.submit(
    input({
      expectedVersion: 0,
      auditEvent: auditEvent("audit-submit-map-rollback", "analyst-a"),
    }),
  );
  database.state.failMapEdgeCreate = true;

  await assert.rejects(() =>
    draftRepository.confirm(
      input({
        actorUserId: "admin-a",
        expectedVersion: 1,
        auditEvent: auditEvent("audit-confirm-map-rollback", "admin-a"),
      }),
    ),
  );
  assert.equal(database.state.drafts.get(draftKey("project-a", "draft-a"))?.status, "SUBMITTED");
  assert.equal(database.state.drafts.get(draftKey("project-a", "draft-a"))?.version, 1);
  assert.equal(database.state.histories.length, 2);
  assert.equal(database.state.mapRoots.get("project-a")?.versionNumber, 0);
  assert.equal(database.state.mapVersions.size, 0);
  assert.equal(database.state.mapNodes.size, 0);
  assert.equal(database.state.mapVersionNodes.size, 0);
  assert.equal(database.state.mapEdges.size, 0);
  assert.equal(database.state.evidence.size, 0);
  assert.equal(database.state.auditEvents.length, 2);
});

test("Evidence insert failure rolls back the confirmed Draft and Map transaction", async () => {
  const database = new TransactionalDraftDatabase();
  const audit = new RecordingAuditPort();
  const draftRepository = repository(database, audit);

  await draftRepository.create(input());
  await draftRepository.submit(
    input({
      expectedVersion: 0,
      auditEvent: auditEvent("audit-submit-evidence-rollback", "analyst-a"),
    }),
  );
  database.state.failEvidenceCreate = true;

  await assert.rejects(() =>
    draftRepository.confirm(
      input({
        actorUserId: "admin-a",
        expectedVersion: 1,
        auditEvent: auditEvent("audit-confirm-evidence-rollback", "admin-a"),
      }),
    ),
  );

  assert.equal(database.state.drafts.get(draftKey("project-a", "draft-a"))?.status, "SUBMITTED");
  assert.equal(database.state.drafts.get(draftKey("project-a", "draft-a"))?.version, 1);
  assert.equal(database.state.histories.length, 2);
  assert.equal(database.state.mapRoots.get("project-a")?.versionNumber, 0);
  assert.equal(database.state.mapVersions.size, 0);
  assert.equal(database.state.mapNodes.size, 0);
  assert.equal(database.state.mapVersionNodes.size, 0);
  assert.equal(database.state.mapEdges.size, 0);
  assert.equal(database.state.evidence.size, 0);
  assert.equal(database.state.auditEvents.length, 2);
});

test("confirm rejects a Draft whose Repository commit advanced after submit", async () => {
  const database = new TransactionalDraftDatabase();
  const audit = new RecordingAuditPort();
  const draftRepository = repository(database, audit);

  await draftRepository.create(input({ content: baselineContent() }));
  await draftRepository.submit(
    input({
      expectedVersion: 0,
      auditEvent: auditEvent("audit-submit-stale", "analyst-a"),
    }),
  );
  database.state.repositories.get("repository-a")!.currentCommitSha = "commit-b";

  await assert.rejects(
    () =>
      draftRepository.confirm(
        input({
          actorUserId: "admin-a",
          expectedVersion: 1,
          auditEvent: auditEvent("audit-confirm-stale", "admin-a"),
        }),
      ),
    (error: unknown) =>
      error instanceof BaselineDraftRepositoryError &&
      error.code === BASELINE_DRAFT_REPOSITORY_VERSION_CONFLICT_CODE,
  );
  assert.equal(database.state.drafts.get(draftKey("project-a", "draft-a"))?.status, "SUBMITTED");
  assert.equal(database.state.drafts.get(draftKey("project-a", "draft-a"))?.version, 1);
  assert.equal(database.state.mapRoots.get("project-a")?.versionNumber, 0);
  assert.equal(database.state.mapVersions.size, 0);
  assert.equal(database.state.histories.length, 2);
  assert.equal(database.state.auditEvents.length, 2);
});

test("confirm rejects a Draft whose current Map Version advanced after submit", async () => {
  const database = new TransactionalDraftDatabase();
  const audit = new RecordingAuditPort();
  const draftRepository = repository(database, audit);

  await draftRepository.create(input({ content: baselineContent() }));
  await draftRepository.submit(
    input({
      expectedVersion: 0,
      auditEvent: auditEvent("audit-submit-map-stale", "analyst-a"),
      }),
  );
  database.state.mapRoots.set("project-a", {
    projectId: "project-a",
    versionNumber: 1,
    status: "CURRENT",
  });
  database.state.mapVersions.set(mapVersionKey("project-a", "map-a"), {
    projectId: "project-a",
    mapVersionId: "map-a",
    repositoryId: "repository-a",
    versionNumber: 1,
    mapKind: "REPOSITORY_CODE_GRAPH",
    baseCommitSha: "commit-a",
    sourceDigest: `sha256:${"d".repeat(64)}`,
    status: "CURRENT",
  });
  database.state.mapVersions.get(mapVersionKey("project-a", "map-a"))!.status = "SUPERSEDED";
  database.state.mapVersions.set(mapVersionKey("project-a", "map-b"), {
    projectId: "project-a",
    mapVersionId: "map-b",
    repositoryId: "repository-a",
    versionNumber: 2,
    mapKind: "REPOSITORY_CODE_GRAPH",
    baseCommitSha: "commit-a",
    sourceDigest: `sha256:${"e".repeat(64)}`,
    status: "CURRENT",
  });
  database.state.mapRoots.get("project-a")!.versionNumber = 2;

  await assert.rejects(
    () =>
      draftRepository.confirm(
        input({
          actorUserId: "admin-a",
          expectedVersion: 1,
          auditEvent: auditEvent("audit-confirm-map-stale", "admin-a"),
        }),
      ),
    (error: unknown) =>
      error instanceof BaselineDraftRepositoryError &&
      error.code === BASELINE_DRAFT_REPOSITORY_VERSION_CONFLICT_CODE,
  );
  assert.equal(database.state.drafts.get(draftKey("project-a", "draft-a"))?.status, "SUBMITTED");
  assert.equal(database.state.drafts.get(draftKey("project-a", "draft-a"))?.version, 1);
  assert.equal(database.state.mapVersions.get(mapVersionKey("project-a", "map-b"))?.status, "CURRENT");
  assert.equal(database.state.histories.length, 2);
  assert.equal(database.state.auditEvents.length, 2);
});

test("only the saved analyst can edit or submit a Draft", async () => {
  const database = new TransactionalDraftDatabase();
  const audit = new RecordingAuditPort();
  const draftRepository = repository(database, audit);

  await draftRepository.create(input({ content: baselineContent() }));
  await assert.rejects(
    () =>
      draftRepository.edit(
        input({
          actorUserId: "analyst-b",
          content: baselineContent({ displayName: "Unauthorized" }),
          auditEvent: auditEvent("audit-other-member", "analyst-b"),
          expectedVersion: 0,
        }),
      ),
    (error: unknown) =>
      error instanceof BaselineDraftRepositoryError &&
      error.code === BASELINE_DRAFT_REPOSITORY_ANALYST_CONFLICT_CODE,
  );
  assert.equal(database.state.drafts.get(draftKey("project-a", "draft-a"))?.version, 0);
  assert.equal(database.state.histories.length, 1);
  assert.equal(database.state.auditEvents.length, 1);
});

test("Audit append failure rolls back Draft, history, and Baseline Map changes", async () => {
  const database = new TransactionalDraftDatabase();
  const audit = new RecordingAuditPort();
  const draftRepository = repository(database, audit);

  await draftRepository.create(input({ content: baselineContent() }));
  await draftRepository.submit(
    input({
      expectedVersion: 0,
      auditEvent: auditEvent("audit-submit-rollback", "analyst-a"),
    }),
  );
  audit.fail = true;

  await assert.rejects(
    () =>
      draftRepository.confirm(
        input({
          actorUserId: "admin-a",
          expectedVersion: 1,
          auditEvent: auditEvent("audit-confirm-rollback", "admin-a"),
        }),
      ),
  );
  assert.equal(database.state.drafts.get(draftKey("project-a", "draft-a"))?.status, "SUBMITTED");
  assert.equal(database.state.drafts.get(draftKey("project-a", "draft-a"))?.version, 1);
  assert.equal(database.state.histories.length, 2);
  assert.equal(database.state.mapRoots.get("project-a")?.versionNumber, 0);
  assert.equal(database.state.mapVersions.size, 0);
  assert.equal(database.state.mapNodes.size, 0);
  assert.equal(database.state.mapVersionNodes.size, 0);
  assert.equal(database.state.mapEdges.size, 0);
  assert.equal(database.state.evidence.size, 0);
  assert.equal(database.state.auditEvents.length, 2);
});

test("missing Audit port fails closed before a Draft can commit", async () => {
  const database = new TransactionalDraftDatabase();
  const draftRepository = repository(database);

  await assert.rejects(
    () => draftRepository.create(input({ content: baselineContent() })),
    (error: unknown) =>
      error instanceof BaselineDraftRepositoryError &&
      error.code === BASELINE_DRAFT_REPOSITORY_UNAVAILABLE_CODE,
  );
  assert.equal(database.state.drafts.size, 0);
  assert.equal(database.state.histories.length, 0);
});

test("a Draft keeps the Repository A snapshot after a newer active Repository B appears", async () => {
  const database = new TransactionalDraftDatabase();
  const audit = new RecordingAuditPort();
  database.state.repositories.set("repository-b", {
    projectId: "project-a",
    repositoryId: "repository-b",
    currentCommitSha: "commit-b",
    status: "ACTIVE",
    updatedAt: new Date(CREATED_AT.getTime() + 1_000),
  });
  const created = await repository(database, audit).create(
    input({ content: baselineContent({ displayName: "Repository A baseline" }) }),
  );

  assert.equal(created.draft.analysisBindingId, "binding-a");
  assert.equal(created.draft.repositoryId, "repository-a");
  assert.equal(created.draft.baseCommitSha, "commit-a");
  assert.equal(database.state.drafts.get(draftKey("project-a", "draft-a"))?.repositoryId, "repository-a");
  assert.equal(database.state.drafts.get(draftKey("project-a", "draft-a"))?.baseCommitSha, "commit-a");
});

test("a missing or analyst-mismatched binding fails before Draft side effects", async () => {
  const database = new TransactionalDraftDatabase();
  const audit = new RecordingAuditPort();
  const draftRepository = repository(database, audit);

  await assert.rejects(
    () => draftRepository.create(input({ analysisBindingId: "missing-binding" })),
    (error: unknown) => error instanceof BaselineDraftRepositoryError,
  );
  await assert.rejects(
    () => draftRepository.create({
      ...input({
        actorUserId: "analyst-b",
        content: baselineContent({ displayName: "Rejected" }),
        auditEvent: auditEvent("audit-analyst-b", "analyst-b"),
      }),
    }),
    (error: unknown) =>
      error instanceof BaselineDraftRepositoryError &&
      error.code === BASELINE_DRAFT_REPOSITORY_ANALYST_CONFLICT_CODE,
  );
  assert.equal(database.state.drafts.size, 0);
  assert.equal(database.state.histories.length, 0);
  assert.equal(database.state.auditEvents.length, 0);
});

test(
  "real PostgreSQL Draft binding remains on Repository A after newer Repository B registration",
  { skip: !databaseIntegrationAvailable },
  async () => {
    const projectId = nextId("a-b-project");
    const repositoryId = nextId("repository-a");
    const repositoryBId = nextId("repository-b");
    const analystId = nextId("analyst");
    const adminId = nextId("admin");
    const { context, analysisBindingId, taskId } = await insertRealDraftFixture(
      projectId,
      repositoryId,
      analystId,
      adminId,
    );
    await database().repository.create({
      data: {
        repositoryId: repositoryBId,
        projectId,
        normalizedIdentifier: `owner/${projectId}/b`,
        baseBranch: "main",
        currentCommitSha: "commit-b",
        status: "ACTIVE",
        createdByUserId: adminId,
        version: 0,
        createdAt: new Date(CREATED_AT.getTime() + 1_000),
        updatedAt: new Date(CREATED_AT.getTime() + 1_000),
        disabledAt: null,
      },
    });

    const draftId = nextId("draft-a-binding");
    const draftRepository = createBaselineDraftRepository(database(), {
      auditEventAppendPort: createAuditEventStore(),
      now: () => CREATED_AT,
    });
    const created = await draftRepository.create({
      projectContext: context,
      baselineDraftId: draftId,
      analysisBindingId,
      actorUserId: analystId,
      content: baselineContent({
        projectId,
        repositoryId,
        taskId,
        displayName: "Repository A baseline",
      }),
      auditEvent: realAuditEvent(context, draftId, nextId("audit-a-binding"), analystId),
    });
    const stored = await database().baselineDraft.findUnique({
      where: { baselineDraftId: draftId },
    });
    assert.equal(created.draft.analysisBindingId, analysisBindingId);
    assert.equal(created.draft.repositoryId, repositoryId);
    assert.equal(created.draft.baseCommitSha, "commit-a");
    assert.equal(stored?.analysisBindingId, analysisBindingId);
    assert.equal(stored?.repositoryId, repositoryId);
    assert.equal(stored?.baseCommitSha, "commit-a");
  },
);

test(
  "real PostgreSQL rejects stale binding and atomically confirms the Baseline Map",
  { skip: !databaseIntegrationAvailable },
  async () => {
    const projectId = nextId("draft-project");
    const repositoryId = nextId("repository");
    const analystId = nextId("analyst");
    const adminId = nextId("admin");
    const fixture = await insertRealDraftFixture(
      projectId,
      repositoryId,
      analystId,
      adminId,
    );
    const { context, analysisBindingId, taskId } = fixture;
    const draftId = nextId("draft");
    const store = createAuditEventStore();
    const draftRepository = createBaselineDraftRepository(database(), {
      auditEventAppendPort: store,
      idFactory: () => nextId("history"),
      now: () => CREATED_AT,
    });

    await draftRepository.create({
      projectContext: context,
      baselineDraftId: draftId,
      analysisBindingId,
      actorUserId: analystId,
      content: baselineContent({ projectId, repositoryId, taskId, displayName: "Initial" }),
      auditEvent: realAuditEvent(context, draftId, nextId("audit-create"), analystId),
    });
    await draftRepository.submit({
      projectContext: context,
      baselineDraftId: draftId,
      analysisBindingId,
      actorUserId: analystId,
      expectedVersion: 0,
      auditEvent: realAuditEvent(context, draftId, nextId("audit-submit"), analystId),
    });
    await database().repository.update({
      where: { repositoryId },
      data: { currentCommitSha: "commit-b" },
    });

    await assert.rejects(
      () =>
        draftRepository.confirm({
          projectContext: context,
          baselineDraftId: draftId,
          analysisBindingId,
          actorUserId: adminId,
          expectedVersion: 1,
          auditEvent: realAuditEvent(context, draftId, nextId("audit-stale"), adminId),
        }),
      (error: unknown) =>
        error instanceof BaselineDraftRepositoryError &&
        error.code === BASELINE_DRAFT_REPOSITORY_VERSION_CONFLICT_CODE,
    );
    const staleDraft = await database().baselineDraft.findUnique({
      where: { baselineDraftId: draftId },
    });
    assert.equal(staleDraft?.status, "SUBMITTED");
    assert.equal(staleDraft?.version, 1);
    assert.equal(
      await database().mapVersion.count({ where: { projectId } }),
      0,
    );
    assert.equal(
      (await database().mapRoot.findUnique({ where: { projectId } }))?.versionNumber,
      0,
    );

    await database().repository.update({
      where: { repositoryId },
      data: { currentCommitSha: "commit-a" },
    });
    const failingRepository = createBaselineDraftRepository(database(), {
      auditEventAppendPort: new FailingAuditPort(),
      idFactory: () => nextId("rollback-history"),
      now: () => CREATED_AT,
    });
    await assert.rejects(() =>
      failingRepository.confirm({
        projectContext: context,
        baselineDraftId: draftId,
        analysisBindingId,
        actorUserId: adminId,
        expectedVersion: 1,
        auditEvent: realAuditEvent(context, draftId, nextId("audit-rollback"), adminId),
      }),
    );
    assert.equal(
      (await database().baselineDraft.findUnique({ where: { baselineDraftId: draftId } }))?.status,
      "SUBMITTED",
    );
    assert.equal(
      await database().mapVersion.count({ where: { projectId } }),
      0,
    );

    const confirmed = await draftRepository.confirm({
      projectContext: context,
      baselineDraftId: draftId,
      analysisBindingId,
      actorUserId: adminId,
      expectedVersion: 1,
      auditEvent: realAuditEvent(context, draftId, nextId("audit-confirm"), adminId),
    });
    assert.equal(confirmed.draft.status, "CONFIRMED");
    assert.equal(
      (await database().mapRoot.findUnique({ where: { projectId } }))?.versionNumber,
      1,
    );
    const versions = await database().mapVersion.findMany({ where: { projectId } });
    assert.equal(versions.length, 1);
    assert.equal(versions[0]?.repositoryId, repositoryId);
    assert.equal(versions[0]?.baseCommitSha, "commit-a");
    assert.equal(versions[0]?.status, "CURRENT");
    assert.equal(versions[0]?.createdByRunnerId, `${projectId}-runner-a`);
    assert.match(versions[0]?.sourceDigest ?? "", /^sha256:[0-9a-f]{64}$/u);
    const evidences = await database().evidence.findMany({
      where: { projectId, taskId },
      orderBy: { createdAt: "asc" },
    });
    assert.equal(evidences.length, 1);
    assert.equal(evidences[0]?.mapVersionId, versions[0]?.mapVersionId);
    assert.equal(evidences[0]?.evidenceKind, "VALIDATION");
    assert.equal(evidences[0]?.sourceKind, "RUNNER");
    assert.equal(evidences[0]?.status, "CONFIRMED");
    assert.equal(evidences[0]?.createdByUserId, null);
    assert.deepEqual(evidences[0]?.safeSummary, {
      runnerId: `${projectId}-runner-a`,
      analyzerId: "generic",
      analyzerInterfaceVersion: 1,
      analyzerVersion: "1.0.0",
      analysisMode: "INITIAL",
      baseCommitSha: "commit-a",
      targetCommitSha: "commit-a",
      gitTreeSha: "tree-a",
      analyzedPathCount: 3,
      changeCount: 3,
      unsupportedFormatCount: 0,
      unconfirmedItemCount: 0,
    });
    const canonicalNodes = await database().mapNode.findMany({
      where: { projectId },
      orderBy: { identityKey: "asc" },
    });
    assert.equal(canonicalNodes.length, 3);
    const directoryNode = canonicalNodes.find(
      (node) => node.identityKey === "directory:src",
    );
    const entryNode = canonicalNodes.find(
      (node) => node.identityKey === "file:src/index.ts",
    );
    assert.ok(directoryNode);
    assert.ok(entryNode);
    const versionNodes = await database().mapVersionNode.findMany({
      where: { projectId, mapVersionId: versions[0]?.mapVersionId },
      orderBy: { mapNodeId: "asc" },
    });
    assert.equal(versionNodes.length, 3);
    const directorySnapshot = versionNodes.find(
      (node) => node.mapNodeId === directoryNode.mapNodeId,
    );
    const entrySnapshot = versionNodes.find(
      (node) => node.mapNodeId === entryNode.mapNodeId,
    );
    assert.equal(directorySnapshot?.displayName, "src");
    assert.equal(directorySnapshot?.responsibility, "Source files");
    assert.equal(directorySnapshot?.parentNodeId, null);
    assert.equal(directorySnapshot?.status, "ACTIVE");
    assert.equal(entrySnapshot?.displayName, "Initial");
    assert.equal(entrySnapshot?.responsibility, "Entry point");
    assert.equal(entrySnapshot?.parentNodeId, directoryNode.mapNodeId);
    assert.equal(entrySnapshot?.status, "ACTIVE");
    const edges = await database().mapEdge.findMany({
      where: { projectId, mapVersionId: versions[0]?.mapVersionId },
    });
    assert.equal(edges.length, 2);
    assert.ok(
      edges.some(
        (edge) =>
          edge.sourceNodeId === directoryNode.mapNodeId &&
          edge.targetNodeId === entryNode.mapNodeId &&
          edge.relationKind === "CONTAINS" &&
          edge.status === "PROPOSED",
      ),
    );
    assert.equal(
      await database().baselineDraftHistory.count({
        where: { projectId, baselineDraftId: draftId },
      }),
      3,
    );
    const storedDraft = await database().baselineDraft.findUnique({
      where: { baselineDraftId: draftId },
    });
    assert.ok(storedDraft);
    assertNodeStatuses(storedDraft.content, "PROPOSED");
    const storedHistory = await database().baselineDraftHistory.findMany({
      where: { projectId, baselineDraftId: draftId },
      orderBy: [{ draftVersion: "asc" }, { createdAt: "asc" }],
    });
    assert.equal(storedHistory.length, 3);
    for (const history of storedHistory) {
      if (history.beforeContent !== undefined && history.beforeContent !== null) {
        assertNodeStatuses(history.beforeContent, "PROPOSED");
      }
      assertNodeStatuses(history.afterContent, "PROPOSED");
    }
    assert.equal(
      await database().auditEvent.count({
        where: { projectId, subjectKind: "MAP" },
      }),
      4,
    );

    const secondBinding = await createAnalysisBindingRepository({
      client: database(),
      bindingIdFactory: () => nextId("analysis-binding-b"),
      now: () => CREATED_AT,
    }).issue({
      projectContext: context,
      projectId: parseProjectId(projectId),
      repositoryId,
      taskId,
      runnerId: parseRunnerId(`${projectId}-runner-a`),
      analystUserId: analystId,
      analysisMode: "INITIAL",
      capabilities: ["REPOSITORY_READ", "MAP_DRAFT_SUBMIT"],
    });
    const secondDraftId = nextId("draft-reuse");
    await draftRepository.create({
      projectContext: context,
      baselineDraftId: secondDraftId,
      analysisBindingId: secondBinding.analysisBindingId,
      actorUserId: analystId,
      content: baselineContent({
        projectId,
        repositoryId,
        taskId,
        baseMapVersionId: versions[0]?.mapVersionId,
      }),
      auditEvent: realAuditEvent(
        context,
        secondDraftId,
        nextId("audit-create-reuse"),
        analystId,
      ),
    });
    await draftRepository.submit({
      projectContext: context,
      baselineDraftId: secondDraftId,
      analysisBindingId: secondBinding.analysisBindingId,
      actorUserId: analystId,
      expectedVersion: 0,
      auditEvent: realAuditEvent(
        context,
        secondDraftId,
        nextId("audit-submit-reuse"),
        analystId,
      ),
    });
    await draftRepository.confirm({
      projectContext: context,
      baselineDraftId: secondDraftId,
      analysisBindingId: secondBinding.analysisBindingId,
      actorUserId: adminId,
      expectedVersion: 1,
      auditEvent: realAuditEvent(
        context,
        secondDraftId,
        nextId("audit-confirm-reuse"),
        adminId,
      ),
    });
    const versionsAfterReuse = await database().mapVersion.findMany({
      where: { projectId },
      orderBy: { versionNumber: "asc" },
    });
    assert.equal(versionsAfterReuse.length, 2);
    assert.equal(versionsAfterReuse[0]?.status, "SUPERSEDED");
    assert.equal(versionsAfterReuse[1]?.status, "CURRENT");
    assert.equal(
      await database().mapNode.count({ where: { projectId } }),
      3,
    );
    assert.equal(
      await database().mapVersionNode.count({ where: { projectId } }),
      6,
    );
    assert.equal(
      await database().mapEdge.count({ where: { projectId } }),
      4,
    );
  },
);

test(
  "real PostgreSQL advances one global version across Repository A to B to A",
  { skip: !databaseIntegrationAvailable },
  async () => {
    const projectId = nextId("global-project");
    const repositoryId = nextId("repository-a");
    const repositoryBId = nextId("repository-b");
    const analystId = nextId("analyst");
    const adminId = nextId("admin");
    const fixture = await insertRealDraftFixture(
      projectId,
      repositoryId,
      analystId,
      adminId,
    );
    const { context, analysisBindingId, taskId } = fixture;
    const store = createAuditEventStore();
    const draftRepository = createBaselineDraftRepository(database(), {
      auditEventAppendPort: store,
      idFactory: () => nextId("history"),
      now: () => CREATED_AT,
    });

    const firstDraftId = nextId("draft-a-initial");
    await draftRepository.create({
      projectContext: context,
      baselineDraftId: firstDraftId,
      analysisBindingId,
      actorUserId: analystId,
      content: baselineContent({
        projectId,
        repositoryId,
        taskId,
        displayName: "A initial",
      }),
      auditEvent: realAuditEvent(
        context,
        firstDraftId,
        nextId("audit-create-a-initial"),
        analystId,
      ),
    });
    await draftRepository.submit({
      projectContext: context,
      baselineDraftId: firstDraftId,
      analysisBindingId,
      actorUserId: analystId,
      expectedVersion: 0,
      auditEvent: realAuditEvent(
        context,
        firstDraftId,
        nextId("audit-submit-a-initial"),
        analystId,
      ),
    });
    await draftRepository.confirm({
      projectContext: context,
      baselineDraftId: firstDraftId,
      analysisBindingId,
      actorUserId: adminId,
      expectedVersion: 1,
      auditEvent: realAuditEvent(
        context,
        firstDraftId,
        nextId("audit-confirm-a-initial"),
        adminId,
      ),
    });

    const firstA = await database().mapVersion.findFirst({
      where: { projectId, repositoryId, status: "CURRENT" },
    });
    assert.ok(firstA);
    const firstANodes = await database().mapVersionNode.findMany({
      where: { projectId, mapVersionId: firstA.mapVersionId },
      orderBy: { mapNodeId: "asc" },
    });
    const firstACanonicalNodes = await database().mapNode.findMany({
      where: { projectId, repositoryId, mapKind: "REPOSITORY_CODE_GRAPH" },
      orderBy: { identityKey: "asc" },
    });
    const firstAEdges = await database().mapEdge.findMany({
      where: { projectId, mapVersionId: firstA.mapVersionId },
      orderBy: { sourceNodeId: "asc" },
    });
    assert.equal(firstACanonicalNodes.length, 3);
    assert.equal(
      (await database().mapRoot.findUnique({ where: { projectId } }))?.versionNumber,
      1,
    );

    await database().repository.create({
      data: {
        repositoryId: repositoryBId,
        projectId,
        normalizedIdentifier: `owner/${projectId}/b`,
        baseBranch: "main",
        currentCommitSha: "commit-b",
        status: "ACTIVE",
        createdByUserId: adminId,
        version: 0,
        createdAt: new Date(CREATED_AT.getTime() + 1_000),
        updatedAt: new Date(CREATED_AT.getTime() + 1_000),
        disabledAt: null,
      },
    });
    await database().taskRepository.create({
      data: {
        projectId,
        taskId,
        repositoryId: repositoryBId,
        baseBranch: "main",
        baseCommitSha: "commit-b",
        scope: [{ repositoryId: repositoryBId, path: "." }],
        scopeDigest: `sha256:${"3".repeat(64)}`,
      },
    });
    await database().repositoryRunnerBinding.create({
      data: {
        repositoryRunnerBindingId: `${projectId}-repository-runner-binding-b`,
        projectId,
        repositoryId: repositoryBId,
        runnerId: `${projectId}-runner-a`,
        status: "ALLOWED",
        authorizedByUserId: adminId,
        authorizedAt: CREATED_AT,
        version: 0,
        createdAt: CREATED_AT,
        updatedAt: CREATED_AT,
      },
    });

    const bindingB = await createAnalysisBindingRepository({
      client: database(),
      bindingIdFactory: () => nextId("analysis-binding-b"),
      now: () => CREATED_AT,
    }).issue({
      projectContext: context,
      projectId: parseProjectId(projectId),
      repositoryId: repositoryBId,
      taskId,
      runnerId: parseRunnerId(`${projectId}-runner-a`),
      analystUserId: analystId,
      analysisMode: "INITIAL",
      capabilities: ["REPOSITORY_READ", "MAP_DRAFT_SUBMIT"],
    });
    assert.equal(bindingB.baseMapVersionId, null);
    assert.equal(bindingB.baseSourceDigest, null);
    assert.equal(bindingB.baseMapRootVersion, 1);
    assert.equal(
      await database().mapVersion.count({ where: { projectId } }),
      1,
    );

    const secondDraftId = nextId("draft-b");
    await draftRepository.create({
      projectContext: context,
      baselineDraftId: secondDraftId,
      analysisBindingId: bindingB.analysisBindingId,
      actorUserId: analystId,
      content: baselineContent({
        projectId,
        repositoryId: repositoryBId,
        taskId,
        baseCommitSha: "commit-b",
        displayName: "B baseline",
      }),
      auditEvent: realAuditEvent(
        context,
        secondDraftId,
        nextId("audit-create-b"),
        analystId,
      ),
    });
    await draftRepository.submit({
      projectContext: context,
      baselineDraftId: secondDraftId,
      analysisBindingId: bindingB.analysisBindingId,
      actorUserId: analystId,
      expectedVersion: 0,
      auditEvent: realAuditEvent(
        context,
        secondDraftId,
        nextId("audit-submit-b"),
        analystId,
      ),
    });
    await draftRepository.confirm({
      projectContext: context,
      baselineDraftId: secondDraftId,
      analysisBindingId: bindingB.analysisBindingId,
      actorUserId: adminId,
      expectedVersion: 1,
      auditEvent: realAuditEvent(
        context,
        secondDraftId,
        nextId("audit-confirm-b"),
        adminId,
      ),
    });

    const versionsAfterB = await database().mapVersion.findMany({
      where: { projectId },
      orderBy: [{ versionNumber: "asc" }, { repositoryId: "asc" }],
    });
    const currentAfterB = versionsAfterB.filter((version) => version.status === "CURRENT");
    const carriedA = currentAfterB.find((version) => version.repositoryId === repositoryId);
    const secondB = currentAfterB.find((version) => version.repositoryId === repositoryBId);
    const secondBCanonicalNodes = await database().mapNode.findMany({
      where: { projectId, repositoryId: repositoryBId, mapKind: "REPOSITORY_CODE_GRAPH" },
      orderBy: { identityKey: "asc" },
    });
    assert.ok(carriedA);
    assert.ok(secondB);
    assert.equal(
      await database().mapNode.count({ where: { projectId } }),
      6,
    );
    assert.equal(secondBCanonicalNodes.length, firstACanonicalNodes.length);
    assert.deepEqual(
      secondBCanonicalNodes.map((node) => node.identityKey),
      firstACanonicalNodes.map((node) => node.identityKey),
    );
    for (const [index, node] of firstACanonicalNodes.entries()) {
      assert.notEqual(secondBCanonicalNodes[index]?.mapNodeId, node.mapNodeId);
    }
    assert.equal(currentAfterB.length, 2);
    assert.equal(versionsAfterB.length, 3);
    assert.equal(carriedA.versionNumber, 2);
    assert.equal(secondB.versionNumber, 2);
    assert.equal(carriedA.baseCommitSha, firstA.baseCommitSha);
    assert.equal(carriedA.sourceDigest, firstA.sourceDigest);
    assert.deepEqual(
      (await database().mapVersionNode.findMany({
        where: { projectId, mapVersionId: carriedA.mapVersionId },
        orderBy: { mapNodeId: "asc" },
      })).map(({ mapNodeId, displayName, responsibility, parentNodeId, status, mergeTargetNodeId }) =>
        ({ mapNodeId, displayName, responsibility, parentNodeId, status, mergeTargetNodeId })),
      firstANodes.map(({ mapNodeId, displayName, responsibility, parentNodeId, status, mergeTargetNodeId }) =>
        ({ mapNodeId, displayName, responsibility, parentNodeId, status, mergeTargetNodeId })),
    );
    assert.deepEqual(
      (await database().mapEdge.findMany({
        where: { projectId, mapVersionId: carriedA.mapVersionId },
        orderBy: { sourceNodeId: "asc" },
      })).map(({ sourceNodeId, targetNodeId, relationKind, status, evidenceId }) =>
        ({ sourceNodeId, targetNodeId, relationKind, status, evidenceId })),
      firstAEdges.map(({ sourceNodeId, targetNodeId, relationKind, status, evidenceId }) =>
        ({ sourceNodeId, targetNodeId, relationKind, status, evidenceId })),
    );
    assert.equal(
      (await database().mapRoot.findUnique({ where: { projectId } }))?.versionNumber,
      2,
    );

    const bindingAAfterB = await createAnalysisBindingRepository({
      client: database(),
      bindingIdFactory: () => nextId("analysis-binding-a-after-b"),
      now: () => CREATED_AT,
    }).issue({
      projectContext: context,
      projectId: parseProjectId(projectId),
      repositoryId,
      taskId,
      runnerId: parseRunnerId(`${projectId}-runner-a`),
      analystUserId: analystId,
      analysisMode: "INITIAL",
      capabilities: ["REPOSITORY_READ", "MAP_DRAFT_SUBMIT"],
    });
    assert.equal(bindingAAfterB.baseMapVersionId, carriedA.mapVersionId);
    assert.equal(bindingAAfterB.baseMapRootVersion, 2);
    assert.equal(bindingAAfterB.baseSourceDigest, carriedA.sourceDigest);

    const thirdDraftId = nextId("draft-a-after-b");
    await draftRepository.create({
      projectContext: context,
      baselineDraftId: thirdDraftId,
      analysisBindingId: bindingAAfterB.analysisBindingId,
      actorUserId: analystId,
      content: baselineContent({
        projectId,
        repositoryId,
        taskId,
        baseMapVersionId: carriedA.mapVersionId,
        displayName: "A after B",
      }),
      auditEvent: realAuditEvent(
        context,
        thirdDraftId,
        nextId("audit-create-a-after-b"),
        analystId,
      ),
    });
    await draftRepository.submit({
      projectContext: context,
      baselineDraftId: thirdDraftId,
      analysisBindingId: bindingAAfterB.analysisBindingId,
      actorUserId: analystId,
      expectedVersion: 0,
      auditEvent: realAuditEvent(
        context,
        thirdDraftId,
        nextId("audit-submit-a-after-b"),
        analystId,
      ),
    });
    await draftRepository.confirm({
      projectContext: context,
      baselineDraftId: thirdDraftId,
      analysisBindingId: bindingAAfterB.analysisBindingId,
      actorUserId: adminId,
      expectedVersion: 1,
      auditEvent: realAuditEvent(
        context,
        thirdDraftId,
        nextId("audit-confirm-a-after-b"),
        adminId,
      ),
    });

    const versionsAfterA = await database().mapVersion.findMany({
      where: { projectId },
      orderBy: [{ versionNumber: "asc" }, { repositoryId: "asc" }],
    });
    const currentAfterA = versionsAfterA.filter((version) => version.status === "CURRENT");
    const thirdA = currentAfterA.find((version) => version.repositoryId === repositoryId);
    const carriedB = currentAfterA.find((version) => version.repositoryId === repositoryBId);
    assert.ok(thirdA);
    assert.ok(carriedB);
    assert.equal(currentAfterA.length, 2);
    assert.equal(versionsAfterA.length, 5);
    assert.equal(thirdA.versionNumber, 3);
    assert.equal(carriedB.versionNumber, 3);
    const thirdANodes = await database().mapVersionNode.findMany({
      where: { projectId, mapVersionId: thirdA.mapVersionId },
      orderBy: { mapNodeId: "asc" },
    });
    assert.deepEqual(
      thirdANodes.map((node) => node.mapNodeId),
      firstANodes.map((node) => node.mapNodeId),
    );
    assert.equal(carriedB.baseCommitSha, secondB.baseCommitSha);
    assert.equal(carriedB.sourceDigest, secondB.sourceDigest);
    const carriedBNodes = await database().mapVersionNode.findMany({
      where: { projectId, mapVersionId: carriedB.mapVersionId },
      orderBy: { mapNodeId: "asc" },
    });
    const secondBNodes = await database().mapVersionNode.findMany({
      where: { projectId, mapVersionId: secondB.mapVersionId },
      orderBy: { mapNodeId: "asc" },
    });
    assert.deepEqual(
      carriedBNodes.map(({ mapNodeId, displayName, responsibility, parentNodeId, status, mergeTargetNodeId }) =>
        ({ mapNodeId, displayName, responsibility, parentNodeId, status, mergeTargetNodeId })),
      secondBNodes.map(({ mapNodeId, displayName, responsibility, parentNodeId, status, mergeTargetNodeId }) =>
        ({ mapNodeId, displayName, responsibility, parentNodeId, status, mergeTargetNodeId })),
    );
    const carriedBEdges = await database().mapEdge.findMany({
      where: { projectId, mapVersionId: carriedB.mapVersionId },
      orderBy: { sourceNodeId: "asc" },
    });
    const secondBEdges = await database().mapEdge.findMany({
      where: { projectId, mapVersionId: secondB.mapVersionId },
      orderBy: { sourceNodeId: "asc" },
    });
    assert.deepEqual(
      carriedBEdges.map(({ sourceNodeId, targetNodeId, relationKind, status, evidenceId }) =>
        ({ sourceNodeId, targetNodeId, relationKind, status, evidenceId })),
      secondBEdges.map(({ sourceNodeId, targetNodeId, relationKind, status, evidenceId }) =>
        ({ sourceNodeId, targetNodeId, relationKind, status, evidenceId })),
    );
    assert.equal(
      (await database().mapRoot.findUnique({ where: { projectId } }))?.versionNumber,
      3,
    );
    assert.equal(
      await database().mapVersion.count({ where: { projectId, repositoryId: repositoryBId } }),
      2,
    );
    assert.equal(
      await database().mapVersionNode.count({ where: { projectId } }),
      15,
    );
    assert.equal(
      await database().mapEdge.count({ where: { projectId } }),
      10,
    );
  },
);
