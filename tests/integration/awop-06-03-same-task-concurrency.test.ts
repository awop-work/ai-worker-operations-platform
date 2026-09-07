import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { PrismaClient, type Prisma } from "@prisma/client";

import { createProjectContext } from "@/src/control-server/persistence/project-context.js";
import {
  claimTaskInTransaction,
  CLAIM_RESERVATION_INELIGIBLE_CODE,
  CLAIM_RESERVATION_PERSISTENCE_CODE,
  CLAIM_RESERVATION_REPLAY_CONFLICT_CODE,
  CLAIM_RESERVATION_VERSION_CONFLICT_CODE,
  type ClaimReservationResult,
  type ClaimReservationInput,
} from "@/src/control-server/task-assignment/claim-reservation/claim-reservation-transaction.js";
import { evaluateTaskReceiptEligibilityReasons } from "@/src/control-server/task-assignment/eligibility-reasons-contract.js";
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
type Actor = Readonly<{
  userId: string;
  runnerId: string;
  runnerSessionId: string;
}>;
type Fixture = Readonly<{
  projectId: string;
  repositoryId: string;
  restoreGeneration: bigint;
  contractVersionId: string;
  taskGroupId: string;
  taskId: string;
  queueEntryId: string;
  actors: readonly [Actor, Actor];
  projectContext: ReturnType<typeof createProjectContext>;
}>;

function database(): PrismaClient {
  if (prisma === undefined) throw new Error("database integration is not enabled");
  return prisma;
}

function nextId(kind: string): string {
  fixtureSequence += 1;
  return `c0-concurrency-${process.pid}-${Date.now()}-${fixtureSequence}-${kind}`;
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
  const repositoryId = nextId("repository");
  const contractVersionId = nextId("contract-version");
  const taskId = nextId("task");
  const queueEntryId = nextId("queue");
  const actors = [0, 1].map(() => ({
    userId: nextId("user"),
    runnerId: nextId("runner"),
    runnerSessionId: nextId("session"),
  })) as [Actor, Actor];
  const requestId = nextId("request");
  const contractRootId = nextId("contract-root");
  const taskPlanId = nextId("task-plan");
  const taskGroupId = nextId("task-group");
  const timestamp = new Date("2026-09-07T00:00:00.000Z");

  const restoreGeneration = await database().$transaction(async (transaction) => {
    const currentGenerations = await query<{ generation: bigint }>(
      transaction,
      "SELECT generation FROM restore_generations WHERE is_current = TRUE",
    );
    const currentGeneration = currentGenerations[0];
    assert.ok(currentGeneration, "The test database must have a current restore generation.");

    for (const actor of actors) {
      await execute(
        transaction,
        "INSERT INTO users (user_id, github_numeric_id, github_account_name, updated_at) VALUES ($1, $2, $3, $4)",
        actor.userId,
        nextGithubId(),
        actor.userId,
        timestamp,
      );
    }
    await execute(
      transaction,
      "INSERT INTO projects (project_id, name, created_by_user_id, updated_at) VALUES ($1, $2, $3, $4)",
      projectId,
      projectId,
      actors[0].userId,
      timestamp,
    );
    for (const roleKey of ["PROJECT_ADMIN", "MEMBER", "VIEWER"]) {
      await execute(
        transaction,
        "INSERT INTO project_roles (project_id, role_key, created_at, updated_at) VALUES ($1, $2, $3, $3)",
        projectId,
        roleKey,
        timestamp,
      );
    }
    await execute(
      transaction,
      "INSERT INTO project_role_permissions (project_id, role_key, operation_key, enabled, created_at, updated_at) VALUES ($1, 'MEMBER', 'TASK_RECEIVE', TRUE, $2, $2), ($1, 'VIEWER', 'TASK_RECEIVE', FALSE, $2, $2)",
      projectId,
      timestamp,
    );
    for (const actor of actors) {
      await execute(
        transaction,
        "INSERT INTO memberships (project_id, user_id, role_key, status, joined_at, version, created_at, updated_at) VALUES ($1, $2, 'MEMBER', 'ACTIVE', $3, 0, $3, $3)",
        projectId,
        actor.userId,
        timestamp,
      );
    }
    await execute(
      transaction,
      "INSERT INTO repositories (repository_id, project_id, normalized_identifier, base_branch, status, created_by_user_id, updated_at) VALUES ($1, $2, $3, 'main', 'ACTIVE', $4, $5)",
      repositoryId,
      projectId,
      `${projectId}/repository`,
      actors[0].userId,
      timestamp,
    );
    for (const actor of actors) {
      await execute(
        transaction,
        "INSERT INTO runners (runner_id, owner_user_id, display_name, platform, status, updated_at) VALUES ($1, $2, $3, 'MACOS', 'AVAILABLE', $4)",
        actor.runnerId,
        actor.userId,
        actor.runnerId,
        timestamp,
      );
      await execute(
        transaction,
        "INSERT INTO runner_sessions (runner_session_id, runner_id, restore_generation, status, connected_at, last_heartbeat_at) VALUES ($1, $2, $3, 'CONNECTED', $4, $4)",
        actor.runnerSessionId,
        actor.runnerId,
        currentGeneration.generation,
        timestamp,
      );
    }
    await execute(
      transaction,
      "INSERT INTO requests (request_id, project_id, requester_user_id, status, updated_at) VALUES ($1, $2, $3, 'APPROVED', $4)",
      requestId,
      projectId,
      actors[0].userId,
      timestamp,
    );
    await execute(
      transaction,
      "INSERT INTO contract_roots (contract_root_id, project_id, request_id, requester_user_id) VALUES ($1, $2, $3, $4)",
      contractRootId,
      projectId,
      requestId,
      actors[0].userId,
    );
    const emptyObject = JSON.stringify({});
    const emptyArray = JSON.stringify([]);
    await execute(
      transaction,
      "INSERT INTO contract_versions (contract_version_id, project_id, contract_root_id, version_number, goal, acceptance_criteria, scope, forbidden_scope, constraints, non_goals, validation_requirements, known_risks, human_gate_conditions, evidence_refs, content_digest, created_by_user_id) VALUES ($1, $2, $3, 1, 'C0 same-task concurrency fixture', $4::jsonb, $4::jsonb, $4::jsonb, $4::jsonb, $4::jsonb, $4::jsonb, $4::jsonb, $4::jsonb, $5::jsonb, 'c0-concurrency-fixture-digest', $6)",
      contractVersionId,
      projectId,
      contractRootId,
      emptyObject,
      emptyArray,
      actors[0].userId,
    );
    await execute(
      transaction,
      "INSERT INTO task_plans (task_plan_id, project_id, request_id, approved_contract_version_id, revision_number, status, scope, created_by_user_id, updated_at) VALUES ($1, $2, $3, $4, 1, 'READY', $5::jsonb, $6, $7)",
      taskPlanId,
      projectId,
      requestId,
      contractVersionId,
      emptyObject,
      actors[0].userId,
      timestamp,
    );
    await execute(
      transaction,
      "INSERT INTO task_groups (task_group_id, project_id, task_plan_id, contract_version_id, status, created_at, updated_at) VALUES ($1, $2, $3, $4, 'READY', $5, $5)",
      taskGroupId,
      projectId,
      taskPlanId,
      contractVersionId,
      timestamp,
    );
    await execute(
      transaction,
      "INSERT INTO tasks (task_id, project_id, task_plan_id, task_group_id, title, task_kind, display_state, scope, created_by_user_id, assignee_user_id, updated_at) VALUES ($1, $2, $3, $4, 'C0 same-task concurrency task', 'IMPLEMENT', 'READY', $5::jsonb, $6, $7, $8)",
      taskId,
      projectId,
      taskPlanId,
      taskGroupId,
      emptyObject,
      actors[0].userId,
      actors[0].userId,
      timestamp,
    );
    await execute(
      transaction,
      "INSERT INTO task_queue_entries (queue_entry_id, project_id, task_id, queue_sequence, status, eligible_at, enqueued_at, restore_generation) VALUES ($1, $2, $3, 1, 'QUEUED', $4, $4, $5)",
      queueEntryId,
      projectId,
      taskId,
      timestamp,
      currentGeneration.generation,
    );

    return currentGeneration.generation;
  });

  return {
    projectId,
    repositoryId,
    restoreGeneration,
    contractVersionId,
    taskId,
    queueEntryId,
    actors,
    projectContext: createProjectContext(projectId),
    taskGroupId,
  };
}

async function deleteFixture(fixture: Fixture): Promise<void> {
  await database().$transaction(async (transaction) => {
    for (const table of ["command_outbox", "change_reservations", "executions", "leases", "claims"]) {
      await execute(transaction, `DELETE FROM ${table} WHERE project_id = $1`, fixture.projectId);
    }
    for (const table of ["task_queue_entries", "tasks", "task_groups", "task_plans", "contract_versions", "contract_roots", "requests", "repositories", "memberships", "project_role_permissions", "project_roles", "projects"]) {
      await execute(transaction, `DELETE FROM ${table} WHERE project_id = $1`, fixture.projectId);
    }
    for (const actor of fixture.actors) {
      await execute(transaction, "DELETE FROM runner_sessions WHERE runner_session_id = $1", actor.runnerSessionId);
      await execute(transaction, "DELETE FROM runners WHERE runner_id = $1", actor.runnerId);
      await execute(transaction, "DELETE FROM users WHERE user_id = $1", actor.userId);
    }
  });
}

function eligibility(fixture: Fixture, actor: Actor): unknown {
  const inputVersion = {
    membership: 0,
    permission: 0,
    task: 0,
    taskGroup: 0,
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
    conflictDecisionId: "c0-concurrency-decision",
    projectId: fixture.projectId,
    result: "NO_CONFLICT",
    reason: "No conflict",
    releaseCondition: "none",
    evidence: {},
    conflictingTaskIds: [],
    targetNodeIds: [],
    decidedBy: actor.userId,
    decidedAt: new Date("2026-09-07T00:00:00.000Z"),
    inputSnapshotId: "c0-concurrency-snapshot",
    inputSnapshotHash: "c0-concurrency-snapshot-hash",
    version: 0,
  };
  return {
    projectId: fixture.projectId,
    actorUserId: actor.userId,
    inputVersion,
    task: {
      projectId: fixture.projectId,
      taskId: fixture.taskId,
      displayState: "READY",
      assigneeUserId: actor.userId,
      taskGroupId: fixture.taskGroupId,
      version: 0,
    },
    membership: { projectId: fixture.projectId, userId: actor.userId, roleKey: "MEMBER", status: "ACTIVE", leftAt: null, version: 0 },
    permission: { projectId: fixture.projectId, roleKey: "MEMBER", operationKey: "TASK_RECEIVE", enabled: true, version: 0 },
    dependencies: [],
    taskGroup: {
      projectId: fixture.projectId,
      taskGroupId: fixture.taskGroupId,
      status: "READY",
      version: 0,
    },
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
    map: { mapVersionId: "c0-concurrency-map", projectId: fixture.projectId, repositoryId: fixture.repositoryId, versionNumber: 1, mapKind: "CODE", status: "CURRENT", version: 0 },
    repositoryId: fixture.repositoryId,
    runner: {
      runnerId: actor.runnerId,
      ownerUserId: actor.userId,
      availability: { runnerId: actor.runnerId, status: "AVAILABLE", version: 0, taskReceiptAllowed: true },
      session: { runnerId: actor.runnerId, sessionId: actor.runnerSessionId, restoreGeneration: Number(fixture.restoreGeneration), active: true, version: 0 },
      binding: { projectId: fixture.projectId, repositoryId: fixture.repositoryId, runnerId: actor.runnerId, ownerUserId: actor.userId, status: "ALLOWED", repositoryStatus: "ACTIVE", runnerStatus: "AVAILABLE", runnerBindingStatus: "ACTIVE", version: 0 },
      adapter: { projectId: fixture.projectId, repositoryId: fixture.repositoryId, runnerId: actor.runnerId, available: true, version: 0 },
      executionLimits: { allowed: true, maxConcurrentExecutions: 1, version: 0 },
      executionSlots: { capacity: 1, inUse: 0, version: 0 },
    },
    queue: { projectId: fixture.projectId, taskId: fixture.taskId, status: "QUEUED", queueSequence: 1, queuePosition: 0, eligibleAtReached: true, isNext: true, version: 0 },
  };
}

function selectionBinding(fixture: Fixture, actor: Actor): RunnerSelectionBinding {
  const selection = selectRunnerForTaskReceipt([
    eligibility(fixture, actor) as unknown as EligibilityInput,
  ]);
  if (selection.outcome !== "SELECTED") throw new Error("The integration fixture must select a Runner.");
  return selection.binding;
}

function claimInput(fixture: Fixture, actor: Actor, suffix: string): ClaimReservationInput {
  return {
    projectContext: fixture.projectContext,
    actorUserId: actor.userId,
    runnerSelectionBinding: selectionBinding(fixture, actor),
    claimId: nextId(`${suffix}-claim`),
    leaseId: nextId(`${suffix}-lease`),
    changeReservationId: nextId(`${suffix}-reservation`),
    executionId: nextId(`${suffix}-execution`),
    contractVersionId: fixture.contractVersionId,
    attemptNumber: 1,
    reservationKind: "WRITE",
    range: [{ path: `src/${suffix}.ts` }],
    baseCommitSha: "c0-concurrency-base",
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

async function receiptCounts(fixture: Fixture): Promise<Record<string, number>> {
  const [row] = await query<{ claims: bigint; leases: bigint; reservations: bigint; executions: bigint; outboxes: bigint }>(
    database(),
    "SELECT (SELECT count(*) FROM claims WHERE project_id = $1) AS claims, (SELECT count(*) FROM leases WHERE project_id = $1) AS leases, (SELECT count(*) FROM change_reservations WHERE project_id = $1) AS reservations, (SELECT count(*) FROM executions WHERE project_id = $1) AS executions, (SELECT count(*) FROM command_outbox WHERE project_id = $1) AS outboxes",
    fixture.projectId,
  );
  assert.ok(row);
  return { claims: Number(row.claims), leases: Number(row.leases), reservations: Number(row.reservations), executions: Number(row.executions), outboxes: Number(row.outboxes) };
}

async function assertNoReceiptRows(input: ClaimReservationInput): Promise<void> {
  const identifiers = [
    ["claims", "claim_id", input.claimId],
    ["leases", "lease_id", input.leaseId],
    ["change_reservations", "change_reservation_id", input.changeReservationId],
    ["executions", "execution_id", input.executionId],
    ["command_outbox", "command_id", input.command.commandId],
  ] as const;
  for (const [table, column, value] of identifiers) {
    const [row] = await query<{ count: bigint }>(database(), `SELECT count(*) AS count FROM ${table} WHERE ${column} = $1`, value);
    assert.equal(Number(row?.count), 0, `losing receipt must not create a ${table} row`);
  }
}

async function createBarrier(): Promise<string> {
  const table = `awop_c0_same_task_barrier_${process.pid}_${Date.now()}_${fixtureSequence}`;
  await execute(database(), `CREATE TABLE "${table}" (participant text PRIMARY KEY)`);
  return table;
}

async function dropBarrier(table: string): Promise<void> {
  await execute(database(), `DROP TABLE IF EXISTS "${table}"`);
}

async function arriveAtBarrier(table: string, participant: string): Promise<void> {
  await execute(database(), `INSERT INTO "${table}" (participant) VALUES ($1)`, participant);
  const deadline = Date.now() + 10_000;
  while (Date.now() < deadline) {
    const [row] = await query<{ participant_count: bigint }>(database(), `SELECT count(*) AS participant_count FROM "${table}"`);
    if (row !== undefined && Number(row.participant_count) >= 2) return;
    await new Promise<void>((resolve) => setTimeout(resolve, 5));
  }
  throw new Error("DB barrier timed out before both receipt requests arrived.");
}

function errorCode(error: unknown): unknown {
  return error instanceof Error ? Reflect.get(error, "code") : undefined;
}

type CurrentAssignmentState = Readonly<{
  assigneeUserId: string;
  taskDisplayState: EligibilityInput["task"]["displayState"];
  taskVersion: number;
  membershipRoleKey: string;
  membershipVersion: number;
  permissionEnabled: boolean;
  permissionVersion: number;
  queueStatus: EligibilityInput["queue"]["status"];
  queueVersion: number;
}>;

async function readCurrentAssignment(
  client: DatabaseClient,
  fixture: Fixture,
): Promise<CurrentAssignmentState> {
  const [[task], [membership], [permission], [queue]] = await Promise.all([
    query<{
      assignee_user_id: string | null;
      display_state: EligibilityInput["task"]["displayState"];
      version: number;
    }>(
      client,
      "SELECT assignee_user_id, display_state, version FROM tasks WHERE project_id = $1 AND task_id = $2",
      fixture.projectId,
      fixture.taskId,
    ),
    query<{ role_key: string; version: number }>(
      client,
      "SELECT role_key, version FROM memberships WHERE project_id = $1 AND user_id = $2",
      fixture.projectId,
      fixture.actors[0].userId,
    ),
    query<{ enabled: boolean; version: number }>(
      client,
      "SELECT permissions.enabled, permissions.version FROM project_role_permissions AS permissions INNER JOIN memberships AS membership ON membership.project_id = permissions.project_id AND membership.role_key = permissions.role_key WHERE permissions.project_id = $1 AND membership.user_id = $2 AND permissions.operation_key = 'TASK_RECEIVE'",
      fixture.projectId,
      fixture.actors[0].userId,
    ),
    query<{
      status: EligibilityInput["queue"]["status"];
      version: number;
    }>(
      client,
      "SELECT status, version FROM task_queue_entries WHERE project_id = $1 AND task_id = $2",
      fixture.projectId,
      fixture.taskId,
    ),
  ]);
  assert.ok(task);
  assert.ok(task.assignee_user_id);
  assert.ok(membership);
  assert.ok(permission);
  assert.ok(queue);
  return {
    assigneeUserId: task.assignee_user_id,
    taskDisplayState: task.display_state,
    taskVersion: task.version,
    membershipRoleKey: membership.role_key,
    membershipVersion: membership.version,
    permissionEnabled: permission.enabled,
    permissionVersion: permission.version,
    queueStatus: queue.status,
    queueVersion: queue.version,
  };
}

async function readEligibilityFromCurrentAssignment(
  client: DatabaseClient,
  fixture: Fixture,
  actor: Actor,
): Promise<EligibilityInput> {
  const current = await readCurrentAssignment(client, fixture);
  const base = eligibility(fixture, actor) as EligibilityInput;
  return {
    ...base,
    inputVersion: {
      ...base.inputVersion,
      membership: current.membershipVersion,
      permission: current.permissionVersion,
      task: current.taskVersion,
      queue: current.queueVersion,
      taskGroup: 0,
    },
    task: {
      ...base.task,
      displayState: current.taskDisplayState,
      assigneeUserId: current.assigneeUserId,
      taskGroupId: fixture.taskGroupId,
      version: current.taskVersion,
    },
    taskGroup: {
      projectId: base.projectId,
      taskGroupId: fixture.taskGroupId,
      status: "READY",
      version: 0,
    },
    membership: {
      ...base.membership,
      roleKey: current.membershipRoleKey as "MEMBER" | "PROJECT_ADMIN" | "VIEWER",
      version: current.membershipVersion,
    },
    permission: {
      ...base.permission,
      roleKey: current.membershipRoleKey as "MEMBER" | "PROJECT_ADMIN" | "VIEWER",
      enabled: current.permissionEnabled,
      version: current.permissionVersion,
    },
    queue: {
      ...base.queue,
      status: current.queueStatus,
      version: current.queueVersion,
    },
  };
}

async function changeAssignmentAndRoleAfterTransactionStarts(
  fixture: Fixture,
  barrier: string,
): Promise<void> {
  await arriveAtBarrier(barrier, "assignment-admin");
  await database().$transaction(async (transaction) => {
    await execute(
      transaction,
      "UPDATE tasks SET assignee_user_id = $1 WHERE project_id = $2 AND task_id = $3",
      fixture.actors[1].userId,
      fixture.projectId,
      fixture.taskId,
    );
    await execute(
      transaction,
      "UPDATE memberships SET role_key = 'VIEWER', version = version + 1 WHERE project_id = $1 AND user_id = $2",
      fixture.projectId,
      fixture.actors[0].userId,
    );
    await execute(
      transaction,
      "UPDATE project_role_permissions SET enabled = FALSE, version = version + 1 WHERE project_id = $1 AND role_key = 'VIEWER' AND operation_key = 'TASK_RECEIVE'",
      fixture.projectId,
    );
  });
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

test("a DB barrier lets two users receive one task concurrently, leaving one complete receipt", async (t) => {
  if (prisma === undefined) {
    t.skip("Database integration requires RUN_DATABASE_INTEGRATION=1 and local awop_test.");
    return;
  }
  const fixture = await createFixture();
  let barrier: string | undefined;
  try {
    barrier = await createBarrier();
    const inputs = fixture.actors.map((actor, index) => claimInput(fixture, actor, `concurrent-${index}`)) as [ClaimReservationInput, ClaimReservationInput];
    const outcomes = await Promise.allSettled(
      fixture.actors.map(async (actor, index) => {
        await arriveAtBarrier(barrier as string, actor.userId);
        return claimTaskInTransaction(database(), inputs[index], { readEligibility: async () => eligibility(fixture, actor), now: () => new Date("2026-09-07T00:01:00.000Z") });
      }),
    );
    const successes = outcomes.filter((outcome): outcome is PromiseFulfilledResult<ClaimReservationResult> => outcome.status === "fulfilled");
    const failures = outcomes.filter((outcome): outcome is PromiseRejectedResult => outcome.status === "rejected");
    assert.equal(successes.length, 1);
    assert.equal(failures.length, 1);
    assert.equal(errorCode(failures[0]?.reason), CLAIM_RESERVATION_VERSION_CONFLICT_CODE);
    assert.deepEqual(await receiptCounts(fixture), { claims: 1, leases: 1, reservations: 1, executions: 1, outboxes: 1 });
    const [claim, task, queue] = await Promise.all([
      query<{ assignee_user_id: string; status: string }>(database(), "SELECT assignee_user_id, status FROM claims WHERE project_id = $1 AND task_id = $2", fixture.projectId, fixture.taskId),
      query<{ display_state: string; version: number }>(database(), "SELECT display_state, version FROM tasks WHERE project_id = $1 AND task_id = $2", fixture.projectId, fixture.taskId),
      query<{ status: string; version: number }>(database(), "SELECT status, version FROM task_queue_entries WHERE project_id = $1 AND task_id = $2", fixture.projectId, fixture.taskId),
    ]);
    assert.equal(claim.length, 1);
    assert.ok(fixture.actors.some((actor) => actor.userId === claim[0]?.assignee_user_id));
    assert.deepEqual(task, [{ display_state: "IN_PROGRESS", version: 1 }]);
    assert.deepEqual(queue, [{ status: "DEQUEUED", version: 1 }]);
  } finally {
    if (barrier !== undefined) await dropBarrier(barrier);
    await deleteFixture(fixture);
  }
});

test("replaying one operation ID keeps one receipt set and one outbox row", async (t) => {
  if (prisma === undefined) {
    t.skip("Database integration requires RUN_DATABASE_INTEGRATION=1 and local awop_test.");
    return;
  }
  const fixture = await createFixture();
  try {
    const input = claimInput(fixture, fixture.actors[0], "replay");
    let eligibilityCalls = 0;
    const options = {
      readEligibility: async () => {
        eligibilityCalls += 1;
        return eligibility(fixture, fixture.actors[0]);
      },
      now: () => new Date("2026-09-07T00:02:00.000Z"),
    };
    const result = await claimTaskInTransaction(database(), input, options);
    assert.equal(result.operationId, input.command.operationId);
    assert.deepEqual(await receiptCounts(fixture), { claims: 1, leases: 1, reservations: 1, executions: 1, outboxes: 1 });
    const snapshots = await query<{
      expected_task_version: number;
      expected_queue_version: number;
      result_task_version: number;
      result_queue_version: number;
      result_lease_expires_at: Date;
      safe_parameters: unknown;
    }>(
      database(),
      "SELECT expected_task_version, expected_queue_version, result_task_version, result_queue_version, result_lease_expires_at, safe_parameters FROM command_outbox WHERE project_id = $1",
      fixture.projectId,
    );
    assert.deepEqual(snapshots, [{
      expected_task_version: 0,
      expected_queue_version: 0,
      result_task_version: 1,
      result_queue_version: 1,
      result_lease_expires_at: new Date("2026-09-07T00:03:00.000Z"),
      safe_parameters: { taskId: fixture.taskId },
    }]);

    const replay = await claimTaskInTransaction(database(), input, options);
    assert.deepEqual(replay, result);
    assert.equal(eligibilityCalls, 1);
    assert.deepEqual(await receiptCounts(fixture), { claims: 1, leases: 1, reservations: 1, executions: 1, outboxes: 1 });
    const rows = await query<{ operation_id: string; execution_id: string }>(database(), "SELECT operation_id, execution_id FROM command_outbox WHERE project_id = $1", fixture.projectId);
    assert.deepEqual(rows, [{ operation_id: result.operationId, execution_id: result.executionId }]);

    await assert.rejects(
      claimTaskInTransaction(database(), {
        ...input,
        command: { ...input.command, payloadDigest: `sha256:${"a".repeat(64)}` },
      }, options),
      (error: unknown) => errorCode(error) === CLAIM_RESERVATION_REPLAY_CONFLICT_CODE,
    );
    await assert.rejects(
      claimTaskInTransaction(database(), { ...input, executionId: `${input.executionId}-different` }, options),
      (error: unknown) => errorCode(error) === CLAIM_RESERVATION_REPLAY_CONFLICT_CODE,
    );
    const binding = input.runnerSelectionBinding as RunnerSelectionBinding;
    const changedExpectedVersion: ClaimReservationInput = {
      ...input,
      runnerSelectionBinding: {
        ...binding,
        inputVersion: {
          ...binding.inputVersion,
          task: binding.inputVersion.task + 1,
        },
      },
    };
    await assert.rejects(
      claimTaskInTransaction(database(), changedExpectedVersion, options),
      (error: unknown) => errorCode(error) === CLAIM_RESERVATION_REPLAY_CONFLICT_CODE,
    );
    assert.equal(eligibilityCalls, 1);
  } finally {
    await deleteFixture(fixture);
  }
});

test("a same-operation retry that preflights ABSENT replays after the first receipt commits", async (t) => {
  if (prisma === undefined) {
    t.skip("Database integration requires RUN_DATABASE_INTEGRATION=1 and local awop_test.");
    return;
  }
  const fixture = await createFixture();
  let barrier: string | undefined;
  let releaseRetryEligibility: (() => void) | undefined;
  try {
    barrier = await createBarrier();
    const input = claimInput(fixture, fixture.actors[0], "same-operation-race");
    const retryEligibilityReleased = new Promise<void>((resolve) => {
      releaseRetryEligibility = resolve;
    });
    let retryEligibilityCalls = 0;
    const retry = claimTaskInTransaction(database(), input, {
      readEligibility: async (transaction: Prisma.TransactionClient) => {
        retryEligibilityCalls += 1;
        const current = await readEligibilityFromCurrentAssignment(transaction, fixture, fixture.actors[0]);
        if (retryEligibilityCalls === 1) {
          await arriveAtBarrier(barrier as string, "same-operation-retry");
          await retryEligibilityReleased;
        }
        return current;
      },
      now: () => new Date("2026-09-07T00:04:00.000Z"),
    });

    await arriveAtBarrier(barrier, "same-operation-harness");
    const first = claimTaskInTransaction(database(), input, {
      readEligibility: (transaction: Prisma.TransactionClient) =>
        readEligibilityFromCurrentAssignment(transaction, fixture, fixture.actors[0]),
      now: () => new Date("2026-09-07T00:04:00.000Z"),
    });
    const firstResult = await first;
    releaseRetryEligibility?.();
    const retryResult = await retry;

    assert.deepEqual(retryResult, firstResult);
    assert.equal(retryEligibilityCalls, 1);
    assert.deepEqual(await receiptCounts(fixture), { claims: 1, leases: 1, reservations: 1, executions: 1, outboxes: 1 });
    const [task, queue] = await Promise.all([
      query<{ display_state: string; version: number }>(database(), "SELECT display_state, version FROM tasks WHERE project_id = $1 AND task_id = $2", fixture.projectId, fixture.taskId),
      query<{ status: string; version: number }>(database(), "SELECT status, version FROM task_queue_entries WHERE project_id = $1 AND task_id = $2", fixture.projectId, fixture.taskId),
    ]);
    assert.deepEqual(task, [{ display_state: "IN_PROGRESS", version: 1 }]);
    assert.deepEqual(queue, [{ status: "DEQUEUED", version: 1 }]);
  } finally {
    releaseRetryEligibility?.();
    if (barrier !== undefined) await dropBarrier(barrier);
    await deleteFixture(fixture);
  }
});

test("a concurrent same-operation payload change returns replay conflict after the first receipt commits", async (t) => {
  if (prisma === undefined) {
    t.skip("Database integration requires RUN_DATABASE_INTEGRATION=1 and local awop_test.");
    return;
  }
  const fixture = await createFixture();
  let barrier: string | undefined;
  let releaseRetryEligibility: (() => void) | undefined;
  try {
    barrier = await createBarrier();
    const firstInput = claimInput(fixture, fixture.actors[0], "same-operation-conflict");
    const retryInput: ClaimReservationInput = {
      ...firstInput,
      command: {
        ...firstInput.command,
        payloadDigest: `sha256:${"a".repeat(64)}`,
      },
    };
    const retryEligibilityReleased = new Promise<void>((resolve) => {
      releaseRetryEligibility = resolve;
    });
    let retryEligibilityCalls = 0;
    const retry = claimTaskInTransaction(database(), retryInput, {
      readEligibility: async (transaction: Prisma.TransactionClient) => {
        retryEligibilityCalls += 1;
        const current = await readEligibilityFromCurrentAssignment(transaction, fixture, fixture.actors[0]);
        if (retryEligibilityCalls === 1) {
          await arriveAtBarrier(barrier as string, "same-operation-conflict-retry");
          await retryEligibilityReleased;
        }
        return current;
      },
      now: () => new Date("2026-09-07T00:05:00.000Z"),
    });

    await arriveAtBarrier(barrier, "same-operation-conflict-harness");
    const first = claimTaskInTransaction(database(), firstInput, {
      readEligibility: (transaction: Prisma.TransactionClient) =>
        readEligibilityFromCurrentAssignment(transaction, fixture, fixture.actors[0]),
      now: () => new Date("2026-09-07T00:05:00.000Z"),
    });
    await first;
    releaseRetryEligibility?.();

    await assert.rejects(
      retry,
      (error: unknown) => errorCode(error) === CLAIM_RESERVATION_REPLAY_CONFLICT_CODE,
    );
    assert.equal(retryEligibilityCalls, 1);
    assert.deepEqual(await receiptCounts(fixture), { claims: 1, leases: 1, reservations: 1, executions: 1, outboxes: 1 });
  } finally {
    releaseRetryEligibility?.();
    if (barrier !== undefined) await dropBarrier(barrier);
    await deleteFixture(fixture);
  }
});

test("a committed receipt is replayed after the response is lost", async (t) => {
  if (prisma === undefined) {
    t.skip("Database integration requires RUN_DATABASE_INTEGRATION=1 and local awop_test.");
    return;
  }
  const fixture = await createFixture();
  try {
    const input = claimInput(fixture, fixture.actors[0], "commit-response-loss");
    let loseResponse = true;
    let committedResult: ClaimReservationResult | undefined;
    const responseLossClient = {
      $transaction: async (callback: (transaction: Prisma.TransactionClient) => Promise<unknown>) => {
        const result = await database().$transaction(callback, { isolationLevel: "Serializable" });
        if (loseResponse) {
          loseResponse = false;
          committedResult = result as ClaimReservationResult;
          throw new Error("synthetic committed response loss");
        }
        return result;
      },
    } as unknown as PrismaClient;
    let eligibilityCalls = 0;
    const options = {
      readEligibility: async () => {
        eligibilityCalls += 1;
        return eligibility(fixture, fixture.actors[0]);
      },
      now: () => new Date("2026-09-07T00:03:00.000Z"),
    };

    await assert.rejects(
      claimTaskInTransaction(responseLossClient, input, options),
      (error: unknown) => errorCode(error) === CLAIM_RESERVATION_PERSISTENCE_CODE,
    );
    assert.ok(committedResult);
    assert.deepEqual(await receiptCounts(fixture), { claims: 1, leases: 1, reservations: 1, executions: 1, outboxes: 1 });
    const laterLeaseExpiry = new Date("2026-09-07T01:03:00.000Z");
    await execute(
      database(),
      "UPDATE tasks SET version = version + 1 WHERE project_id = $1 AND task_id = $2",
      fixture.projectId,
      fixture.taskId,
    );
    await execute(
      database(),
      "UPDATE task_queue_entries SET version = version + 1 WHERE project_id = $1 AND task_id = $2",
      fixture.projectId,
      fixture.taskId,
    );
    await execute(
      database(),
      "UPDATE leases SET expires_at = $3, renewed_at = $3, version = version + 1 WHERE project_id = $1 AND lease_id = $2",
      fixture.projectId,
      input.leaseId,
      laterLeaseExpiry,
    );

    const replay = await claimTaskInTransaction(responseLossClient, input, options);
    assert.deepEqual(replay, committedResult);
    assert.equal(eligibilityCalls, 1);
    assert.deepEqual(await receiptCounts(fixture), { claims: 1, leases: 1, reservations: 1, executions: 1, outboxes: 1 });
    const [versions, lease] = await Promise.all([
      query<{ task_version: number; queue_version: number }>(
        database(),
        "SELECT (SELECT version FROM tasks WHERE project_id = $1 AND task_id = $2) AS task_version, (SELECT version FROM task_queue_entries WHERE project_id = $1 AND task_id = $2) AS queue_version",
        fixture.projectId,
        fixture.taskId,
      ),
      query<{ expires_at: Date }>(
        database(),
        "SELECT expires_at FROM leases WHERE project_id = $1 AND lease_id = $2",
        fixture.projectId,
        input.leaseId,
      ),
    ]);
    assert.deepEqual(versions[0], { task_version: 2, queue_version: 2 });
    assert.deepEqual(lease, [{ expires_at: laterLeaseExpiry }]);
  } finally {
    await deleteFixture(fixture);
  }
});

test("only raw-query serialization and deadlock SQLSTATEs become version conflicts", async (t) => {
  if (prisma === undefined) {
    t.skip("Database integration requires RUN_DATABASE_INTEGRATION=1 and local awop_test.");
    return;
  }
  const fixture = await createFixture();
  try {
    const cases = [
      { label: "P2034", error: { code: "P2034" }, expected: CLAIM_RESERVATION_VERSION_CONFLICT_CODE, attempts: 3 },
      { label: "serialization failure", error: { code: "P2010", meta: { code: "40001" } }, expected: CLAIM_RESERVATION_VERSION_CONFLICT_CODE, attempts: 3 },
      { label: "deadlock", error: { code: "P2010", meta: { code: "40P01" } }, expected: CLAIM_RESERVATION_VERSION_CONFLICT_CODE, attempts: 3 },
      { label: "constraint failure", error: { code: "P2010", meta: { code: "23505" } }, expected: CLAIM_RESERVATION_PERSISTENCE_CODE, attempts: 1 },
    ] as const;

    for (const [index, testCase] of cases.entries()) {
      let transactionCalls = 0;
      const client = {
        $transaction: async (callback: (transaction: unknown) => Promise<unknown>) => {
          transactionCalls += 1;
          return callback({
            $queryRaw: async () => {
              throw testCase.error;
            },
          });
        },
      } as unknown as PrismaClient;

      await assert.rejects(
        () => claimTaskInTransaction(client, claimInput(fixture, fixture.actors[0], `error-${index}`), { readEligibility: async () => eligibility(fixture, fixture.actors[0]) }),
        (error: unknown) => errorCode(error) === testCase.expected,
        `${testCase.label} must map to the expected claim error`,
      );
      assert.equal(transactionCalls, testCase.attempts, `${testCase.label} retry count`);
    }
  } finally {
    await deleteFixture(fixture);
  }
});

test("a failed concurrent receipt does not leave lease, reservation, execution, or outbox rows", async (t) => {
  if (prisma === undefined) {
    t.skip("Database integration requires RUN_DATABASE_INTEGRATION=1 and local awop_test.");
    return;
  }
  const fixture = await createFixture();
  let barrier: string | undefined;
  try {
    barrier = await createBarrier();
    const winnerInput = claimInput(fixture, fixture.actors[0], "rollback-winner");
    const loserInput = claimInput(fixture, fixture.actors[1], "rollback-loser");
    const outcomes = await Promise.allSettled(
      [fixture.actors[0], fixture.actors[1]].map(async (actor, index) => {
        await arriveAtBarrier(barrier as string, `rollback-${actor.userId}`);
        const input = index === 0 ? winnerInput : loserInput;
        return claimTaskInTransaction(database(), input, { readEligibility: async () => eligibility(fixture, actor) });
      }),
    );
    assert.equal(outcomes.filter((outcome) => outcome.status === "fulfilled").length, 1);
    assert.equal(outcomes.filter((outcome) => outcome.status === "rejected").length, 1);
    assert.deepEqual(await receiptCounts(fixture), { claims: 1, leases: 1, reservations: 1, executions: 1, outboxes: 1 });
    const loserIndex = outcomes.findIndex((outcome) => outcome.status === "rejected");
    const loser = outcomes.find((outcome): outcome is PromiseRejectedResult => outcome.status === "rejected");
    assert.ok(loser);
    assert.equal(errorCode(loser?.reason), CLAIM_RESERVATION_VERSION_CONFLICT_CODE);
    await assertNoReceiptRows(loserIndex === 0 ? winnerInput : loserInput);
  } finally {
    if (barrier !== undefined) await dropBarrier(barrier);
    await deleteFixture(fixture);
  }
});

test("a receipt transaction rechecks a post-start assignment and role change and exposes the latest assignee to the loser", async (t) => {
  if (prisma === undefined) {
    t.skip("Database integration requires RUN_DATABASE_INTEGRATION=1 and local awop_test.");
    return;
  }
  const fixture = await createFixture();
  let barrier: string | undefined;
  try {
    barrier = await createBarrier();
    const mutation = changeAssignmentAndRoleAfterTransactionStarts(fixture, barrier);
    const receiptClient = {
      $queryRaw: (queryText: Prisma.Sql) => database().$queryRaw(queryText),
      $transaction: async (
        callback: (transaction: Prisma.TransactionClient) => Promise<unknown>,
        options?: {
          maxWait?: number;
          timeout?: number;
          isolationLevel?: Prisma.TransactionIsolationLevel;
        },
      ) => database().$transaction(async (transaction) => {
        // Open the receipt transaction before the mutation starts. Wait for the
        // Task assignee update to commit before invoking the callback, whose
        // durable replay recheck precedes the Eligibility reconstruction.
        await arriveAtBarrier(barrier as string, "receipt-transaction");
        await mutation;
        return callback(transaction);
      }, options),
    } as unknown as PrismaClient;
    let observedEligibility: EligibilityInput | undefined;
    const receipt = claimTaskInTransaction(
      receiptClient,
      claimInput(fixture, fixture.actors[0], "post-start-change"),
      {
        readEligibility: async (transaction) => {
          observedEligibility = await readEligibilityFromCurrentAssignment(
            transaction,
            fixture,
            fixture.actors[0],
          );
          return observedEligibility;
        },
      },
    );
    const [receiptOutcome] = await Promise.allSettled([receipt, mutation]);
    assert.equal(receiptOutcome?.status, "rejected");
    assert.equal(errorCode(receiptOutcome?.reason), CLAIM_RESERVATION_INELIGIBLE_CODE);
    assert.ok(observedEligibility);

    const latestAssignment = await readCurrentAssignment(database(), fixture);
    const eligibilityResponse = evaluateTaskReceiptEligibilityReasons(observedEligibility);
    const apiResponse = {
      status: "REJECTED" as const,
      reasonCode: eligibilityResponse.reasons[0]?.code,
      reason: eligibilityResponse.reasons[0]?.reason,
      latestAssigneeUserId: latestAssignment.assigneeUserId,
    };
    assert.deepEqual(apiResponse, {
      status: "REJECTED",
      reasonCode: "ASSIGNEE_MISMATCH",
      reason: "The requested actor is not the explicit Task Assignee.",
      latestAssigneeUserId: fixture.actors[1].userId,
    });
    assert.deepEqual(
      eligibilityResponse.reasons.map((reason) => reason.code),
      ["ASSIGNEE_MISMATCH", "PERMISSION_DISABLED"],
    );
    assert.deepEqual(await receiptCounts(fixture), { claims: 0, leases: 0, reservations: 0, executions: 0, outboxes: 0 });
  } finally {
    if (barrier !== undefined) await dropBarrier(barrier);
    await deleteFixture(fixture);
  }
});
