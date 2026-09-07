import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { PrismaClient, type Prisma } from "@prisma/client";

import { createProjectContext } from "@/src/control-server/persistence/project-context.js";
import {
  claimTaskInTransaction,
  CLAIM_RESERVATION_INELIGIBLE_CODE,
  CLAIM_RESERVATION_PERSISTENCE_CODE,
  CLAIM_RESERVATION_RESERVATION_CONFLICT_CODE,
  type ClaimReservationInput,
} from "@/src/control-server/task-assignment/claim-reservation/claim-reservation-transaction.js";
import {
  selectRunnerForTaskReceipt,
  type RunnerSelectionBinding,
} from "@/src/control-server/task-assignment/runner-selection/runner-selection.js";
import type { EligibilityInput } from "@/src/control-server/task-assignment/eligibility-input-predicate.js";

const enabled = process.env.RUN_DATABASE_INTEGRATION === "1";
const databaseUrl = process.env.TEST_DATABASE_URL?.trim();
const localHosts = new Set(["localhost", "127.0.0.1", "::1"]);

let prisma: PrismaClient | undefined;
let fixtureSequence = 0;

type DatabaseClient = PrismaClient | Prisma.TransactionClient;
type QueryRow = Record<string, unknown>;

type Fixture = Readonly<{
  projectId: string;
  userId: string;
  repositoryId: string;
  restoreGeneration: bigint;
  runnerId: string;
  runnerSessionId: string;
  contractVersionId: string;
  taskId: string;
  queueEntryId: string;
  projectContext: ReturnType<typeof createProjectContext>;
}>;

function database(): PrismaClient {
  if (prisma === undefined) throw new Error("database integration is not enabled");
  return prisma;
}

function nextId(kind: string): string {
  fixtureSequence += 1;
  return `c2-${process.pid}-${Date.now()}-${fixtureSequence}-${kind}`;
}

function nextGithubId(): bigint {
  fixtureSequence += 1;
  return BigInt(Date.now()) * 1000n + BigInt(process.pid % 1000) + BigInt(fixtureSequence);
}

async function execute(client: DatabaseClient, statement: string, ...values: unknown[]): Promise<number> {
  return client.$executeRawUnsafe(statement, ...values);
}

async function query<T extends QueryRow = QueryRow>(client: DatabaseClient, statement: string, ...values: unknown[]): Promise<T[]> {
  return client.$queryRawUnsafe<T[]>(statement, ...values);
}

async function createFixture(): Promise<Fixture> {
  const projectId = nextId("project");
  const userId = nextId("user");
  const repositoryId = nextId("repository");
  const runnerId = nextId("runner");
  const runnerSessionId = nextId("session");
  const requestId = nextId("request");
  const contractRootId = nextId("contract-root");
  const contractVersionId = nextId("contract-version");
  const taskPlanId = nextId("task-plan");
  const taskId = nextId("task");
  const queueEntryId = nextId("queue");
  const timestamp = new Date("2026-09-06T00:00:00.000Z");

  const restoreGeneration = await database().$transaction(async (transaction) => {
    const currentGenerations = await query<{ generation: bigint }>(transaction, "SELECT generation FROM restore_generations WHERE is_current = TRUE");
    const currentGeneration = currentGenerations[0];
    assert.ok(currentGeneration, "The test database must have a current restore generation.");

    await execute(transaction, "INSERT INTO users (user_id, github_numeric_id, github_account_name, updated_at) VALUES ($1, $2, $3, $4)", userId, nextGithubId(), userId, timestamp);
    await execute(transaction, "INSERT INTO projects (project_id, name, created_by_user_id, updated_at) VALUES ($1, $2, $3, $4)", projectId, projectId, userId, timestamp);
    await execute(transaction, "INSERT INTO repositories (repository_id, project_id, normalized_identifier, base_branch, status, created_by_user_id, updated_at) VALUES ($1, $2, $3, 'main', 'ACTIVE', $4, $5)", repositoryId, projectId, `${projectId}/repository`, userId, timestamp);
    await execute(transaction, "INSERT INTO runners (runner_id, owner_user_id, display_name, platform, status, updated_at) VALUES ($1, $2, $3, 'MACOS', 'AVAILABLE', $4)", runnerId, userId, runnerId, timestamp);
    await execute(transaction, "INSERT INTO runner_sessions (runner_session_id, runner_id, restore_generation, status, connected_at, last_heartbeat_at) VALUES ($1, $2, $3, 'CONNECTED', $4, $4)", runnerSessionId, runnerId, currentGeneration.generation, timestamp);
    await execute(transaction, "INSERT INTO requests (request_id, project_id, requester_user_id, status, updated_at) VALUES ($1, $2, $3, 'APPROVED', $4)", requestId, projectId, userId, timestamp);
    await execute(transaction, "INSERT INTO contract_roots (contract_root_id, project_id, request_id, requester_user_id) VALUES ($1, $2, $3, $4)", contractRootId, projectId, requestId, userId);
    const emptyObject = JSON.stringify({});
    const emptyArray = JSON.stringify([]);
    await execute(transaction, "INSERT INTO contract_versions (contract_version_id, project_id, contract_root_id, version_number, goal, acceptance_criteria, scope, forbidden_scope, constraints, non_goals, validation_requirements, known_risks, human_gate_conditions, evidence_refs, content_digest, created_by_user_id) VALUES ($1, $2, $3, 1, 'C2 integration fixture', $4::jsonb, $4::jsonb, $4::jsonb, $4::jsonb, $4::jsonb, $4::jsonb, $4::jsonb, $4::jsonb, $5::jsonb, 'c2-fixture-digest', $6)", contractVersionId, projectId, contractRootId, emptyObject, emptyArray, userId);
    await execute(transaction, "INSERT INTO task_plans (task_plan_id, project_id, request_id, approved_contract_version_id, revision_number, status, scope, created_by_user_id, updated_at) VALUES ($1, $2, $3, $4, 1, 'READY', $5::jsonb, $6, $7)", taskPlanId, projectId, requestId, contractVersionId, emptyObject, userId, timestamp);
    await execute(transaction, "INSERT INTO tasks (task_id, project_id, task_plan_id, title, task_kind, display_state, scope, created_by_user_id, updated_at) VALUES ($1, $2, $3, 'C2 integration task', 'IMPLEMENT', 'READY', $4::jsonb, $5, $6)", taskId, projectId, taskPlanId, emptyObject, userId, timestamp);
    await execute(transaction, "INSERT INTO task_queue_entries (queue_entry_id, project_id, task_id, queue_sequence, status, eligible_at, enqueued_at, restore_generation) VALUES ($1, $2, $3, 1, 'QUEUED', $4, $4, $5)", queueEntryId, projectId, taskId, timestamp, currentGeneration.generation);

    return currentGeneration.generation;
  });

  return { projectId, userId, repositoryId, restoreGeneration, runnerId, runnerSessionId, contractVersionId, taskId, queueEntryId, projectContext: createProjectContext(projectId) };
}

async function deleteFixture(fixture: Fixture): Promise<void> {
  await database().$transaction(async (transaction) => {
    for (const table of ["command_outbox", "change_reservations", "executions", "leases", "claims"]) {
      await execute(transaction, `DELETE FROM ${table} WHERE project_id = $1`, fixture.projectId);
    }
    for (const table of ["task_queue_entries", "tasks", "task_plans", "contract_versions", "contract_roots", "requests", "repositories", "projects"]) {
      await execute(transaction, `DELETE FROM ${table} WHERE project_id = $1`, fixture.projectId);
    }
    await execute(transaction, "DELETE FROM runner_sessions WHERE runner_session_id = $1", fixture.runnerSessionId);
    await execute(transaction, "DELETE FROM runners WHERE runner_id = $1", fixture.runnerId);
    await execute(transaction, "DELETE FROM users WHERE user_id = $1", fixture.userId);
  });
}

function eligibility(fixture: Fixture, permissionEnabled = true): unknown {
  const inputVersion = { membership: 0, permission: 0, task: 0, taskGroup: null, dependencies: 0, conflictDecision: 0, map: 0, queue: 0, runner: 0, runnerSession: 0, restoreGeneration: Number(fixture.restoreGeneration), binding: 0, adapter: 0, executionLimits: 0, executionSlots: 0 };
  const decision = { schemaVersion: 1, conflictDecisionId: "c2-conflict-decision", projectId: fixture.projectId, result: "NO_CONFLICT", reason: "No conflict", releaseCondition: "none", evidence: {}, conflictingTaskIds: [], targetNodeIds: [], decidedBy: fixture.userId, decidedAt: new Date("2026-09-06T00:00:00.000Z"), inputSnapshotId: "c2-snapshot", inputSnapshotHash: "c2-snapshot-hash", version: 0 };
  return {
    projectId: fixture.projectId,
    actorUserId: fixture.userId,
    inputVersion,
    task: { projectId: fixture.projectId, taskId: fixture.taskId, displayState: "READY", assigneeUserId: fixture.userId, taskGroupId: null, version: 0 },
    membership: { projectId: fixture.projectId, userId: fixture.userId, roleKey: "MEMBER", status: "ACTIVE", leftAt: null, version: 0 },
    permission: { projectId: fixture.projectId, roleKey: "MEMBER", operationKey: "TASK_RECEIVE", enabled: permissionEnabled, version: 0 },
    dependencies: [],
    taskGroup: null,
    conflict: { eligible: true, state: "ELIGIBLE", reasonCode: "NO_CONFLICT", requiresReevaluation: false, decision, decisionResult: "NO_CONFLICT", conflictDecisionId: decision.conflictDecisionId, decisionVersion: 0, inputSnapshotId: decision.inputSnapshotId, inputSnapshotHash: decision.inputSnapshotHash, targetNodeIds: [], reason: decision.reason, releaseCondition: decision.releaseCondition },
    map: { mapVersionId: "c2-map-version", projectId: fixture.projectId, repositoryId: fixture.repositoryId, versionNumber: 1, mapKind: "CODE", status: "CURRENT", version: 0 },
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

function claimInput(fixture: Fixture, suffix: string): ClaimReservationInput {
  return {
    projectContext: fixture.projectContext,
    actorUserId: fixture.userId,
    runnerSelectionBinding: selectionBinding(fixture),
    claimId: nextId(`${suffix}-claim`),
    leaseId: nextId(`${suffix}-lease`),
    changeReservationId: nextId(`${suffix}-reservation`),
    executionId: nextId(`${suffix}-execution`),
    contractVersionId: fixture.contractVersionId,
    attemptNumber: 1,
    reservationKind: "WRITE",
    range: [{ path: "src/c2-integration.ts" }],
    baseCommitSha: "c2-integration-base",
    command: {
      commandId: nextId(`${suffix}-command`),
      operationId: nextId(`${suffix}-operation`),
      commandKind: "START",
      schemaVersion: 1,
      payloadDigest: `sha256:${"d".repeat(64)}`,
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

async function receiptCounts(fixture: Fixture): Promise<Record<string, number>> {
  const [row] = await query<{ claims: bigint; leases: bigint; reservations: bigint; executions: bigint; outboxes: bigint }>(database(), "SELECT (SELECT count(*) FROM claims WHERE project_id = $1) AS claims, (SELECT count(*) FROM leases WHERE project_id = $1) AS leases, (SELECT count(*) FROM change_reservations WHERE project_id = $1) AS reservations, (SELECT count(*) FROM executions WHERE project_id = $1) AS executions, (SELECT count(*) FROM command_outbox WHERE project_id = $1) AS outboxes", fixture.projectId);
  assert.ok(row);
  return { claims: Number(row.claims), leases: Number(row.leases), reservations: Number(row.reservations), executions: Number(row.executions), outboxes: Number(row.outboxes) };
}

async function assertInitialTaskAndQueue(fixture: Fixture): Promise<void> {
  const [task, queue] = await Promise.all([
    query<{ display_state: string; version: number }>(database(), "SELECT display_state, version FROM tasks WHERE project_id = $1 AND task_id = $2", fixture.projectId, fixture.taskId),
    query<{ status: string; version: number; dequeued_at: Date | null }>(database(), "SELECT status, version, dequeued_at FROM task_queue_entries WHERE project_id = $1 AND task_id = $2", fixture.projectId, fixture.taskId),
  ]);
  assert.deepEqual(task, [{ display_state: "READY", version: 0 }]);
  assert.deepEqual(queue, [{ status: "QUEUED", version: 0, dequeued_at: null }]);
}

function hasCode(code: string): (error: unknown) => boolean {
  return (error: unknown) => error instanceof Error && Reflect.get(error, "code") === code;
}

before(async () => {
  if (!enabled) return;
  assert.ok(databaseUrl, "TEST_DATABASE_URL is required for database integration tests.");
  const parsedUrl = new URL(databaseUrl);
  assert.ok(["postgres:", "postgresql:"].includes(parsedUrl.protocol));
  assert.ok(localHosts.has(parsedUrl.hostname));
  assert.equal(parsedUrl.pathname.slice(1), "awop_test");
  prisma = new PrismaClient({ datasources: { db: { url: databaseUrl } } });
  await prisma.$connect();
});

after(async () => {
  await prisma?.$disconnect();
});

test("stale Permission is returned after rollback without leaving any receipt row", async (t) => {
  if (prisma === undefined) {
    t.skip("Database integration requires RUN_DATABASE_INTEGRATION=1 and local awop_test.");
    return;
  }
  const fixture = await createFixture();
  try {
    await assert.rejects(
      claimTaskInTransaction(database(), claimInput(fixture, "stale"), { readEligibility: async () => eligibility(fixture, false) }),
      hasCode(CLAIM_RESERVATION_INELIGIBLE_CODE),
    );
    assert.deepEqual(await receiptCounts(fixture), { claims: 0, leases: 0, reservations: 0, executions: 0, outboxes: 0 });
    await assertInitialTaskAndQueue(fixture);
  } finally {
    await deleteFixture(fixture);
  }
});

test("an intermediate Claim constraint failure rolls back Task, Queue, Lease, Reservation, Execution, and outbox", async (t) => {
  if (prisma === undefined) {
    t.skip("Database integration requires RUN_DATABASE_INTEGRATION=1 and local awop_test.");
    return;
  }
  const fixture = await createFixture();
  const input = claimInput(fixture, "constraint");
  try {
    await execute(database(), "INSERT INTO claims (claim_id, project_id, task_id, assignee_user_id, runner_id, status, restore_generation, claimed_at, released_at) VALUES ($1, $2, $3, $4, $5, 'RELEASED', $6, $7, $8)", input.claimId, fixture.projectId, fixture.taskId, fixture.userId, fixture.runnerId, fixture.restoreGeneration, new Date("2026-09-05T00:00:00.000Z"), new Date("2026-09-05T00:01:00.000Z"));
    await assert.rejects(
      claimTaskInTransaction(database(), input, { readEligibility: async () => eligibility(fixture) }),
      hasCode(CLAIM_RESERVATION_RESERVATION_CONFLICT_CODE),
    );
    assert.deepEqual(await receiptCounts(fixture), { claims: 1, leases: 0, reservations: 0, executions: 0, outboxes: 0 });
    await assertInitialTaskAndQueue(fixture);
  } finally {
    await deleteFixture(fixture);
  }
});

test("a duplicate request replays the persisted receipt and keeps one complete receipt set", async (t) => {
  if (prisma === undefined) {
    t.skip("Database integration requires RUN_DATABASE_INTEGRATION=1 and local awop_test.");
    return;
  }
  const fixture = await createFixture();
  const input = claimInput(fixture, "duplicate");
  let eligibilityCalls = 0;
  const options = {
    readEligibility: async () => {
      eligibilityCalls += 1;
      return eligibility(fixture);
    },
    now: () => new Date("2026-09-06T00:01:00.000Z"),
  };
  try {
    const first = await claimTaskInTransaction(database(), input, options);
    assert.equal(first.operationId, input.command?.operationId);
    assert.deepEqual(await receiptCounts(fixture), { claims: 1, leases: 1, reservations: 1, executions: 1, outboxes: 1 });

    const replay = await claimTaskInTransaction(database(), input, options);
    assert.deepEqual(replay, first);
    assert.equal(eligibilityCalls, 1);
    assert.deepEqual(await receiptCounts(fixture), { claims: 1, leases: 1, reservations: 1, executions: 1, outboxes: 1 });
  } finally {
    await deleteFixture(fixture);
  }
});

test("a database failure is exposed as a stable persistence reason", async (t) => {
  if (prisma === undefined) {
    t.skip("Database integration requires RUN_DATABASE_INTEGRATION=1 and local awop_test.");
    return;
  }
  const fixture = await createFixture();
  try {
    await assert.rejects(
      claimTaskInTransaction(database(), claimInput(fixture, "reader-failure"), { readEligibility: async () => { throw new Error("synthetic eligibility reader failure"); } }),
      hasCode(CLAIM_RESERVATION_PERSISTENCE_CODE),
    );
    assert.deepEqual(await receiptCounts(fixture), { claims: 0, leases: 0, reservations: 0, executions: 0, outboxes: 0 });
    await assertInitialTaskAndQueue(fixture);
  } finally {
    await deleteFixture(fixture);
  }
});
