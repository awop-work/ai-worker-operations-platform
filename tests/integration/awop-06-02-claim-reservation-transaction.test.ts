import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { PrismaClient, type Prisma } from "@prisma/client";

import { createProjectContext } from "@/src/control-server/persistence/project-context.js";
import {
  claimTaskInTransaction,
  CLAIM_RESERVATION_RESERVATION_CONFLICT_CODE,
  CLAIM_RESERVATION_VERSION_CONFLICT_CODE,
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

type ReceiptFixture = Readonly<{
  projectId: string;
  userId: string;
  repositoryId: string;
  restoreGeneration: bigint;
  runnerId: string;
  runnerSessionId: string;
  requestId: string;
  contractRootId: string;
  contractVersionId: string;
  taskPlanId: string;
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
  return `c0-${process.pid}-${Date.now()}-${fixtureSequence}-${kind}`;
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

async function createFixture(): Promise<ReceiptFixture> {
  const userId = nextId("user");
  const projectId = nextId("project");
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

    await execute(transaction, `INSERT INTO users (user_id, github_numeric_id, github_account_name, updated_at) VALUES ($1, $2, $3, $4)`, userId, nextGithubId(), userId, timestamp);
    await execute(transaction, `INSERT INTO projects (project_id, name, created_by_user_id, updated_at) VALUES ($1, $2, $3, $4)`, projectId, projectId, userId, timestamp);
    await execute(transaction, `INSERT INTO repositories (repository_id, project_id, normalized_identifier, base_branch, status, created_by_user_id, updated_at) VALUES ($1, $2, $3, $4, 'ACTIVE', $5, $6)`, repositoryId, projectId, `${projectId}/repository`, "main", userId, timestamp);
    await execute(transaction, `INSERT INTO runners (runner_id, owner_user_id, display_name, platform, status, updated_at) VALUES ($1, $2, $3, 'MACOS', 'AVAILABLE', $4)`, runnerId, userId, runnerId, timestamp);
    await execute(transaction, `INSERT INTO runner_sessions (runner_session_id, runner_id, restore_generation, status, connected_at, last_heartbeat_at) VALUES ($1, $2, $3, 'CONNECTED', $4, $4)`, runnerSessionId, runnerId, currentGeneration.generation, timestamp);
    await execute(transaction, `INSERT INTO requests (request_id, project_id, requester_user_id, status, updated_at) VALUES ($1, $2, $3, 'APPROVED', $4)`, requestId, projectId, userId, timestamp);
    await execute(transaction, `INSERT INTO contract_roots (contract_root_id, project_id, request_id, requester_user_id) VALUES ($1, $2, $3, $4)`, contractRootId, projectId, requestId, userId);
    const emptyObject = JSON.stringify({});
    const emptyArray = JSON.stringify([]);
    await execute(transaction, `INSERT INTO contract_versions (contract_version_id, project_id, contract_root_id, version_number, goal, acceptance_criteria, scope, forbidden_scope, constraints, non_goals, validation_requirements, known_risks, human_gate_conditions, evidence_refs, content_digest, created_by_user_id) VALUES ($1, $2, $3, 1, 'C0 integration fixture', $4::jsonb, $5::jsonb, $6::jsonb, $7::jsonb, $8::jsonb, $9::jsonb, $10::jsonb, $11::jsonb, $12::jsonb, 'c0-fixture-digest', $13)`, contractVersionId, projectId, contractRootId, emptyObject, emptyObject, emptyObject, emptyObject, emptyObject, emptyObject, emptyObject, emptyObject, emptyArray, userId);
    await execute(transaction, `INSERT INTO task_plans (task_plan_id, project_id, request_id, approved_contract_version_id, revision_number, status, scope, created_by_user_id, updated_at) VALUES ($1, $2, $3, $4, 1, 'READY', $5::jsonb, $6, $7)`, taskPlanId, projectId, requestId, contractVersionId, emptyObject, userId, timestamp);
    await execute(transaction, `INSERT INTO tasks (task_id, project_id, task_plan_id, title, task_kind, display_state, scope, created_by_user_id, updated_at) VALUES ($1, $2, $3, 'C0 integration task', 'IMPLEMENT', 'READY', $4::jsonb, $5, $6)`, taskId, projectId, taskPlanId, emptyObject, userId, timestamp);
    await execute(transaction, `INSERT INTO task_queue_entries (queue_entry_id, project_id, task_id, queue_sequence, status, eligible_at, enqueued_at, restore_generation) VALUES ($1, $2, $3, 1, 'QUEUED', $4, $4, $5)`, queueEntryId, projectId, taskId, timestamp, currentGeneration.generation);

    return currentGeneration.generation;
  });

  return { projectId, userId, repositoryId, restoreGeneration, runnerId, runnerSessionId, requestId, contractRootId, contractVersionId, taskPlanId, taskId, queueEntryId, projectContext: createProjectContext(projectId) };
}

async function deleteFixture(fixture: ReceiptFixture): Promise<void> {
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

function eligibility(fixture: ReceiptFixture, versions: Readonly<{ task?: number; queue?: number }> = {}): unknown {
  const taskVersion = versions.task ?? 0;
  const queueVersion = versions.queue ?? 0;
  const inputVersion = { membership: 0, permission: 0, task: taskVersion, taskGroup: null, dependencies: 0, conflictDecision: 0, map: 0, queue: queueVersion, runner: 0, runnerSession: 0, restoreGeneration: Number(fixture.restoreGeneration), binding: 0, adapter: 0, executionLimits: 0, executionSlots: 0 };
  const decision = { schemaVersion: 1, conflictDecisionId: "c0-conflict-decision", projectId: fixture.projectId, result: "NO_CONFLICT", reason: "No conflict", releaseCondition: "none", evidence: {}, conflictingTaskIds: [], targetNodeIds: [], decidedBy: fixture.userId, decidedAt: new Date("2026-09-06T00:00:00.000Z"), inputSnapshotId: "c0-snapshot", inputSnapshotHash: "c0-snapshot-hash", version: 0 };
  return {
    projectId: fixture.projectId,
    actorUserId: fixture.userId,
    inputVersion,
    task: { projectId: fixture.projectId, taskId: fixture.taskId, displayState: "READY", assigneeUserId: fixture.userId, taskGroupId: null, version: taskVersion },
    membership: { projectId: fixture.projectId, userId: fixture.userId, roleKey: "MEMBER", status: "ACTIVE", leftAt: null, version: 0 },
    permission: { projectId: fixture.projectId, roleKey: "MEMBER", operationKey: "TASK_RECEIVE", enabled: true, version: 0 },
    dependencies: [],
    taskGroup: null,
    queue: {
      projectId: fixture.projectId,
      taskId: fixture.taskId,
      status: "QUEUED",
      queueSequence: 1,
      queuePosition: 0,
      eligibleAtReached: true,
      isNext: true,
      version: queueVersion,
    },
    conflict: { eligible: true, state: "ELIGIBLE", reasonCode: "NO_CONFLICT", requiresReevaluation: false, decision, decisionResult: "NO_CONFLICT", conflictDecisionId: decision.conflictDecisionId, decisionVersion: 0, inputSnapshotId: decision.inputSnapshotId, inputSnapshotHash: decision.inputSnapshotHash, targetNodeIds: [], reason: decision.reason, releaseCondition: decision.releaseCondition },
    map: { mapVersionId: "c0-map-version", projectId: fixture.projectId, repositoryId: fixture.repositoryId, versionNumber: 1, mapKind: "CODE", status: "CURRENT", version: 0 },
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
  };
}

function input(
  fixture: ReceiptFixture,
  suffix: string,
  versions: Readonly<{ task?: number; queue?: number }> = {},
  range: unknown = [{ path: "src/c0-fixture.ts" }],
  reservationKind: "READ" | "WRITE" = "WRITE",
): ClaimReservationInput {
  return {
    projectContext: fixture.projectContext,
    actorUserId: fixture.userId,
    runnerSelectionBinding: selectionBinding(fixture, versions),
    claimId: nextId(`${suffix}-claim`),
    leaseId: nextId(`${suffix}-lease`),
    changeReservationId: nextId(`${suffix}-reservation`),
    executionId: nextId(`${suffix}-execution`),
    contractVersionId: fixture.contractVersionId,
    attemptNumber: 1,
    reservationKind,
    range,
    baseCommitSha: "c0-base-commit",
    command: {
      commandId: nextId(`${suffix}-command`),
      operationId: nextId(`${suffix}-operation`),
      commandKind: "START",
      schemaVersion: 1,
      payloadDigest: `sha256:${"c".repeat(64)}`,
      safeParameters: { taskId: fixture.taskId },
      sequence: 0,
    },
  };
}

function selectionBinding(
  fixture: ReceiptFixture,
  versions: Readonly<{ task?: number; queue?: number }> = {},
): RunnerSelectionBinding {
  const selection = selectRunnerForTaskReceipt([
    eligibility(fixture, versions) as unknown as EligibilityInput,
  ]);
  if (selection.outcome !== "SELECTED") {
    throw new Error("The integration fixture must select a Runner.");
  }
  return selection.binding;
}

async function receiptCounts(fixture: ReceiptFixture): Promise<Record<string, number>> {
  const [row] = await query<{ claims: bigint; leases: bigint; reservations: bigint; executions: bigint; outboxes: bigint }>(database(), `SELECT (SELECT count(*) FROM claims WHERE project_id = $1) AS claims, (SELECT count(*) FROM leases WHERE project_id = $1) AS leases, (SELECT count(*) FROM change_reservations WHERE project_id = $1) AS reservations, (SELECT count(*) FROM executions WHERE project_id = $1) AS executions, (SELECT count(*) FROM command_outbox WHERE project_id = $1) AS outboxes`, fixture.projectId);
  assert.ok(row);
  return { claims: Number(row.claims), leases: Number(row.leases), reservations: Number(row.reservations), executions: Number(row.executions), outboxes: Number(row.outboxes) };
}

async function assertTaskAndQueueUnchanged(fixture: ReceiptFixture): Promise<void> {
  const [task, queue] = await Promise.all([
    query<{ display_state: string; version: number }>(database(), "SELECT display_state, version FROM tasks WHERE project_id = $1 AND task_id = $2", fixture.projectId, fixture.taskId),
    query<{ status: string; version: number; dequeued_at: Date | null }>(database(), "SELECT status, version, dequeued_at FROM task_queue_entries WHERE project_id = $1 AND task_id = $2", fixture.projectId, fixture.taskId),
  ]);
  assert.deepEqual(task, [{ display_state: "READY", version: 0 }]);
  assert.equal(queue.length, 1);
  assert.equal(queue[0]?.status, "QUEUED");
  assert.equal(queue[0]?.version, 0);
  assert.equal(queue[0]?.dequeued_at, null);
}

async function insertExistingReservation(
  fixture: ReceiptFixture,
  reservationKind: "READ" | "WRITE",
  claimStatus: "ACTIVE" | "RELEASED",
): Promise<void> {
  const claimId = nextId(`${reservationKind.toLowerCase()}-reservation-claim`);
  const releasedAt = claimStatus === "RELEASED" ? new Date("2026-09-05T00:01:00.000Z") : null;
  await execute(database(), `INSERT INTO claims (claim_id, project_id, task_id, assignee_user_id, runner_id, status, restore_generation, claimed_at, released_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`, claimId, fixture.projectId, fixture.taskId, fixture.userId, fixture.runnerId, claimStatus, fixture.restoreGeneration, new Date("2026-09-05T00:00:00.000Z"), releasedAt);
  await execute(database(), `INSERT INTO change_reservations (change_reservation_id, project_id, task_id, claim_id, repository_id, reservation_kind, range, base_commit_sha, status) VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, 'c0-existing-base', 'HELD')`, nextId(`${reservationKind.toLowerCase()}-existing-reservation`), fixture.projectId, fixture.taskId, claimId, fixture.repositoryId, reservationKind, JSON.stringify([{ path: "src" }]));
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

test("C0 migration exposes active claim, lease, runner binding, and range constraints", async (t) => {
  if (prisma === undefined) {
    t.skip("Database integration requires RUN_DATABASE_INTEGRATION=1 and local awop_test.");
    return;
  }
  const rows = await prisma.$queryRaw<Array<{ indexname: string; indexdef: string }>>`SELECT indexname, indexdef FROM pg_indexes WHERE schemaname = current_schema() AND indexname IN ('claims_active_task_key', 'leases_active_task_key', 'change_reservations_active_range_key')`;
  assert.deepEqual(rows.map((row) => row.indexname).sort(), ["change_reservations_active_range_key", "claims_active_task_key", "leases_active_task_key"]);
  const rangeIndex = rows.find((row) => row.indexname === "change_reservations_active_range_key");
  assert.ok(rangeIndex);
  assert.match(rangeIndex.indexdef, /reservation_kind/iu);
  assert.match(rangeIndex.indexdef, /WRITE/u);
});

test("claimTaskInTransaction commits every receipt and workflow transition", async (t) => {
  if (prisma === undefined) { t.skip("Database integration requires RUN_DATABASE_INTEGRATION=1 and local awop_test."); return; }
  const fixture = await createFixture();
  try {
    const claimInput = input(fixture, "success");
    const result = await claimTaskInTransaction(database(), claimInput, { readEligibility: async () => eligibility(fixture), now: () => new Date("2026-09-06T00:01:00.000Z") });
    assert.equal(result.claimId, claimInput.claimId);
    assert.equal(result.leaseId, claimInput.leaseId);
    assert.equal(result.changeReservationId, claimInput.changeReservationId);
    assert.equal(result.executionId, claimInput.executionId);
    assert.equal(result.taskVersion, 1);
    assert.equal(result.queueVersion, 1);
    assert.deepEqual(await receiptCounts(fixture), { claims: 1, leases: 1, reservations: 1, executions: 1, outboxes: 1 });
    const [task, queue, claim, lease, reservation, execution] = await Promise.all([
      query<{ display_state: string; version: number }>(database(), "SELECT display_state, version FROM tasks WHERE task_id = $1", fixture.taskId),
      query<{ status: string; version: number }>(database(), "SELECT status, version FROM task_queue_entries WHERE queue_entry_id = $1", fixture.queueEntryId),
      query<{ status: string }>(database(), "SELECT status FROM claims WHERE claim_id = $1", claimInput.claimId),
      query<{ status: string; runner_id: string; runner_session_id: string }>(database(), "SELECT status, runner_id, runner_session_id FROM leases WHERE lease_id = $1", claimInput.leaseId),
      query<{ status: string; reservation_kind: string }>(database(), "SELECT status, reservation_kind FROM change_reservations WHERE change_reservation_id = $1", claimInput.changeReservationId),
      query<{ status: string; runner_id: string; runner_session_id: string }>(database(), "SELECT status, runner_id, runner_session_id FROM executions WHERE execution_id = $1", claimInput.executionId),
    ]);
    assert.deepEqual(task, [{ display_state: "IN_PROGRESS", version: 1 }]);
    assert.deepEqual(queue, [{ status: "DEQUEUED", version: 1 }]);
    assert.deepEqual(claim, [{ status: "ACTIVE" }]);
    assert.deepEqual(lease, [{ status: "HELD", runner_id: fixture.runnerId, runner_session_id: fixture.runnerSessionId }]);
    assert.deepEqual(reservation, [{ status: "HELD", reservation_kind: "WRITE" }]);
    assert.deepEqual(execution, [{ status: "STARTING", runner_id: fixture.runnerId, runner_session_id: fixture.runnerSessionId }]);
  } finally { await deleteFixture(fixture); }
});

test("expected-version conflict rolls back task, queue, and every receipt row", async (t) => {
  if (prisma === undefined) { t.skip("Database integration requires RUN_DATABASE_INTEGRATION=1 and local awop_test."); return; }
  const fixture = await createFixture();
  try {
    await assert.rejects(claimTaskInTransaction(database(), input(fixture, "stale", { task: 1 }), { readEligibility: async () => eligibility(fixture, { task: 1 }) }), (error: unknown) => error instanceof Error && "code" in error && error.code === CLAIM_RESERVATION_VERSION_CONFLICT_CODE);
    assert.deepEqual(await receiptCounts(fixture), { claims: 0, leases: 0, reservations: 0, executions: 0, outboxes: 0 });
    await assertTaskAndQueueUnchanged(fixture);
  } finally { await deleteFixture(fixture); }
});

test("a duplicate active Claim is rejected by the database and rolled back", async (t) => {
  if (prisma === undefined) { t.skip("Database integration requires RUN_DATABASE_INTEGRATION=1 and local awop_test."); return; }
  const fixture = await createFixture();
  try {
    await execute(database(), `INSERT INTO claims (claim_id, project_id, task_id, assignee_user_id, runner_id, status, restore_generation, claimed_at) VALUES ($1, $2, $3, $4, $5, 'ACTIVE', $6, $7)`, nextId("existing-claim"), fixture.projectId, fixture.taskId, fixture.userId, fixture.runnerId, fixture.restoreGeneration, new Date("2026-09-05T00:00:00.000Z"));
    await assert.rejects(claimTaskInTransaction(database(), input(fixture, "duplicate"), { readEligibility: async () => eligibility(fixture) }), (error: unknown) => error instanceof Error && "code" in error && error.code === CLAIM_RESERVATION_RESERVATION_CONFLICT_CODE);
    assert.deepEqual(await receiptCounts(fixture), { claims: 1, leases: 0, reservations: 0, executions: 0, outboxes: 0 });
    await assertTaskAndQueueUnchanged(fixture);
  } finally { await deleteFixture(fixture); }
});

test("overlapping READ reservations are both accepted", async (t) => {
  if (prisma === undefined) { t.skip("Database integration requires RUN_DATABASE_INTEGRATION=1 and local awop_test."); return; }
  const fixture = await createFixture();
  try {
    await insertExistingReservation(fixture, "READ", "RELEASED");
    const claimInput = input(fixture, "read-read", {}, [{ path: "src/c0-fixture.ts" }], "READ");
    const result = await claimTaskInTransaction(database(), claimInput, { readEligibility: async () => eligibility(fixture) });
    assert.equal(result.commandId, claimInput.command.commandId);
    assert.deepEqual(await receiptCounts(fixture), { claims: 2, leases: 1, reservations: 2, executions: 1, outboxes: 1 });
  } finally { await deleteFixture(fixture); }
});

test("an overlapping reservation is rejected when either side is WRITE", async (t) => {
  if (prisma === undefined) { t.skip("Database integration requires RUN_DATABASE_INTEGRATION=1 and local awop_test."); return; }
  for (const [existingKind, requestedKind] of [["READ", "WRITE"], ["WRITE", "READ"], ["WRITE", "WRITE"]] as const) {
    const fixture = await createFixture();
    try {
      await insertExistingReservation(fixture, existingKind, "ACTIVE");
      await assert.rejects(
        claimTaskInTransaction(database(), input(fixture, `${existingKind.toLowerCase()}-${requestedKind.toLowerCase()}`, {}, [{ path: "src/c0-fixture.ts" }], requestedKind), { readEligibility: async () => eligibility(fixture) }),
        (error: unknown) => error instanceof Error && "code" in error && error.code === CLAIM_RESERVATION_RESERVATION_CONFLICT_CODE,
      );
      assert.deepEqual(await receiptCounts(fixture), { claims: 1, leases: 0, reservations: 1, executions: 0, outboxes: 0 });
      await assertTaskAndQueueUnchanged(fixture);
    } finally { await deleteFixture(fixture); }
  }
});

test("a failed transaction leaves no receipt records", async (t) => {
  if (prisma === undefined) { t.skip("Database integration requires RUN_DATABASE_INTEGRATION=1 and local awop_test."); return; }
  await assert.rejects(database().$transaction(async (transaction) => {
    await transaction.$executeRaw`CREATE TEMP TABLE awop_c0_rollback_probe (id integer PRIMARY KEY)`;
    await transaction.$executeRaw`INSERT INTO awop_c0_rollback_probe (id) VALUES (1)`;
    throw new Error("intentional C0 rollback probe");
  }));
  await assert.rejects(database().$queryRaw`SELECT id FROM awop_c0_rollback_probe`);
});
