import assert from "node:assert/strict";
import test, { after, before } from "node:test";
import { PrismaClient } from "@prisma/client";

import {
  claimTaskInTransaction,
  type ClaimReservationInput,
} from "@/src/control-server/task-assignment/claim-reservation/claim-reservation-transaction.js";
import { createProjectContext } from "@/src/control-server/persistence/project-context.js";
import {
  selectRunnerForTaskReceipt,
  type RunnerSelectionBinding,
} from "@/src/control-server/task-assignment/runner-selection/runner-selection.js";
import type { EligibilityInput } from "@/src/control-server/task-assignment/eligibility-input-predicate.js";

const integrationEnabled = process.env.RUN_DATABASE_INTEGRATION === "1";
const databaseUrl = process.env.TEST_DATABASE_URL ?? process.env.DATABASE_URL;
const prisma = integrationEnabled && databaseUrl !== undefined
  ? new PrismaClient({ datasources: { db: { url: databaseUrl } } })
  : undefined;
let fixtureSequence = 0;

type Fixture = Readonly<{
  projectId: string;
  userId: string;
  repositoryId: string;
  runnerId: string;
  runnerSessionId: string;
  taskId: string;
  queueEntryId: string;
  contractVersionId: string;
  restoreGeneration: bigint;
}>;

function db(): PrismaClient {
  if (prisma === undefined) throw new Error("database integration is disabled");
  return prisma;
}

function id(kind: string): string {
  fixtureSequence += 1;
  return `c1-${process.pid}-${Date.now()}-${fixtureSequence}-${kind}`;
}

async function execute(client: PrismaClient, sql: string, ...values: unknown[]): Promise<void> {
  await client.$executeRawUnsafe(sql, ...values);
}

async function createFixture(): Promise<Fixture> {
  const projectId = id("project");
  const userId = id("user");
  const repositoryId = id("repository");
  const runnerId = id("runner");
  const runnerSessionId = id("session");
  const requestId = id("request");
  const contractRootId = id("contract-root");
  const contractVersionId = id("contract-version");
  const taskPlanId = id("task-plan");
  const taskId = id("task");
  const queueEntryId = id("queue");
  const timestamp = new Date("2026-09-06T00:00:00.000Z");
  const [current] = await db().$queryRaw<Array<{ generation: bigint }>>`SELECT generation FROM restore_generations WHERE is_current = TRUE`;
  assert.ok(current, "the integration database must have a current restore generation");

  await execute(db(), "INSERT INTO users (user_id, github_numeric_id, github_account_name, updated_at) VALUES ($1, $2, $3, $4)", userId, BigInt(Date.now()) + BigInt(fixtureSequence), userId, timestamp);
  await execute(db(), "INSERT INTO projects (project_id, name, created_by_user_id, updated_at) VALUES ($1, $2, $3, $4)", projectId, projectId, userId, timestamp);
  await execute(db(), "INSERT INTO repositories (repository_id, project_id, normalized_identifier, base_branch, status, created_by_user_id, updated_at) VALUES ($1, $2, $3, 'main', 'ACTIVE', $4, $5)", repositoryId, projectId, `${projectId}/repository`, userId, timestamp);
  await execute(db(), "INSERT INTO runners (runner_id, owner_user_id, display_name, platform, status, updated_at) VALUES ($1, $2, $3, 'MACOS', 'AVAILABLE', $4)", runnerId, userId, runnerId, timestamp);
  await execute(db(), "INSERT INTO runner_sessions (runner_session_id, runner_id, restore_generation, status, connected_at, last_heartbeat_at) VALUES ($1, $2, $3, 'CONNECTED', $4, $4)", runnerSessionId, runnerId, current.generation, timestamp);
  await execute(db(), "INSERT INTO requests (request_id, project_id, requester_user_id, status, updated_at) VALUES ($1, $2, $3, 'APPROVED', $4)", requestId, projectId, userId, timestamp);
  await execute(db(), "INSERT INTO contract_roots (contract_root_id, project_id, request_id, requester_user_id) VALUES ($1, $2, $3, $4)", contractRootId, projectId, requestId, userId);
  const emptyObject = JSON.stringify({});
  const emptyArray = JSON.stringify([]);
  await execute(db(), "INSERT INTO contract_versions (contract_version_id, project_id, contract_root_id, version_number, goal, acceptance_criteria, scope, forbidden_scope, constraints, non_goals, validation_requirements, known_risks, human_gate_conditions, evidence_refs, content_digest, created_by_user_id) VALUES ($1, $2, $3, 1, 'C1 integration fixture', $4::jsonb, $4::jsonb, $4::jsonb, $4::jsonb, $4::jsonb, $4::jsonb, $4::jsonb, $4::jsonb, $5::jsonb, 'c1-fixture-digest', $6)", contractVersionId, projectId, contractRootId, emptyObject, emptyArray, userId);
  await execute(db(), "INSERT INTO task_plans (task_plan_id, project_id, request_id, approved_contract_version_id, revision_number, status, scope, created_by_user_id, updated_at) VALUES ($1, $2, $3, $4, 1, 'READY', $5::jsonb, $6, $7)", taskPlanId, projectId, requestId, contractVersionId, emptyObject, userId, timestamp);
  await execute(db(), "INSERT INTO tasks (task_id, project_id, task_plan_id, title, task_kind, display_state, scope, created_by_user_id, updated_at) VALUES ($1, $2, $3, 'C1 integration task', 'IMPLEMENT', 'READY', $4::jsonb, $5, $6)", taskId, projectId, taskPlanId, emptyObject, userId, timestamp);
  await execute(db(), "INSERT INTO task_queue_entries (queue_entry_id, project_id, task_id, queue_sequence, status, eligible_at, enqueued_at, restore_generation) VALUES ($1, $2, $3, 1, 'QUEUED', $4, $4, $5)", queueEntryId, projectId, taskId, timestamp, current.generation);
  return { projectId, userId, repositoryId, runnerId, runnerSessionId, taskId, queueEntryId, contractVersionId, restoreGeneration: current.generation };
}

async function cleanup(fixture: Fixture): Promise<void> {
  await db().$transaction(async (transaction) => {
    for (const table of ["command_outbox", "change_reservations", "executions", "leases", "claims"]) {
      await transaction.$executeRawUnsafe(`DELETE FROM ${table} WHERE project_id = $1`, fixture.projectId);
    }
    for (const table of ["task_queue_entries", "tasks", "task_plans", "contract_versions", "contract_roots", "requests", "repositories", "projects"]) {
      await transaction.$executeRawUnsafe(`DELETE FROM ${table} WHERE project_id = $1`, fixture.projectId);
    }
    await transaction.$executeRaw`DELETE FROM runner_sessions WHERE runner_session_id = ${fixture.runnerSessionId}`;
    await transaction.$executeRaw`DELETE FROM runners WHERE runner_id = ${fixture.runnerId}`;
    await transaction.$executeRaw`DELETE FROM users WHERE user_id = ${fixture.userId}`;
  });
}

function eligibility(fixture: Fixture): unknown {
  const versions = { membership: 0, permission: 0, task: 0, taskGroup: null, dependencies: 0, conflictDecision: 0, map: 0, queue: 0, runner: 0, runnerSession: 0, restoreGeneration: Number(fixture.restoreGeneration), binding: 0, adapter: 0, executionLimits: 0, executionSlots: 0 };
  const decision = { schemaVersion: 1, conflictDecisionId: "decision-c1-integration", projectId: fixture.projectId, result: "NO_CONFLICT", reason: "No conflict", releaseCondition: "none", evidence: {}, conflictingTaskIds: [], targetNodeIds: [], decidedBy: fixture.userId, decidedAt: new Date("2026-09-06T00:00:00.000Z"), inputSnapshotId: "snapshot-c1-integration", inputSnapshotHash: "snapshot-hash-c1-integration", version: 0 };
  return {
    projectId: fixture.projectId,
    actorUserId: fixture.userId,
    inputVersion: versions,
    task: { projectId: fixture.projectId, taskId: fixture.taskId, displayState: "READY", assigneeUserId: fixture.userId, taskGroupId: null, version: 0 },
    membership: { projectId: fixture.projectId, userId: fixture.userId, roleKey: "MEMBER", status: "ACTIVE", leftAt: null, version: 0 },
    permission: { projectId: fixture.projectId, roleKey: "MEMBER", operationKey: "TASK_RECEIVE", enabled: true, version: 0 },
    dependencies: [],
    taskGroup: null,
    conflict: { eligible: true, state: "ELIGIBLE", reasonCode: "NO_CONFLICT", requiresReevaluation: false, decision, decisionResult: "NO_CONFLICT", conflictDecisionId: decision.conflictDecisionId, decisionVersion: 0, inputSnapshotId: decision.inputSnapshotId, inputSnapshotHash: decision.inputSnapshotHash, targetNodeIds: [], reason: decision.reason, releaseCondition: decision.releaseCondition },
    map: { mapVersionId: "map-c1-integration", projectId: fixture.projectId, repositoryId: fixture.repositoryId, versionNumber: 1, mapKind: "CODE", status: "CURRENT", version: 0 },
    repositoryId: fixture.repositoryId,
    runner: {
      runnerId: fixture.runnerId,
      ownerUserId: fixture.userId,
      availability: { runnerId: fixture.runnerId, status: "AVAILABLE", version: 0, taskReceiptAllowed: true },
      session: { runnerId: fixture.runnerId, sessionId: fixture.runnerSessionId, restoreGeneration: Number(fixture.restoreGeneration), active: true, version: 0 },
      binding: { projectId: fixture.projectId, repositoryId: fixture.repositoryId, runnerId: fixture.runnerId, ownerUserId: fixture.userId, status: "ALLOWED", repositoryStatus: "ACTIVE", runnerStatus: "AVAILABLE", runnerBindingStatus: "ACTIVE", version: 0 },
      adapter: { projectId: fixture.projectId, repositoryId: fixture.repositoryId, runnerId: fixture.runnerId, available: true, version: 0 },
      executionLimits: { allowed: true, maxConcurrentExecutions: 1, version: 0 },
      executionSlots: { capacity: 1, inUse: 0, version: 0 },
    },
    queue: { projectId: fixture.projectId, taskId: fixture.taskId, status: "QUEUED", queueSequence: 1, queuePosition: 0, eligibleAtReached: true, isNext: true, version: 0 },
  };
}

function claimInput(fixture: Fixture): ClaimReservationInput {
  return {
    projectContext: createProjectContext(fixture.projectId),
    actorUserId: fixture.userId,
    runnerSelectionBinding: selectionBinding(fixture),
    claimId: id("claim"),
    leaseId: id("lease"),
    changeReservationId: id("reservation"),
    executionId: id("execution"),
    contractVersionId: fixture.contractVersionId,
    attemptNumber: 1,
    reservationKind: "WRITE",
    range: [{ path: "src/c1.ts" }],
    baseCommitSha: "c1-base-commit",
    command: {
      commandId: id("command"),
      operationId: id("operation"),
      commandKind: "START",
      schemaVersion: 1,
      payloadDigest: `sha256:${"b".repeat(64)}`,
      safeParameters: { taskId: fixture.taskId },
      sequence: 0,
    },
  };
}

function selectionBinding(fixture: Fixture): RunnerSelectionBinding {
  const selection = selectRunnerForTaskReceipt([
    eligibility(fixture) as unknown as EligibilityInput,
  ]);
  if (selection.outcome !== "SELECTED") {
    throw new Error("The integration fixture must select a Runner.");
  }
  return selection.binding;
}

before(async () => { await prisma?.$connect(); });
after(async () => { await prisma?.$disconnect(); });

test("claim transaction commits its pending command outbox row with matching operation identity", async (t) => {
  if (prisma === undefined) {
    t.skip("Database integration requires RUN_DATABASE_INTEGRATION=1 and a test database.");
    return;
  }
  const fixture = await createFixture();
  const input = claimInput(fixture);
  try {
    const result = await claimTaskInTransaction(db(), input, { readEligibility: async () => eligibility(fixture), now: () => new Date("2026-09-06T00:01:00.000Z") });
    assert.ok(result.commandId);
    assert.ok(result.operationId);
    const rows = await db().$queryRaw<Array<{ operation_id: string; task_id: string; execution_id: string; runner_session_id: string; restore_generation: bigint; status: string; sent_at: Date | null; acknowledged_at: Date | null }>>`SELECT operation_id, task_id, execution_id, runner_session_id, restore_generation, status, sent_at, acknowledged_at FROM command_outbox WHERE project_id = ${fixture.projectId}`;
    assert.equal(rows.length, 1);
    assert.equal(rows[0]?.operation_id, result.operationId);
    assert.equal(rows[0]?.task_id, fixture.taskId);
    assert.equal(rows[0]?.execution_id, result.executionId);
    assert.equal(rows[0]?.runner_session_id, fixture.runnerSessionId);
    assert.equal(rows[0]?.restore_generation, fixture.restoreGeneration);
    assert.equal(rows[0]?.status, "PENDING");
    assert.equal(rows[0]?.sent_at, null);
    assert.equal(rows[0]?.acknowledged_at, null);
    const replayLookup = await db().commandOutbox.findUnique({ where: { projectId_operationId: { projectId: fixture.projectId, operationId: result.operationId ?? "" } } });
    assert.equal(replayLookup?.operationId, result.operationId);
  } finally {
    await cleanup(fixture);
  }
});
