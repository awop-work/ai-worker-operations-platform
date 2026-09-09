import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { PrismaClient, type Prisma } from "@prisma/client";

import {
  createBrowserProjectScopeAuthorization,
} from "@/src/control-server/authorization/project-scope-browser.js";
import {
  createRunnerProjectScopeAuthorization,
  type RunnerProjectScopePrincipalVerifier,
} from "@/src/control-server/authorization/project-scope-runner.js";
import type { ProjectScopeDecision } from "@/src/control-server/authorization/project-scope.js";
import {
  ARTIFACT_REPOSITORY_PROJECT_SCOPE_VIOLATION_CODE,
  ArtifactRepository,
  type ArtifactCreateInput,
  type ArtifactEncryptedBody,
  type ArtifactEncryptionKey,
  type ArtifactVolume,
} from "@/src/control-server/persistence/artifact-repository.js";
import { createProjectContext } from "@/src/control-server/persistence/project-context.js";
import {
  claimTaskInTransaction,
  CLAIM_RESERVATION_INVALID_INPUT_CODE,
  CLAIM_RESERVATION_RESERVATION_CONFLICT_CODE,
  type ClaimReservationInput,
} from "@/src/control-server/task-assignment/claim-reservation/claim-reservation-transaction.js";
import {
  selectRunnerForTaskReceipt,
  type RunnerSelectionBinding,
} from "@/src/control-server/task-assignment/runner-selection/runner-selection.js";
import type { EligibilityInput } from "@/src/control-server/task-assignment/eligibility-input-predicate.js";
import type { AuthenticatedApplicationSession } from "@/src/auth/application-session.js";
import { parseRunnerId } from "@/src/awop-protocol/contracts";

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

type DatabaseClient = PrismaClient | Prisma.TransactionClient;
type QueryRow = Record<string, unknown>;

type Fixture = Readonly<{
  prefix: string;
  userId: string;
  projectA: string;
  projectB: string;
  repositoryA: string;
  repositoryB: string;
  runnerA: string;
  runnerB: string;
  runnerSessionA: string;
  runnerSessionB: string;
  applicationSessionId: string;
  requestQueueA: string;
  requestQueueB: string;
  requestArtifactA: string;
  requestArtifactB: string;
  contractQueueA: string;
  contractQueueB: string;
  contractArtifactA: string;
  contractArtifactB: string;
  taskPlanQueueA: string;
  taskPlanQueueB: string;
  taskPlanArtifactA: string;
  taskPlanArtifactB: string;
  taskQueueA: string;
  taskQueueB: string;
  taskArtifactA: string;
  taskArtifactB: string;
  queueEntryA: string;
  queueEntryB: string;
  artifactClaimA: string;
  artifactClaimB: string;
  artifactExecutionA: string;
  artifactExecutionB: string;
  restoreGeneration: bigint;
}>;

type ProjectCounts = Readonly<{
  taskQueueEntries: number;
  claims: number;
  leases: number;
  changeReservations: number;
  executions: number;
  commandOutbox: number;
  artifactMetadata: number;
  artifactCleanupRecovery: number;
  auditEvents: number;
}>;

const projectScopedCountTables = [
  ["task_queue_entries", "taskQueueEntries"],
  ["claims", "claims"],
  ["leases", "leases"],
  ["change_reservations", "changeReservations"],
  ["executions", "executions"],
  ["command_outbox", "commandOutbox"],
  ["artifact_metadata", "artifactMetadata"],
  ["artifact_cleanup_recovery", "artifactCleanupRecovery"],
  ["audit_events", "auditEvents"],
] as const;

function database(): PrismaClient {
  if (prisma === undefined) {
    throw new Error("Database integration is disabled.");
  }
  return prisma;
}

function nextId(kind: string): string {
  fixtureSequence += 1;
  return `d3-${process.pid}-${Date.now()}-${fixtureSequence}-${kind}`;
}

function nextGithubId(): bigint {
  fixtureSequence += 1;
  return BigInt(Date.now()) * 1_000_000n + BigInt(process.pid) * 1_000n + BigInt(fixtureSequence);
}

async function execute(
  client: DatabaseClient,
  statement: string,
  ...values: unknown[]
): Promise<number> {
  return client.$executeRawUnsafe(statement, ...values);
}

async function query<T extends QueryRow = QueryRow>(
  client: DatabaseClient,
  statement: string,
  ...values: unknown[]
): Promise<T[]> {
  return client.$queryRawUnsafe<T[]>(statement, ...values);
}

function makeFixture(): Fixture {
  const prefix = `awop-02-07-d3-${process.pid}-${Date.now()}-${fixtureSequence}`;
  const id = (kind: string): string => `${prefix}-${kind}`;
  return {
    prefix,
    userId: id("user"),
    projectA: id("project-a"),
    projectB: id("project-b"),
    repositoryA: id("repository-a"),
    repositoryB: id("repository-b"),
    runnerA: id("runner-a"),
    runnerB: id("runner-b"),
    runnerSessionA: id("runner-session-a"),
    runnerSessionB: id("runner-session-b"),
    applicationSessionId: id("application-session"),
    requestQueueA: id("request-queue-a"),
    requestQueueB: id("request-queue-b"),
    requestArtifactA: id("request-artifact-a"),
    requestArtifactB: id("request-artifact-b"),
    contractQueueA: id("contract-queue-a"),
    contractQueueB: id("contract-queue-b"),
    contractArtifactA: id("contract-artifact-a"),
    contractArtifactB: id("contract-artifact-b"),
    taskPlanQueueA: id("task-plan-queue-a"),
    taskPlanQueueB: id("task-plan-queue-b"),
    taskPlanArtifactA: id("task-plan-artifact-a"),
    taskPlanArtifactB: id("task-plan-artifact-b"),
    taskQueueA: id("task-queue-a"),
    taskQueueB: id("task-queue-b"),
    taskArtifactA: id("task-artifact-a"),
    taskArtifactB: id("task-artifact-b"),
    queueEntryA: id("queue-entry-a"),
    queueEntryB: id("queue-entry-b"),
    artifactClaimA: id("artifact-claim-a"),
    artifactClaimB: id("artifact-claim-b"),
    artifactExecutionA: id("artifact-execution-a"),
    artifactExecutionB: id("artifact-execution-b"),
    restoreGeneration: 0n,
  };
}

async function insertFixture(fixture: Fixture): Promise<Fixture> {
  const timestamp = new Date("2026-09-07T00:00:00.000Z");
  const emptyJson = JSON.stringify([]);
  const generationRows = await query<{ generation: bigint }>(
    database(),
    "SELECT generation FROM restore_generations WHERE is_current = TRUE LIMIT 1",
  );
  const currentGeneration = generationRows[0];
  assert.ok(currentGeneration, "The test database must have a current restore generation.");
  const storedFixture = Object.freeze({
    ...fixture,
    restoreGeneration: currentGeneration.generation,
  });

  await database().$transaction(async (transaction) => {
    await execute(
      transaction,
      `INSERT INTO users (
         user_id, github_numeric_id, github_account_name, display_name, updated_at
       ) VALUES ($1, $2, $3, $4, $5)`,
      storedFixture.userId,
      nextGithubId(),
      storedFixture.userId,
      "D3 integration fixture",
      timestamp,
    );

    for (const projectId of [storedFixture.projectA, storedFixture.projectB]) {
      await execute(
        transaction,
        `INSERT INTO projects (
           project_id, name, created_by_user_id, updated_at
         ) VALUES ($1, $2, $3, $4)`,
        projectId,
        projectId,
        storedFixture.userId,
        timestamp,
      );
    }

    await execute(
      transaction,
      `INSERT INTO project_roles (project_id, role_key, updated_at)
       VALUES ($1, 'MEMBER', $2)`,
      storedFixture.projectA,
      timestamp,
    );
    for (const operationKey of ["TASK_EXECUTE", "TASK_RECEIVE"] as const) {
      await execute(
        transaction,
        `INSERT INTO project_role_permissions (
           project_id, role_key, operation_key, enabled, updated_at
         ) VALUES ($1, 'MEMBER', $2, TRUE, $3)`,
        storedFixture.projectA,
        operationKey,
        timestamp,
      );
    }
    await execute(
      transaction,
      `INSERT INTO memberships (
         project_id, user_id, role_key, status, joined_at, updated_at
       ) VALUES ($1, $2, 'MEMBER', 'ACTIVE', $3, $3)`,
      storedFixture.projectA,
      storedFixture.userId,
      timestamp,
    );

    for (const [repositoryId, projectId] of [
      [storedFixture.repositoryA, storedFixture.projectA],
      [storedFixture.repositoryB, storedFixture.projectB],
    ] as const) {
      await execute(
        transaction,
        `INSERT INTO repositories (
           repository_id, project_id, normalized_identifier, base_branch,
           current_commit_sha, status, created_by_user_id, updated_at
         ) VALUES ($1, $2, $3, 'main', $4, 'ACTIVE', $5, $6)`,
        repositoryId,
        projectId,
        `${projectId}/repository`,
        `commit-${projectId}`,
        storedFixture.userId,
        timestamp,
      );
    }

    for (const [runnerId, projectId] of [
      [storedFixture.runnerA, storedFixture.projectA],
      [storedFixture.runnerB, storedFixture.projectB],
    ] as const) {
      await execute(
        transaction,
        `INSERT INTO runners (
           runner_id, owner_user_id, display_name, platform, status, updated_at
         ) VALUES ($1, $2, $3, 'MACOS', 'AVAILABLE', $4)`,
        runnerId,
        storedFixture.userId,
        runnerId,
        timestamp,
      );
      await execute(
        transaction,
        `INSERT INTO runner_bindings (
           runner_binding_id, project_id, runner_id, status,
           changed_by_user_id, updated_at
         ) VALUES ($1, $2, $3, 'ACTIVE', $4, $5)`,
        `${runnerId}-binding`,
        projectId,
        runnerId,
        storedFixture.userId,
        timestamp,
      );
    }

    await execute(
      transaction,
      `INSERT INTO repository_runner_bindings (
         repository_runner_binding_id, project_id, repository_id, runner_id,
         status, authorized_by_user_id, authorized_at, updated_at
       ) VALUES ($1, $2, $3, $4, 'ALLOWED', $5, $6, $6)`,
      `${storedFixture.prefix}-repository-runner-binding-a`,
      storedFixture.projectA,
      storedFixture.repositoryA,
      storedFixture.runnerA,
      storedFixture.userId,
      timestamp,
    );

    for (const [runnerId, runnerSessionId] of [
      [storedFixture.runnerA, storedFixture.runnerSessionA],
      [storedFixture.runnerB, storedFixture.runnerSessionB],
    ] as const) {
      await execute(
        transaction,
        `INSERT INTO runner_sessions (
           runner_session_id, runner_id, restore_generation, status,
           connected_at, last_heartbeat_at
         ) VALUES ($1, $2, $3, 'CONNECTED', $4, $4)`,
        runnerSessionId,
        runnerId,
        storedFixture.restoreGeneration,
        timestamp,
      );
    }

    await execute(
      transaction,
      `INSERT INTO application_sessions (
         application_session_id, material_digest, hmac_environment,
         hmac_purpose, digest_version, user_id, restore_generation, status,
         issued_at, last_activity_at, idle_expires_at, absolute_expires_at,
         updated_at
       ) VALUES ($1, $2, 'd3-test', 'application-session', 1, $3, $4,
         'ACTIVE', $5, $5, $6, $6, $5)`,
      storedFixture.applicationSessionId,
      `${storedFixture.prefix}-session-digest`,
      storedFixture.userId,
      storedFixture.restoreGeneration,
      timestamp,
      new Date("2099-01-01T00:00:00.000Z"),
    );

    const projectChains = [
      {
        projectId: storedFixture.projectA,
        queue: {
          requestId: storedFixture.requestQueueA,
          contractVersionId: storedFixture.contractQueueA,
          taskPlanId: storedFixture.taskPlanQueueA,
          taskId: storedFixture.taskQueueA,
          queueEntryId: storedFixture.queueEntryA,
        },
        artifact: {
          requestId: storedFixture.requestArtifactA,
          contractVersionId: storedFixture.contractArtifactA,
          taskPlanId: storedFixture.taskPlanArtifactA,
          taskId: storedFixture.taskArtifactA,
        },
      },
      {
        projectId: storedFixture.projectB,
        queue: {
          requestId: storedFixture.requestQueueB,
          contractVersionId: storedFixture.contractQueueB,
          taskPlanId: storedFixture.taskPlanQueueB,
          taskId: storedFixture.taskQueueB,
          queueEntryId: storedFixture.queueEntryB,
        },
        artifact: {
          requestId: storedFixture.requestArtifactB,
          contractVersionId: storedFixture.contractArtifactB,
          taskPlanId: storedFixture.taskPlanArtifactB,
          taskId: storedFixture.taskArtifactB,
        },
      },
    ] as const;

    for (const chain of projectChains) {
      for (const [kind, record] of [
        ["queue", chain.queue],
        ["artifact", chain.artifact],
      ] as const) {
        await execute(
          transaction,
          `INSERT INTO requests (
             request_id, project_id, requester_user_id, status, updated_at
           ) VALUES ($1, $2, $3, 'APPROVED', $4)`,
          record.requestId,
          chain.projectId,
          storedFixture.userId,
          timestamp,
        );
        await execute(
          transaction,
          `INSERT INTO contract_roots (
             contract_root_id, project_id, request_id, requester_user_id, created_at
           ) VALUES ($1, $2, $3, $4, $5)`,
          `${record.contractVersionId}-root`,
          chain.projectId,
          record.requestId,
          storedFixture.userId,
          timestamp,
        );
        await execute(
          transaction,
          `INSERT INTO contract_versions (
             contract_version_id, project_id, contract_root_id, version_number,
             goal, acceptance_criteria, scope, forbidden_scope, constraints,
             non_goals, validation_requirements, known_risks,
             human_gate_conditions, evidence_refs, content_digest,
             created_by_user_id, created_at
           ) VALUES ($1, $2, $3, 1, $4, $5::jsonb, $5::jsonb, $5::jsonb,
             $5::jsonb, $5::jsonb, $5::jsonb, $5::jsonb, $5::jsonb,
             $5::jsonb, $6, $7, $8)`,
          record.contractVersionId,
          chain.projectId,
          `${record.contractVersionId}-root`,
          `D3 ${kind} contract`,
          emptyJson,
          `sha256:${"a".repeat(64)}`,
          storedFixture.userId,
          timestamp,
        );
        await execute(
          transaction,
          `INSERT INTO task_plans (
             task_plan_id, project_id, request_id, approved_contract_version_id,
             revision_number, status, scope, created_by_user_id, updated_at
           ) VALUES ($1, $2, $3, $4, 1, 'READY', $5::jsonb, $6, $7)`,
          record.taskPlanId,
          chain.projectId,
          record.requestId,
          record.contractVersionId,
          emptyJson,
          storedFixture.userId,
          timestamp,
        );
        await execute(
          transaction,
          `INSERT INTO tasks (
             task_id, project_id, task_plan_id, title, task_kind,
             display_state, scope, created_by_user_id, updated_at
           ) VALUES ($1, $2, $3, $4, 'IMPLEMENT', 'READY', $5::jsonb, $6, $7)`,
          record.taskId,
          chain.projectId,
          record.taskPlanId,
          `D3 ${kind} task`,
          emptyJson,
          storedFixture.userId,
          timestamp,
        );
      }

      await execute(
        transaction,
        `INSERT INTO task_queue_entries (
           queue_entry_id, project_id, task_id, queue_sequence, status,
           eligible_at, enqueued_at, restore_generation
         ) VALUES ($1, $2, $3, 1, 'QUEUED', $4, $4, $5)`,
        chain.queue.queueEntryId,
        chain.projectId,
        chain.queue.taskId,
        timestamp,
        storedFixture.restoreGeneration,
      );
    }

    for (const [
      projectId,
      taskId,
      claimId,
      executionId,
      contractVersionId,
      runnerId,
      runnerSessionId,
    ] of [
      [
        storedFixture.projectA,
        storedFixture.taskArtifactA,
        storedFixture.artifactClaimA,
        storedFixture.artifactExecutionA,
        storedFixture.contractArtifactA,
        storedFixture.runnerA,
        storedFixture.runnerSessionA,
      ],
      [
        storedFixture.projectB,
        storedFixture.taskArtifactB,
        storedFixture.artifactClaimB,
        storedFixture.artifactExecutionB,
        storedFixture.contractArtifactB,
        storedFixture.runnerB,
        storedFixture.runnerSessionB,
      ],
    ] as const) {
      await execute(
        transaction,
        `INSERT INTO claims (
           claim_id, project_id, task_id, assignee_user_id, runner_id,
           status, restore_generation, claimed_at
         ) VALUES ($1, $2, $3, $4, $5, 'ACTIVE', $6, $7)`,
        claimId,
        projectId,
        taskId,
        storedFixture.userId,
        runnerId,
        storedFixture.restoreGeneration,
        timestamp,
      );
      await execute(
        transaction,
        `INSERT INTO executions (
           execution_id, project_id, task_id, claim_id, contract_version_id,
           runner_id, runner_session_id, restore_generation, attempt_number,
           status, started_at
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 1, 'STARTING', $9)`,
        executionId,
        projectId,
        taskId,
        claimId,
        contractVersionId,
        runnerId,
        runnerSessionId,
        storedFixture.restoreGeneration,
        timestamp,
      );
    }
  });

  return storedFixture;
}

async function deleteFixture(fixture: Fixture): Promise<void> {
  const projectIds = [fixture.projectA, fixture.projectB];
  const projectScopedTables = [
    "audit_events",
    "evidence",
    "artifact_metadata",
    "artifact_cleanup_recovery",
    "operation_results",
    "execution_events",
    "checkpoint_metadata",
    "command_outbox",
    "change_reservations",
    "leases",
    "executions",
    "claims",
    "task_queue_entries",
    "task_dependencies",
    "task_repositories",
    "tasks",
    "task_plans",
    "approvals",
    "contract_repositories",
    "contract_versions",
    "contract_roots",
    "conversation_messages",
    "requests",
    "repository_runner_bindings",
    "runner_bindings",
    "memberships",
    "project_role_permissions",
    "project_roles",
    "repositories",
    "projects",
  ] as const;

  await database().$transaction(async (transaction) => {
    for (const table of projectScopedTables) {
      for (const projectId of projectIds) {
        await execute(
          transaction,
          `DELETE FROM ${table} WHERE project_id = $1`,
          projectId,
        );
      }
    }
    await execute(
      transaction,
      "DELETE FROM application_sessions WHERE application_session_id = $1",
      fixture.applicationSessionId,
    );
    await execute(
      transaction,
      "DELETE FROM runner_sessions WHERE runner_session_id IN ($1, $2)",
      fixture.runnerSessionA,
      fixture.runnerSessionB,
    );
    await execute(
      transaction,
      "DELETE FROM runners WHERE runner_id IN ($1, $2)",
      fixture.runnerA,
      fixture.runnerB,
    );
    await execute(
      transaction,
      "DELETE FROM users WHERE user_id = $1",
      fixture.userId,
    );
  });
}

async function projectCounts(projectId: string): Promise<ProjectCounts> {
  const counts = {} as Record<keyof ProjectCounts, number>;
  for (const [table, key] of projectScopedCountTables) {
    const rows = await query<{ count: bigint }>(
      database(),
      `SELECT count(*)::bigint AS count FROM ${table} WHERE project_id = $1`,
      projectId,
    );
    const row = rows[0];
    assert.ok(row);
    counts[key] = Number(row.count);
  }
  return counts;
}

function browserSession(fixture: Fixture): AuthenticatedApplicationSession {
  return Object.freeze({
    applicationSessionId: fixture.applicationSessionId,
    userId: fixture.userId,
    restoreGeneration: fixture.restoreGeneration,
    issuedAt: new Date("2026-09-07T00:00:00.000Z"),
    lastActivityAt: new Date("2026-09-07T00:00:00.000Z"),
    idleExpiresAt: new Date("2099-01-01T00:00:00.000Z"),
    absoluteExpiresAt: new Date("2099-01-01T00:00:00.000Z"),
    version: 0,
  });
}

function browserInput(
  fixture: Fixture,
  projectId: string,
  operationKey: "TASK_RECEIVE" | "TASK_EXECUTE" = "TASK_EXECUTE",
): Readonly<Record<string, unknown>> {
  return {
    session: browserSession(fixture),
    projectId,
    operationKey,
    record: { projectId, taskId: projectId === fixture.projectA ? fixture.taskQueueA : fixture.taskQueueB },
  };
}

function runnerInput(
  fixture: Fixture,
  projectId: string,
  operationKey: "TASK_RECEIVE" | "TASK_EXECUTE" = "TASK_EXECUTE",
): Readonly<Record<string, unknown>> {
  return {
    principal: "fixture-runner-principal",
    projectId,
    repositoryId: projectId === fixture.projectA ? fixture.repositoryA : fixture.repositoryB,
    operationKey,
    record: { projectId, taskId: projectId === fixture.projectA ? fixture.taskQueueA : fixture.taskQueueB },
  };
}

function decisionSummary(value: ProjectScopeDecision): unknown {
  if (value.outcome === "DENIED") return value;
  return {
    outcome: value.outcome,
    projectId: value.projectContext.projectId,
    operationKey: value.operationKey,
    recordProjectId: value.recordProjectId,
    principal: value.principal,
    restoreGeneration: value.restoreGeneration,
  };
}

function allowedProjectContext(
  value: ProjectScopeDecision,
): Extract<ProjectScopeDecision, { outcome: "ALLOWED" }>["projectContext"] {
  assert.equal(value.outcome, "ALLOWED");
  if (value.outcome !== "ALLOWED") {
    throw new Error("The D3 integration fixture must pass the real authorization entrypoint.");
  }
  return value.projectContext;
}

function queueEligibility(
  fixture: Fixture,
  projectId: string,
): unknown {
  const isProjectA = projectId === fixture.projectA;
  const repositoryId = isProjectA ? fixture.repositoryA : fixture.repositoryB;
  const runnerId = isProjectA ? fixture.runnerA : fixture.runnerB;
  const runnerSessionId = isProjectA
    ? fixture.runnerSessionA
    : fixture.runnerSessionB;
  const taskId = isProjectA ? fixture.taskQueueA : fixture.taskQueueB;
  const inputVersion = {
    membership: 0,
    permission: 0,
    task: 0,
    taskGroup: null,
    dependencies: 0,
    conflictDecision: 0,
    map: 0,
    queue: 0,
    runner: 0,
    runnerSession: 0,
    restoreGeneration: Number(fixture.restoreGeneration),
    binding: 0,
    adapter: 0,
    executionLimits: 0,
    executionSlots: 0,
  };
  const decision = {
    schemaVersion: 1,
    conflictDecisionId: `${fixture.prefix}-${isProjectA ? "a" : "b"}-conflict`,
    projectId,
    result: "NO_CONFLICT",
    reason: "No conflict",
    releaseCondition: "none",
    evidence: {},
    conflictingTaskIds: [],
    targetNodeIds: [],
    decidedBy: fixture.userId,
    decidedAt: new Date("2026-09-07T00:00:00.000Z"),
    inputSnapshotId: `${fixture.prefix}-${isProjectA ? "a" : "b"}-snapshot`,
    inputSnapshotHash: `${fixture.prefix}-${isProjectA ? "a" : "b"}-snapshot-hash`,
    version: 0,
  };

  return {
    projectId,
    actorUserId: fixture.userId,
    inputVersion,
    task: {
      projectId,
      taskId,
      displayState: "READY",
      assigneeUserId: fixture.userId,
      taskGroupId: null,
      version: 0,
    },
    membership: {
      projectId,
      userId: fixture.userId,
      roleKey: "MEMBER",
      status: "ACTIVE",
      leftAt: null,
      version: 0,
    },
    permission: {
      projectId,
      roleKey: "MEMBER",
      operationKey: "TASK_RECEIVE",
      enabled: true,
      version: 0,
    },
    dependencies: [],
    taskGroup: null,
    conflict: {
      eligible: true,
      state: "ELIGIBLE",
      reasonCode: "NO_CONFLICT",
      requiresReevaluation: false,
      decision,
      decisionResult: "NO_CONFLICT",
      conflictDecisionId: decision.conflictDecisionId,
      decisionVersion: 0,
      inputSnapshotId: decision.inputSnapshotId,
      inputSnapshotHash: decision.inputSnapshotHash,
      targetNodeIds: [],
      reason: decision.reason,
      releaseCondition: decision.releaseCondition,
    },
    map: {
      mapVersionId: `${fixture.prefix}-${isProjectA ? "a" : "b"}-map`,
      projectId,
      repositoryId,
      versionNumber: 1,
      mapKind: "CODE",
      status: "CURRENT",
      version: 0,
    },
    queue: {
      projectId,
      taskId,
      status: "QUEUED",
      queueSequence: 1,
      queuePosition: 0,
      eligibleAtReached: true,
      isNext: true,
      version: 0,
    },
    repositoryId,
    runner: {
      runnerId,
      ownerUserId: fixture.userId,
      availability: {
        runnerId,
        status: "AVAILABLE",
        version: 0,
        taskReceiptAllowed: true,
      },
      session: {
        runnerId,
        sessionId: runnerSessionId,
        restoreGeneration: Number(fixture.restoreGeneration),
        active: true,
        version: 0,
      },
      binding: {
        projectId,
        repositoryId,
        runnerId,
        ownerUserId: fixture.userId,
        status: "ALLOWED",
        repositoryStatus: "ACTIVE",
        runnerStatus: "AVAILABLE",
        runnerBindingStatus: "ACTIVE",
        version: 0,
      },
      adapter: {
        projectId,
        repositoryId,
        runnerId,
        available: true,
        version: 0,
      },
      executionLimits: {
        allowed: true,
        maxConcurrentExecutions: 1,
        version: 0,
      },
      executionSlots: {
        capacity: 1,
        inUse: 0,
        version: 0,
      },
    },
  };
}

function selectionBinding(
  fixture: Fixture,
  projectId: string,
): RunnerSelectionBinding {
  const selected = selectRunnerForTaskReceipt([
    queueEligibility(fixture, projectId) as EligibilityInput,
  ]);
  assert.equal(selected.outcome, "SELECTED");
  if (selected.outcome !== "SELECTED") {
    throw new Error("The D3 integration fixture must select a Runner.");
  }
  return selected.binding;
}

function claimInput(
  fixture: Fixture,
  projectContext: unknown,
  projectId: string,
  suffix: string,
  binding = selectionBinding(fixture, projectId),
): ClaimReservationInput {
  return {
    projectContext,
    actorUserId: fixture.userId,
    runnerSelectionBinding: binding,
    claimId: nextId(`${suffix}-claim`),
    leaseId: nextId(`${suffix}-lease`),
    changeReservationId: nextId(`${suffix}-reservation`),
    executionId: nextId(`${suffix}-execution`),
    contractVersionId:
      projectId === fixture.projectA
        ? fixture.contractQueueA
        : fixture.contractQueueB,
    attemptNumber: 1,
    reservationKind: "WRITE",
    range: [{ path: "src/d3-fixture.ts" }],
    baseCommitSha: "d3-base-commit",
    command: {
      commandId: nextId(`${suffix}-command`),
      operationId: nextId(`${suffix}-operation`),
      commandKind: "START",
      schemaVersion: 1,
      payloadDigest: `sha256:${"c".repeat(64)}`,
      safeParameters: { taskId: binding.taskId },
      sequence: 0,
    },
  };
}

function artifactInput(
  fixture: Fixture,
  projectContext: unknown,
  overrides: Record<string, unknown> = {},
): ArtifactCreateInput {
  return {
    projectContext,
    artifactId: nextId("artifact"),
    taskId: fixture.taskArtifactA,
    executionId: fixture.artifactExecutionA,
    artifactKind: "VALIDATION",
    mediaType: "application/json",
    body: Uint8Array.from([1, 2, 3]),
    scanStatus: "PASSED",
    publicationScope: "PROJECT_READERS",
    createdByUserId: fixture.userId,
    restoreGeneration: Number(fixture.restoreGeneration),
    createdAt: new Date("2026-09-07T00:00:00.000Z"),
    ...overrides,
  };
}

class IntegrationVolume implements ArtifactVolume {
  readonly bodies = new Map<string, ArtifactEncryptedBody>();

  async put(artifactId: string, body: ArtifactEncryptedBody): Promise<void> {
    assert.equal(this.bodies.has(artifactId), false);
    this.bodies.set(artifactId, body);
  }

  async read(artifactId: string): Promise<ArtifactEncryptedBody | null> {
    return this.bodies.get(artifactId) ?? null;
  }

  async delete(artifactId: string): Promise<void> {
    this.bodies.delete(artifactId);
  }
}

const artifactKey: ArtifactEncryptionKey = {
  key: new Uint8Array(32).fill(31),
  version: "d3-artifact-v1",
};
const backupKey: ArtifactEncryptionKey = {
  key: new Uint8Array(32).fill(32),
  version: "d3-backup-v1",
};

before(async () => {
  if (!integrationOptIn) return;
  assert.ok(testDatabaseUrl, "TEST_DATABASE_URL is required for database integration tests.");
  assert.equal(
    isDedicatedTestDatabaseUrl(testDatabaseUrl),
    true,
    "TEST_DATABASE_URL must use the loopback awop_test database.",
  );
  prisma = new PrismaClient({
    datasources: { db: { url: testDatabaseUrl } },
  });
  await prisma.$connect();
});

after(async () => {
  await prisma?.$disconnect();
});

test(
  "D3 connects Browser and Runner Project Scope to the same Queue and Artifact decision",
  { skip: !databaseIntegrationAvailable },
  async () => {
    const fixture = await insertFixture(makeFixture());
    const volume = new IntegrationVolume();
    try {
      const browser = createBrowserProjectScopeAuthorization(database());
      let runnerOwnerUserId = fixture.userId;
      let runnerVerificationDenied = false;
      const verifier: RunnerProjectScopePrincipalVerifier = {
        verify: () => {
          if (runnerVerificationDenied) return { outcome: "DENIED" };
          return {
            outcome: "VERIFIED",
            principal: Object.freeze({
              runnerId: parseRunnerId(fixture.runnerA),
              ownerUserId: runnerOwnerUserId,
              runnerSessionId: fixture.runnerSessionA,
              restoreGeneration: fixture.restoreGeneration,
            }),
          };
        },
      };
      const runner = createRunnerProjectScopeAuthorization({
        client: database(),
        principalVerifier: verifier,
      });
      const artifactRepository = new ArtifactRepository(database(), {
        volume,
        artifactKey,
        backupKey,
      });
      let queueRepositoryCalls = 0;
      let artifactRepositoryCalls = 0;
      const claimAfterAuthorization = async (
        decision: ProjectScopeDecision,
        projectId: string,
        suffix: string,
      ) => {
        if (decision.outcome !== "ALLOWED") return null;
        queueRepositoryCalls += 1;
        return claimTaskInTransaction(
          database(),
          claimInput(fixture, decision.projectContext, projectId, suffix),
          {
            readEligibility: async () => queueEligibility(fixture, projectId),
            now: () => new Date("2026-09-07T00:03:00.000Z"),
          },
        );
      };
      const createArtifactAfterAuthorization = async (
        decision: ProjectScopeDecision,
        overrides: Record<string, unknown> = {},
      ) => {
        if (decision.outcome !== "ALLOWED") return null;
        artifactRepositoryCalls += 1;
        return artifactRepository.create(
          artifactInput(fixture, decision.projectContext, overrides),
        );
      };

      const browserAllowed = await browser.authorize(
        browserInput(fixture, fixture.projectA),
      );
      const runnerAllowed = await runner.authorize(
        runnerInput(fixture, fixture.projectA),
      );
      assert.deepEqual(
        decisionSummary(browserAllowed),
        decisionSummary(runnerAllowed),
      );
      assert.deepEqual(decisionSummary(browserAllowed), {
        outcome: "ALLOWED",
        projectId: fixture.projectA,
        operationKey: "TASK_EXECUTE",
        recordProjectId: fixture.projectA,
        principal: { actorKind: "USER", actorId: fixture.userId },
        restoreGeneration: Number(fixture.restoreGeneration),
      });

      const browserProjectB = await browser.authorize(
        browserInput(fixture, fixture.projectB, "TASK_RECEIVE"),
      );
      const runnerProjectB = await runner.authorize(
        runnerInput(fixture, fixture.projectB),
      );
      assert.deepEqual(browserProjectB, { outcome: "DENIED" });
      assert.deepEqual(runnerProjectB, { outcome: "DENIED" });
      assert.deepEqual(browserProjectB, runnerProjectB);

      await execute(
        database(),
        `UPDATE memberships
         SET status = 'LEFT', left_at = $3, updated_at = $3
         WHERE project_id = $1 AND user_id = $2`,
        fixture.projectA,
        fixture.userId,
        new Date("2026-09-07T00:01:00.000Z"),
      );
      const browserRevoked = await browser.authorize(
        browserInput(fixture, fixture.projectA),
      );
      const runnerRevoked = await runner.authorize(
        runnerInput(fixture, fixture.projectA),
      );
      assert.deepEqual(browserRevoked, { outcome: "DENIED" });
      assert.deepEqual(runnerRevoked, { outcome: "DENIED" });
      assert.deepEqual(browserRevoked, runnerRevoked);
      await execute(
        database(),
        `UPDATE memberships
         SET status = 'ACTIVE', left_at = NULL, updated_at = $3
         WHERE project_id = $1 AND user_id = $2`,
        fixture.projectA,
        fixture.userId,
        new Date("2026-09-07T00:02:00.000Z"),
      );

      runnerOwnerUserId = `${fixture.prefix}-forged-owner`;
      const runnerSpoofed = await runner.authorize(
        runnerInput(fixture, fixture.projectA),
      );
      assert.deepEqual(runnerSpoofed, { outcome: "DENIED" });
      runnerOwnerUserId = fixture.userId;
      runnerVerificationDenied = true;
      const runnerRevokedByVerifier = await runner.authorize(
        runnerInput(fixture, fixture.projectA),
      );
      assert.deepEqual(runnerRevokedByVerifier, { outcome: "DENIED" });
      runnerVerificationDenied = false;
      const deniedQueueCalls = queueRepositoryCalls;
      const deniedArtifactCalls = artifactRepositoryCalls;
      assert.equal(
        await claimAfterAuthorization(browserRevoked, fixture.projectA, "revoked-membership"),
        null,
      );
      assert.equal(await createArtifactAfterAuthorization(runnerRevoked), null);
      assert.equal(await createArtifactAfterAuthorization(runnerSpoofed), null);
      assert.equal(await createArtifactAfterAuthorization(runnerRevokedByVerifier), null);
      assert.equal(queueRepositoryCalls, deniedQueueCalls);
      assert.equal(artifactRepositoryCalls, deniedArtifactCalls);
      const browserQueueAllowed = await browser.authorize(
        browserInput(fixture, fixture.projectA, "TASK_RECEIVE"),
      );
      const runnerArtifactAllowed = await runner.authorize(
        runnerInput(fixture, fixture.projectA),
      );
      const browserQueueContext = allowedProjectContext(browserQueueAllowed);
      const runnerArtifactContext = allowedProjectContext(runnerArtifactAllowed);
      assert.deepEqual(browserQueueContext, runnerArtifactContext);
      const queueCountsBefore = await projectCounts(fixture.projectA);
      const queueResult = await claimAfterAuthorization(
        browserQueueAllowed,
        fixture.projectA,
        "success",
      );
      assert.ok(queueResult);
      assert.equal(queueResult.projectId, fixture.projectA);
      assert.equal(queueResult.taskId, fixture.taskQueueA);
      const queueRow = await query<{ status: string; version: number }>(
        database(),
        `SELECT status, version FROM task_queue_entries
         WHERE project_id = $1 AND queue_entry_id = $2`,
        fixture.projectA,
        fixture.queueEntryA,
      );
      assert.deepEqual(queueRow, [{ status: "DEQUEUED", version: 1 }]);
      assert.equal((await projectCounts(fixture.projectA)).claims, queueCountsBefore.claims + 1);

      const artifact = await createArtifactAfterAuthorization(
        runnerArtifactAllowed,
      );
      assert.ok(artifact);
      assert.equal(artifact.metadata.projectId, fixture.projectA);
      assert.equal(artifact.metadata.taskId, fixture.taskArtifactA);
      assert.equal(artifact.metadata.executionId, fixture.artifactExecutionA);
      const artifactRead = await artifactRepository.read({
        projectContext: runnerArtifactContext,
        artifactId: artifact.metadata.artifactId,
      });
      assert.ok(artifactRead);
      assert.equal(artifactRead.metadata.artifactId, artifact.metadata.artifactId);
      assert.deepEqual(artifactRead.body, Uint8Array.from([1, 2, 3]));
      assert.deepEqual(
        await artifactRepository.readBody({
          projectContext: runnerArtifactContext,
          artifactId: artifact.metadata.artifactId,
        }),
        Uint8Array.from([1, 2, 3]),
      );

      const projectBContext = createProjectContext(fixture.projectB);
      assert.equal(
        await artifactRepository.read({
          projectContext: projectBContext,
          artifactId: artifact.metadata.artifactId,
        }),
        null,
      );
      assert.equal(
        await artifactRepository.read({
          projectContext: projectBContext,
          artifactId: `${fixture.prefix}-unknown-artifact`,
        }),
        null,
      );

      const afterValidWrites = await projectCounts(fixture.projectA);
      const projectBCountsBeforeDenied = await projectCounts(fixture.projectB);
      const bodyCountAfterValidWrite = volume.bodies.size;

      const queueCallsBeforeDenied = queueRepositoryCalls;
      const artifactCallsBeforeDenied = artifactRepositoryCalls;
      assert.equal(
        await claimAfterAuthorization(browserProjectB, fixture.projectB, "project-b-denied"),
        null,
      );
      assert.equal(await createArtifactAfterAuthorization(runnerProjectB), null);
      assert.equal(queueRepositoryCalls, queueCallsBeforeDenied);
      assert.equal(artifactRepositoryCalls, artifactCallsBeforeDenied);
      assert.deepEqual(await projectCounts(fixture.projectB), projectBCountsBeforeDenied);
      assert.equal(volume.bodies.size, bodyCountAfterValidWrite);

      await assert.rejects(
        () =>
          artifactRepository.create(
            artifactInput(fixture, fixture.projectA, {
              artifactId: nextId("raw-project-id"),
            }),
          ),
        (error: unknown) =>
          error instanceof Error &&
          "code" in error &&
          error.code === ARTIFACT_REPOSITORY_PROJECT_SCOPE_VIOLATION_CODE,
      );
      await assert.rejects(
        () =>
          artifactRepository.create(
            artifactInput(fixture, runnerArtifactContext, {
              artifactId: nextId("cross-task"),
              taskId: fixture.taskArtifactB,
            }),
          ),
        (error: unknown) =>
          error instanceof Error &&
          "code" in error &&
          error.code === ARTIFACT_REPOSITORY_PROJECT_SCOPE_VIOLATION_CODE,
      );
      await assert.rejects(
        () =>
          artifactRepository.create(
            artifactInput(fixture, runnerArtifactContext, {
              artifactId: nextId("cross-execution"),
              executionId: fixture.artifactExecutionB,
            }),
          ),
        (error: unknown) =>
          error instanceof Error &&
          "code" in error &&
          error.code === ARTIFACT_REPOSITORY_PROJECT_SCOPE_VIOLATION_CODE,
      );

      await assert.rejects(
        () =>
          claimTaskInTransaction(
            database(),
            claimInput(
              fixture,
              fixture.projectA,
              fixture.projectA,
              "raw-project-id",
            ),
            {
              readEligibility: async () =>
                queueEligibility(fixture, fixture.projectA),
            },
          ),
        (error: unknown) =>
          error instanceof Error &&
          "code" in error &&
          error.code === CLAIM_RESERVATION_INVALID_INPUT_CODE,
      );
      await assert.rejects(
        () =>
          claimTaskInTransaction(
            database(),
            claimInput(
              fixture,
              browserQueueContext,
              fixture.projectA,
              "cross-project-binding",
              selectionBinding(fixture, fixture.projectB),
            ),
            {
              readEligibility: async () =>
                queueEligibility(fixture, fixture.projectB),
            },
          ),
        (error: unknown) =>
          error instanceof Error &&
          "code" in error &&
          error.code === CLAIM_RESERVATION_INVALID_INPUT_CODE,
      );

      assert.deepEqual(await projectCounts(fixture.projectA), afterValidWrites);
      assert.deepEqual(
        await projectCounts(fixture.projectB),
        projectBCountsBeforeDenied,
      );
      assert.equal(volume.bodies.size, bodyCountAfterValidWrite);
      assert.equal((await projectCounts(fixture.projectA)).auditEvents, afterValidWrites.auditEvents);
    } finally {
      await deleteFixture(fixture);
    }
  },
);

test(
  "D3 rolls back a Queue claim collision without leaking Queue, Artifact, or Audit state",
  { skip: !databaseIntegrationAvailable },
  async () => {
    const fixture = await insertFixture(makeFixture());
    try {
      const browser = createBrowserProjectScopeAuthorization(database());
      const queueDecision = await browser.authorize(
        browserInput(fixture, fixture.projectA, "TASK_RECEIVE"),
      );
      const queueContext = allowedProjectContext(queueDecision);
      const existingClaimId = nextId("existing-active-claim");
      await execute(
        database(),
        `INSERT INTO claims (
           claim_id, project_id, task_id, assignee_user_id, runner_id,
           status, restore_generation, claimed_at
         ) VALUES ($1, $2, $3, $4, $5, 'ACTIVE', $6, $7)`,
        existingClaimId,
        fixture.projectA,
        fixture.taskQueueA,
        fixture.userId,
        fixture.runnerA,
        fixture.restoreGeneration,
        new Date("2026-09-07T00:04:00.000Z"),
      );
      const before = await projectCounts(fixture.projectA);

      await assert.rejects(
        () =>
          claimTaskInTransaction(
            database(),
            claimInput(fixture, queueContext, fixture.projectA, "rollback"),
            {
              readEligibility: async () =>
                queueEligibility(fixture, fixture.projectA),
              now: () => new Date("2026-09-07T00:05:00.000Z"),
            },
          ),
        (error: unknown) =>
          error instanceof Error &&
          "code" in error &&
          error.code === CLAIM_RESERVATION_RESERVATION_CONFLICT_CODE,
      );

      assert.deepEqual(await projectCounts(fixture.projectA), before);
      const [taskRow, queueRow] = await Promise.all([
        query<{ display_state: string; version: number }>(
          database(),
          `SELECT display_state, version FROM tasks
           WHERE project_id = $1 AND task_id = $2`,
          fixture.projectA,
          fixture.taskQueueA,
        ),
        query<{ status: string; version: number; dequeued_at: Date | null }>(
          database(),
          `SELECT status, version, dequeued_at FROM task_queue_entries
           WHERE project_id = $1 AND task_id = $2`,
          fixture.projectA,
          fixture.taskQueueA,
        ),
      ]);
      assert.deepEqual(taskRow, [{ display_state: "READY", version: 0 }]);
      assert.deepEqual(queueRow, [{ status: "QUEUED", version: 0, dequeued_at: null }]);
    } finally {
      await deleteFixture(fixture);
    }
  },
);
