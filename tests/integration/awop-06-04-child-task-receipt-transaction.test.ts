import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { PrismaClient, type Prisma } from "@prisma/client";

import { createProjectContext } from "@/src/control-server/persistence/project-context.js";
import {
  CLAIM_RESERVATION_INELIGIBLE_CODE,
  CLAIM_RESERVATION_PERSISTENCE_CODE,
  CLAIM_RESERVATION_REPLAY_CONFLICT_CODE,
  CLAIM_RESERVATION_RESERVATION_CONFLICT_CODE,
  CLAIM_RESERVATION_VERSION_CONFLICT_CODE,
  type ClaimReservationInput,
} from "@/src/control-server/task-assignment/claim-reservation/claim-reservation-transaction.js";
import {
  CHILD_TASK_RECEIPT_INVALID_INPUT_CODE,
  receiveTaskGroupChildrenInTransaction,
  type TaskGroupReceiptOptions,
} from "@/src/control-server/task-assignment/task-group/child-task-receipt-transaction.js";
import {
  selectRunnerForTaskReceipt,
  type RunnerSelectionBinding,
} from "@/src/control-server/task-assignment/runner-selection/runner-selection.js";
import type { EligibilityInput } from "@/src/control-server/task-assignment/eligibility-input-predicate.js";
import { parseTaskId } from "@/src/awop-protocol/contracts";

const enabled = process.env.RUN_DATABASE_INTEGRATION === "1";
const databaseUrl = process.env.TEST_DATABASE_URL?.trim();
const localHosts = new Set(["localhost", "127.0.0.1", "::1"]);

let prisma: PrismaClient | undefined;
let fixtureSequence = 0;

type DatabaseClient = PrismaClient | Prisma.TransactionClient;
type QueryRow = Record<string, unknown>;

type ChildFixture = Readonly<{
  taskId: string;
  queueEntryId: string;
  userId: string;
  runnerId: string;
  runnerSessionId: string;
}>;

type GroupFixture = Readonly<{
  projectId: string;
  taskGroupId: string;
  repositoryId: string;
  restoreGeneration: bigint;
  contractVersionId: string;
  projectContext: ReturnType<typeof createProjectContext>;
  children: readonly [ChildFixture, ChildFixture];
}>;

function database(): PrismaClient {
  if (prisma === undefined) throw new Error("database integration is not enabled");
  return prisma;
}

function nextId(kind: string): string {
  fixtureSequence += 1;
  return `c04-${process.pid}-${Date.now()}-${fixtureSequence}-${kind}`;
}

function nextGithubId(): bigint {
  fixtureSequence += 1;
  return BigInt(Date.now()) * 1000n + BigInt(process.pid % 1000) + BigInt(fixtureSequence);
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

async function createFixture(): Promise<GroupFixture> {
  const projectId = nextId("project");
  const taskGroupId = nextId("task-group");
  const repositoryId = nextId("repository");
  const requestId = nextId("request");
  const contractRootId = nextId("contract-root");
  const contractVersionId = nextId("contract-version");
  const taskPlanId = nextId("task-plan");
  const userIds = [nextId("user-a"), nextId("user-b")];
  const runnerIds = [nextId("runner-a"), nextId("runner-b")];
  const runnerSessionIds = [nextId("session-a"), nextId("session-b")];
  const taskIds = [nextId("task-a"), nextId("task-b")];
  const queueEntryIds = [nextId("queue-a"), nextId("queue-b")];
  const timestamp = new Date("2026-09-07T00:00:00.000Z");

  const restoreGeneration = await database().$transaction(async (transaction) => {
    const currentGenerations = await query<{ generation: bigint }>(
      transaction,
      "SELECT generation FROM restore_generations WHERE is_current = TRUE",
    );
    const currentGeneration = currentGenerations[0];
    assert.ok(currentGeneration, "The test database must have a current restore generation.");

    for (const [index, userId] of userIds.entries()) {
      await execute(
        transaction,
        "INSERT INTO users (user_id, github_numeric_id, github_account_name, updated_at) VALUES ($1, $2, $3, $4)",
        userId,
        nextGithubId(),
        userId,
        timestamp,
      );
      await execute(
        transaction,
        "INSERT INTO runners (runner_id, owner_user_id, display_name, platform, status, updated_at) VALUES ($1, $2, $3, 'MACOS', 'AVAILABLE', $4)",
        runnerIds[index],
        userId,
        runnerIds[index],
        timestamp,
      );
      await execute(
        transaction,
        "INSERT INTO runner_sessions (runner_session_id, runner_id, restore_generation, status, connected_at, last_heartbeat_at) VALUES ($1, $2, $3, 'CONNECTED', $4, $4)",
        runnerSessionIds[index],
        runnerIds[index],
        currentGeneration.generation,
        timestamp,
      );
    }

    await execute(
      transaction,
      "INSERT INTO projects (project_id, name, created_by_user_id, updated_at) VALUES ($1, $2, $3, $4)",
      projectId,
      projectId,
      userIds[0],
      timestamp,
    );
    await execute(
      transaction,
      "INSERT INTO project_roles (project_id, role_key, updated_at) VALUES ($1, 'MEMBER', $2)",
      projectId,
      timestamp,
    );
    for (const userId of userIds) {
      await execute(
        transaction,
        "INSERT INTO memberships (project_id, user_id, role_key, status, joined_at, updated_at) VALUES ($1, $2, 'MEMBER', 'ACTIVE', $3, $3)",
        projectId,
        userId,
        timestamp,
      );
    }
    await execute(
      transaction,
      "INSERT INTO repositories (repository_id, project_id, normalized_identifier, base_branch, status, created_by_user_id, updated_at) VALUES ($1, $2, $3, 'main', 'ACTIVE', $4, $5)",
      repositoryId,
      projectId,
      `${projectId}/repository`,
      userIds[0],
      timestamp,
    );
    await execute(
      transaction,
      "INSERT INTO requests (request_id, project_id, requester_user_id, status, updated_at) VALUES ($1, $2, $3, 'APPROVED', $4)",
      requestId,
      projectId,
      userIds[0],
      timestamp,
    );
    await execute(
      transaction,
      "INSERT INTO contract_roots (contract_root_id, project_id, request_id, requester_user_id) VALUES ($1, $2, $3, $4)",
      contractRootId,
      projectId,
      requestId,
      userIds[0],
    );

    const emptyObject = JSON.stringify({});
    const emptyArray = JSON.stringify([]);
    await execute(
      transaction,
      "INSERT INTO contract_versions (contract_version_id, project_id, contract_root_id, version_number, goal, acceptance_criteria, scope, forbidden_scope, constraints, non_goals, validation_requirements, known_risks, human_gate_conditions, evidence_refs, content_digest, created_by_user_id) VALUES ($1, $2, $3, 1, 'C0 group integration fixture', $4::jsonb, $4::jsonb, $4::jsonb, $4::jsonb, $4::jsonb, $4::jsonb, $4::jsonb, $4::jsonb, $5::jsonb, 'c04-fixture-digest', $6)",
      contractVersionId,
      projectId,
      contractRootId,
      emptyObject,
      emptyArray,
      userIds[0],
    );
    await execute(
      transaction,
      "INSERT INTO task_plans (task_plan_id, project_id, request_id, approved_contract_version_id, revision_number, status, scope, created_by_user_id, updated_at) VALUES ($1, $2, $3, $4, 1, 'READY', $5::jsonb, $6, $7)",
      taskPlanId,
      projectId,
      requestId,
      contractVersionId,
      emptyObject,
      userIds[0],
      timestamp,
    );
    await execute(
      transaction,
      "INSERT INTO task_groups (task_group_id, project_id, task_plan_id, contract_version_id, status, updated_at) VALUES ($1, $2, $3, $4, 'READY', $5)",
      taskGroupId,
      projectId,
      taskPlanId,
      contractVersionId,
      timestamp,
    );

    for (const [index, taskId] of taskIds.entries()) {
      await execute(
        transaction,
        "INSERT INTO tasks (task_id, project_id, task_plan_id, task_group_id, title, task_kind, display_state, scope, created_by_user_id, assignee_user_id, updated_at) VALUES ($1, $2, $3, $4, $5, 'IMPLEMENT', 'READY', $6::jsonb, $7, $8, $9)",
        taskId,
        projectId,
        taskPlanId,
        taskGroupId,
        `C0 child ${index + 1}`,
        emptyObject,
        userIds[0],
        userIds[index],
        timestamp,
      );
      await execute(
        transaction,
        "INSERT INTO task_queue_entries (queue_entry_id, project_id, task_id, queue_sequence, status, eligible_at, enqueued_at, restore_generation) VALUES ($1, $2, $3, $4, 'QUEUED', $5, $5, $6)",
        queueEntryIds[index],
        projectId,
        taskId,
        index + 1,
        timestamp,
        currentGeneration.generation,
      );
    }

    return currentGeneration.generation;
  });

  return {
    projectId,
    taskGroupId,
    repositoryId,
    restoreGeneration,
    contractVersionId,
    projectContext: createProjectContext(projectId),
    children: [
      {
        taskId: taskIds[0]!,
        queueEntryId: queueEntryIds[0]!,
        userId: userIds[0]!,
        runnerId: runnerIds[0]!,
        runnerSessionId: runnerSessionIds[0]!,
      },
      {
        taskId: taskIds[1]!,
        queueEntryId: queueEntryIds[1]!,
        userId: userIds[1]!,
        runnerId: runnerIds[1]!,
        runnerSessionId: runnerSessionIds[1]!,
      },
    ],
  };
}

async function deleteFixture(fixture: GroupFixture): Promise<void> {
  await database().$transaction(async (transaction) => {
    for (const table of [
      "command_outbox",
      "change_reservations",
      "executions",
      "leases",
      "claims",
    ]) {
      await execute(transaction, `DELETE FROM ${table} WHERE project_id = $1`, fixture.projectId);
    }
    for (const table of ["task_queue_entries", "tasks"]) {
      await execute(transaction, `DELETE FROM ${table} WHERE project_id = $1`, fixture.projectId);
    }
    await execute(
      transaction,
      "DELETE FROM memberships WHERE project_id = $1",
      fixture.projectId,
    );
    await execute(
      transaction,
      "DELETE FROM project_roles WHERE project_id = $1",
      fixture.projectId,
    );
    await execute(
      transaction,
      "DELETE FROM task_groups WHERE project_id = $1",
      fixture.projectId,
    );
    for (const table of [
      "task_plans",
      "contract_versions",
      "contract_roots",
      "requests",
      "repositories",
      "projects",
    ]) {
      await execute(transaction, `DELETE FROM ${table} WHERE project_id = $1`, fixture.projectId);
    }
    for (const child of fixture.children) {
      await execute(
        transaction,
        "DELETE FROM runner_sessions WHERE runner_session_id = $1",
        child.runnerSessionId,
      );
      await execute(
        transaction,
        "DELETE FROM runners WHERE runner_id = $1",
        child.runnerId,
      );
      await execute(transaction, "DELETE FROM users WHERE user_id = $1", child.userId);
    }
  });
}

function eligibility(fixture: GroupFixture, child: ChildFixture): unknown {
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
    conflictDecisionId: `c04-decision-${child.taskId}`,
    projectId: fixture.projectId,
    result: "NO_CONFLICT",
    reason: "No conflict",
    releaseCondition: "none",
    evidence: {},
    conflictingTaskIds: [],
    targetNodeIds: [],
    decidedBy: child.userId,
    decidedAt: new Date("2026-09-07T00:00:00.000Z"),
    inputSnapshotId: `c04-snapshot-${child.taskId}`,
    inputSnapshotHash: `c04-snapshot-hash-${child.taskId}`,
    version: 0,
  };
  return {
    projectId: fixture.projectId,
    actorUserId: child.userId,
    inputVersion,
    task: {
      projectId: fixture.projectId,
      taskId: child.taskId,
      displayState: "READY",
      assigneeUserId: child.userId,
      taskGroupId: fixture.taskGroupId,
      version: 0,
    },
    membership: {
      projectId: fixture.projectId,
      userId: child.userId,
      roleKey: "MEMBER",
      status: "ACTIVE",
      leftAt: null,
      version: 0,
    },
    permission: {
      projectId: fixture.projectId,
      roleKey: "MEMBER",
      operationKey: "TASK_RECEIVE",
      enabled: true,
      version: 0,
    },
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
    map: {
      mapVersionId: `c04-map-${child.taskId}`,
      projectId: fixture.projectId,
      repositoryId: fixture.repositoryId,
      versionNumber: 1,
      mapKind: "CODE",
      status: "CURRENT",
      version: 0,
    },
    queue: {
      projectId: fixture.projectId,
      taskId: child.taskId,
      status: "QUEUED",
      queueSequence: 1,
      queuePosition: 0,
      eligibleAtReached: true,
      isNext: true,
      version: 0,
    },
    repositoryId: fixture.repositoryId,
    runner: {
      runnerId: child.runnerId,
      ownerUserId: child.userId,
      availability: {
        runnerId: child.runnerId,
        status: "AVAILABLE",
        version: 0,
        taskReceiptAllowed: true,
      },
      session: {
        runnerId: child.runnerId,
        sessionId: child.runnerSessionId,
        restoreGeneration: Number(fixture.restoreGeneration),
        active: true,
        version: 0,
      },
      binding: {
        projectId: fixture.projectId,
        repositoryId: fixture.repositoryId,
        runnerId: child.runnerId,
        ownerUserId: child.userId,
        status: "ALLOWED",
        repositoryStatus: "ACTIVE",
        runnerStatus: "AVAILABLE",
        runnerBindingStatus: "ACTIVE",
        version: 0,
      },
      adapter: {
        projectId: fixture.projectId,
        repositoryId: fixture.repositoryId,
        runnerId: child.runnerId,
        available: true,
        version: 0,
      },
      executionLimits: {
        allowed: true,
        maxConcurrentExecutions: 1,
        version: 0,
      },
      executionSlots: { capacity: 1, inUse: 0, version: 0 },
    },
  };
}

function selectionBinding(
  fixture: GroupFixture,
  child: ChildFixture,
): RunnerSelectionBinding {
  const selection = selectRunnerForTaskReceipt([
    eligibility(fixture, child) as EligibilityInput,
  ]);
  if (selection.outcome !== "SELECTED") {
    throw new Error("The integration fixture must select a Runner.");
  }
  return selection.binding;
}

function childInput(
  fixture: GroupFixture,
  child: ChildFixture,
  suffix: string,
  commandId?: string,
  rangePath = `src/${suffix}.ts`,
): ClaimReservationInput {
  return {
    projectContext: fixture.projectContext,
    actorUserId: child.userId,
    runnerSelectionBinding: selectionBinding(fixture, child),
    claimId: nextId(`${suffix}-claim`),
    leaseId: nextId(`${suffix}-lease`),
    changeReservationId: nextId(`${suffix}-reservation`),
    executionId: nextId(`${suffix}-execution`),
    contractVersionId: fixture.contractVersionId,
    attemptNumber: 1,
    reservationKind: "WRITE",
    range: [{ path: rangePath }],
    baseCommitSha: `c04-${suffix}-base`,
    command: {
      commandId: commandId ?? nextId(`${suffix}-command`),
      operationId: nextId(`${suffix}-operation`),
      commandKind: "START",
      schemaVersion: 1,
      payloadDigest: `sha256:${"4".repeat(64)}`,
      safeParameters: { taskId: child.taskId },
      sequence: 0,
    },
  };
}

function optionsFor(
  fixture: GroupFixture,
  blockedTaskId?: string,
): TaskGroupReceiptOptions {
  return {
    readEligibility: async (
      _transaction,
      context,
    ) => {
      const child = fixture.children.find((candidate) => candidate.taskId === context.taskId);
      if (child === undefined) return undefined;
      const value = eligibility(fixture, child);
      if (child.taskId !== blockedTaskId) return value;
      return {
        ...(value as Record<string, unknown>),
        dependencies: [
          {
            projectId: fixture.projectId,
            taskId: parseTaskId(child.taskId),
            dependencyTaskId: parseTaskId(`${child.taskId}-dependency`),
            displayState: "IN_PROGRESS",
            version: 0,
          },
        ],
      };
    },
  };
}

function latch(): { wait: Promise<void>; release: () => void } {
  let resolveWait: (() => void) | undefined;
  let released = false;
  const wait = new Promise<void>((resolve) => {
    resolveWait = resolve;
  });
  return {
    wait,
    release: () => {
      if (released) return;
      released = true;
      resolveWait?.();
    },
  };
}

function clientWithAbsentPreflightBarrier(
  client: PrismaClient,
  afterAbsent: () => Promise<void>,
): PrismaClient {
  let firstRootRead = true;
  // The Proxy adapts Prisma's overloaded root query method for this test-only barrier.
  const queryRaw = client.$queryRaw.bind(client) as unknown as (
    ...args: unknown[]
  ) => Promise<unknown>;
  return new Proxy(client, {
    get(target, property, receiver) {
      if (property === "$queryRaw") {
        return async (...args: unknown[]) => {
          const rows = await queryRaw(...args);
          if (firstRootRead) {
            firstRootRead = false;
            assert.ok(Array.isArray(rows));
            assert.equal(rows.length, 0);
            await afterAbsent();
          }
          return rows;
        };
      }
      if (property === "$transaction") return target.$transaction.bind(target);
      return Reflect.get(target, property, receiver);
    },
  }) as PrismaClient;
}

async function setTaskAssignee(
  fixture: GroupFixture,
  child: ChildFixture,
  assigneeUserId: string | null,
): Promise<void> {
  await execute(
    database(),
    "UPDATE tasks SET assignee_user_id = $1 WHERE project_id = $2 AND task_id = $3",
    assigneeUserId,
    fixture.projectId,
    child.taskId,
  );
}

async function receiptCounts(fixture: GroupFixture): Promise<Record<string, number>> {
  const [row] = await query<{
    claims: bigint;
    leases: bigint;
    reservations: bigint;
    executions: bigint;
    outboxes: bigint;
  }>(
    database(),
    "SELECT (SELECT count(*) FROM claims WHERE project_id = $1) AS claims, (SELECT count(*) FROM leases WHERE project_id = $1) AS leases, (SELECT count(*) FROM change_reservations WHERE project_id = $1) AS reservations, (SELECT count(*) FROM executions WHERE project_id = $1) AS executions, (SELECT count(*) FROM command_outbox WHERE project_id = $1) AS outboxes",
    fixture.projectId,
  );
  assert.ok(row);
  return {
    claims: Number(row.claims),
    leases: Number(row.leases),
    reservations: Number(row.reservations),
    executions: Number(row.executions),
    outboxes: Number(row.outboxes),
  };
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

test("reserves every explicit child with its durable Task Assignee", async (t) => {
  if (prisma === undefined) {
    t.skip("Database integration requires RUN_DATABASE_INTEGRATION=1 and local awop_test.");
    return;
  }
  const fixture = await createFixture();
  try {
    const result = await receiveTaskGroupChildrenInTransaction(
      database(),
      {
        projectContext: fixture.projectContext,
        taskGroupId: fixture.taskGroupId,
        children: fixture.children.map((child, index) =>
          childInput(fixture, child, `success-${index}`),
        ),
      },
      optionsFor(fixture),
    );

    assert.deepEqual(result.children.map((child) => child.outcome), ["RECEIVED", "RECEIVED"]);
    assert.equal(result.receivedCount, 2);
    assert.equal(result.rejectedCount, 0);
    assert.deepEqual(await receiptCounts(fixture), {
      claims: 2,
      leases: 2,
      reservations: 2,
      executions: 2,
      outboxes: 2,
    });
    const bindings = await query<{
      task_id: string;
      assignee_user_id: string;
      runner_id: string;
      lease_task_id: string;
      lease_claim_id: string;
      reservation_task_id: string;
      reservation_claim_id: string;
      execution_task_id: string;
      execution_claim_id: string;
    }>(
      database(),
      `
        SELECT
          claim.task_id,
          claim.assignee_user_id,
          claim.runner_id,
          lease.task_id AS lease_task_id,
          lease.claim_id AS lease_claim_id,
          reservation.task_id AS reservation_task_id,
          reservation.claim_id AS reservation_claim_id,
          execution.task_id AS execution_task_id,
          execution.claim_id AS execution_claim_id
        FROM claims AS claim
        JOIN leases AS lease
          ON lease.project_id = claim.project_id AND lease.claim_id = claim.claim_id
        JOIN change_reservations AS reservation
          ON reservation.project_id = claim.project_id AND reservation.claim_id = claim.claim_id
        JOIN executions AS execution
          ON execution.project_id = claim.project_id AND execution.claim_id = claim.claim_id
        WHERE claim.project_id = $1
        ORDER BY claim.task_id
      `,
      fixture.projectId,
    );
    assert.equal(bindings.length, fixture.children.length);
    for (const binding of bindings) {
      const child = fixture.children.find(
        (candidate) => candidate.taskId === binding.task_id,
      );
      assert.ok(child);
      assert.equal(binding.assignee_user_id, child.userId);
      assert.equal(binding.runner_id, child.runnerId);
      assert.equal(binding.lease_task_id, child.taskId);
      assert.equal(binding.reservation_task_id, child.taskId);
      assert.equal(binding.execution_task_id, child.taskId);
      assert.equal(binding.lease_claim_id, binding.reservation_claim_id);
      assert.equal(binding.lease_claim_id, binding.execution_claim_id);
    }
    const tasks = await query<{
      task_id: string;
      display_state: string;
      version: number;
      assignee_user_id: string;
    }>(
      database(),
      "SELECT task_id, display_state, version, assignee_user_id FROM tasks WHERE project_id = $1 AND task_group_id = $2 ORDER BY task_id",
      fixture.projectId,
      fixture.taskGroupId,
    );
    assert.deepEqual(
      tasks.map(({ task_id: taskId, display_state: displayState, version, assignee_user_id: assigneeUserId }) => ({
        taskId,
        displayState,
        version,
        assigneeUserId,
      })),
      fixture.children
        .map((child) => ({
          taskId: child.taskId,
          displayState: "IN_PROGRESS",
          version: 1,
          assigneeUserId: child.userId,
        }))
        .sort((left, right) => left.taskId.localeCompare(right.taskId)),
    );
  } finally {
    await deleteFixture(fixture);
  }
});

test("rejects a database-unassigned child despite the callback projection", async (t) => {
  if (prisma === undefined) {
    t.skip("Database integration requires RUN_DATABASE_INTEGRATION=1 and local awop_test.");
    return;
  }
  const fixture = await createFixture();
  const child = fixture.children[0]!;
  try {
    await setTaskAssignee(fixture, child, null);
    const result = await receiveTaskGroupChildrenInTransaction(
      database(),
      {
        projectContext: fixture.projectContext,
        taskGroupId: fixture.taskGroupId,
        children: [childInput(fixture, child, "unassigned")],
      },
      optionsFor(fixture),
    );

    const rejected = result.children[0];
    assert.equal(rejected?.outcome, "REJECTED");
    if (rejected?.outcome === "REJECTED") {
      assert.equal(rejected.code, CLAIM_RESERVATION_INELIGIBLE_CODE);
      assert.equal(rejected.assigneeUserId, null);
      assert.ok(rejected.reasons.some((reason) => reason.code === "ASSIGNEE_REQUIRED"));
    }
    assert.deepEqual(await receiptCounts(fixture), {
      claims: 0,
      leases: 0,
      reservations: 0,
      executions: 0,
      outboxes: 0,
    });
    const [task] = await query<{
      assignee_user_id: string | null;
      display_state: string;
      version: number;
    }>(
      database(),
      "SELECT assignee_user_id, display_state, version FROM tasks WHERE project_id = $1 AND task_id = $2",
      fixture.projectId,
      child.taskId,
    );
    assert.deepEqual(task, {
      assignee_user_id: null,
      display_state: "READY",
      version: 0,
    });
  } finally {
    await deleteFixture(fixture);
  }
});

test("reports the current database Assignee when the requester mismatches", async (t) => {
  if (prisma === undefined) {
    t.skip("Database integration requires RUN_DATABASE_INTEGRATION=1 and local awop_test.");
    return;
  }
  const fixture = await createFixture();
  const child = fixture.children[0]!;
  const currentAssignee = fixture.children[1]!.userId;
  try {
    await setTaskAssignee(fixture, child, currentAssignee);
    const result = await receiveTaskGroupChildrenInTransaction(
      database(),
      {
        projectContext: fixture.projectContext,
        taskGroupId: fixture.taskGroupId,
        children: [childInput(fixture, child, "mismatch")],
      },
      optionsFor(fixture),
    );

    const rejected = result.children[0];
    assert.equal(rejected?.outcome, "REJECTED");
    if (rejected?.outcome === "REJECTED") {
      assert.equal(rejected.code, CLAIM_RESERVATION_INELIGIBLE_CODE);
      assert.equal(rejected.assigneeUserId, currentAssignee);
      assert.ok(rejected.reasons.some((reason) => reason.code === "ASSIGNEE_MISMATCH"));
    }
    assert.deepEqual(await receiptCounts(fixture), {
      claims: 0,
      leases: 0,
      reservations: 0,
      executions: 0,
      outboxes: 0,
    });
  } finally {
    await deleteFixture(fixture);
  }
});

test("rejects malformed project context without leaking the requester or sibling state", async (t) => {
  if (prisma === undefined) {
    t.skip("Database integration requires RUN_DATABASE_INTEGRATION=1 and local awop_test.");
    return;
  }
  const fixture = await createFixture();
  const invalidChild = fixture.children[0]!;
  const validChild = fixture.children[1]!;
  try {
    const result = await receiveTaskGroupChildrenInTransaction(
      database(),
      {
        projectContext: fixture.projectContext,
        taskGroupId: fixture.taskGroupId,
        children: [
          {
            ...childInput(fixture, invalidChild, "invalid-project-context"),
            projectContext: { projectId: fixture.projectId },
          },
          childInput(fixture, validChild, "valid-after-invalid-context"),
        ],
      },
      optionsFor(fixture),
    );

    assert.deepEqual(result.children.map((child) => child.outcome), [
      "REJECTED",
      "RECEIVED",
    ]);
    const rejected = result.children[0];
    assert.equal(rejected?.outcome, "REJECTED");
    if (rejected?.outcome === "REJECTED") {
      assert.equal(rejected.code, CHILD_TASK_RECEIPT_INVALID_INPUT_CODE);
      assert.equal(rejected.assigneeUserId, null);
      assert.equal(rejected.rolledBack, true);
    }
    assert.deepEqual(await receiptCounts(fixture), {
      claims: 1,
      leases: 1,
      reservations: 1,
      executions: 1,
      outboxes: 1,
    });
    const tasks = await query<{
      task_id: string;
      display_state: string;
      version: number;
    }>(
      database(),
      "SELECT task_id, display_state, version FROM tasks WHERE project_id = $1 ORDER BY task_id",
      fixture.projectId,
    );
    assert.deepEqual(
      tasks.map(({ task_id: taskId, display_state: displayState, version }) => ({
        taskId,
        displayState,
        version,
      })),
      [
        {
          taskId: invalidChild.taskId,
          displayState: "READY",
          version: 0,
        },
        {
          taskId: validChild.taskId,
          displayState: "IN_PROGRESS",
          version: 1,
        },
      ].sort((left, right) => left.taskId.localeCompare(right.taskId)),
    );
  } finally {
    await deleteFixture(fixture);
  }
});

test("rolls back only a failed child transaction and keeps the sibling receipt", async (t) => {
  if (prisma === undefined) {
    t.skip("Database integration requires RUN_DATABASE_INTEGRATION=1 and local awop_test.");
    return;
  }
  const fixture = await createFixture();
  try {
    const first = childInput(fixture, fixture.children[0], "rollback-first");
    const second = childInput(
      fixture,
      fixture.children[1],
      "rollback-second",
      first.command.commandId as string,
    );
    const result = await receiveTaskGroupChildrenInTransaction(
      database(),
      {
        projectContext: fixture.projectContext,
        taskGroupId: fixture.taskGroupId,
        children: [first, second],
      },
      optionsFor(fixture),
    );

    assert.deepEqual(result.children.map((child) => child.outcome), ["RECEIVED", "REJECTED"]);
    const rejected = result.children[1];
    assert.equal(rejected?.outcome, "REJECTED");
    if (rejected?.outcome === "REJECTED") {
      assert.equal(rejected.code, CLAIM_RESERVATION_RESERVATION_CONFLICT_CODE);
      assert.equal(rejected.rolledBack, true);
    }
    assert.deepEqual(await receiptCounts(fixture), {
      claims: 1,
      leases: 1,
      reservations: 1,
      executions: 1,
      outboxes: 1,
    });
    const [failedTask] = await query<{
      display_state: string;
      version: number;
    }>(
      database(),
      "SELECT display_state, version FROM tasks WHERE project_id = $1 AND task_id = $2",
      fixture.projectId,
      fixture.children[1].taskId,
    );
    assert.deepEqual(failedTask, { display_state: "READY", version: 0 });
    const [failedQueue] = await query<{
      status: string;
      version: number;
      dequeued_at: Date | null;
    }>(
      database(),
      "SELECT status, version, dequeued_at FROM task_queue_entries WHERE project_id = $1 AND task_id = $2",
      fixture.projectId,
      fixture.children[1].taskId,
    );
    assert.deepEqual(failedQueue, { status: "QUEUED", version: 0, dequeued_at: null });
  } finally {
    await deleteFixture(fixture);
  }
});

test("returns a dependency disabled reason and keeps the valid sibling receipt", async (t) => {
  if (prisma === undefined) {
    t.skip("Database integration requires RUN_DATABASE_INTEGRATION=1 and local awop_test.");
    return;
  }
  const fixture = await createFixture();
  try {
    const result = await receiveTaskGroupChildrenInTransaction(
      database(),
      {
        projectContext: fixture.projectContext,
        taskGroupId: fixture.taskGroupId,
        children: fixture.children.map((child, index) =>
          childInput(fixture, child, `dependency-${index}`),
        ),
      },
      optionsFor(fixture, fixture.children[1]?.taskId),
    );

    assert.deepEqual(result.children.map((child) => child.outcome), [
      "RECEIVED",
      "REJECTED",
    ]);
    const rejected = result.children[1];
    assert.equal(rejected?.outcome, "REJECTED");
    if (rejected?.outcome === "REJECTED") {
      assert.equal(rejected.code, "CLAIM_RESERVATION_INELIGIBLE");
      assert.ok(
        rejected.reasons.some((reason) => reason.code === "DEPENDENCY_INCOMPLETE"),
      );
    }
    assert.deepEqual(await receiptCounts(fixture), {
      claims: 1,
      leases: 1,
      reservations: 1,
      executions: 1,
      outboxes: 1,
    });
    const [blockedTask] = await query<{
      display_state: string;
      version: number;
    }>(
      database(),
      "SELECT display_state, version FROM tasks WHERE project_id = $1 AND task_id = $2",
      fixture.projectId,
      fixture.children[1]!.taskId,
    );
    assert.deepEqual(blockedTask, { display_state: "READY", version: 0 });
  } finally {
    await deleteFixture(fixture);
  }
});

test("concurrent Group receipt produces one winner without duplicate child receipts", async (t) => {
  if (prisma === undefined) {
    t.skip("Database integration requires RUN_DATABASE_INTEGRATION=1 and local awop_test.");
    return;
  }
  const fixture = await createFixture();
  try {
    const firstChildren = fixture.children.map((child, index) =>
      childInput(
        fixture,
        child,
        `concurrent-first-${index}`,
        undefined,
        `src/concurrent-${index}.ts`,
      ),
    );
    const secondChildren = fixture.children.map((child, index) =>
      childInput(
        fixture,
        child,
        `concurrent-second-${index}`,
        undefined,
        `src/concurrent-${index}.ts`,
      ),
    );
    const [first, second] = await Promise.all([
      receiveTaskGroupChildrenInTransaction(
        database(),
        {
          projectContext: fixture.projectContext,
          taskGroupId: fixture.taskGroupId,
          children: firstChildren,
        },
        optionsFor(fixture),
      ),
      receiveTaskGroupChildrenInTransaction(
        database(),
        {
          projectContext: fixture.projectContext,
          taskGroupId: fixture.taskGroupId,
          children: secondChildren,
        },
        optionsFor(fixture),
      ),
    ]);

    assert.deepEqual(
      [first.receivedCount, second.receivedCount].sort((left, right) => left - right),
      [0, 2],
    );
    const loser = first.receivedCount === 0 ? first : second;
    assert.deepEqual(loser.children.map((child) => child.outcome), [
      "REJECTED",
      "REJECTED",
    ]);
    assert.ok(
      loser.children.every(
        (child) =>
          child.outcome === "REJECTED" &&
          (child.code === CLAIM_RESERVATION_PERSISTENCE_CODE ||
            child.code === CLAIM_RESERVATION_VERSION_CONFLICT_CODE ||
            child.code === CLAIM_RESERVATION_RESERVATION_CONFLICT_CODE) &&
          child.rolledBack,
      ),
    );
    assert.deepEqual(await receiptCounts(fixture), {
      claims: 2,
      leases: 2,
      reservations: 2,
      executions: 2,
      outboxes: 2,
    });
  } finally {
    await deleteFixture(fixture);
  }
});

test("converges a child retry when its reader becomes ineligible after an ABSENT preflight", async (t) => {
  if (prisma === undefined) {
    t.skip("Database integration requires RUN_DATABASE_INTEGRATION=1 and local awop_test.");
    return;
  }
  const fixture = await createFixture();
  const child = fixture.children[0]!;
  const retryInput = childInput(
    fixture,
    child,
    "replay-reader-race",
    undefined,
    "src/replay-reader-race.ts",
  );
  const preflightRead = latch();
  const firstCommitted = latch();
  const retryClient = clientWithAbsentPreflightBarrier(database(), async () => {
    preflightRead.release();
    await firstCommitted.wait;
  });
  let readerCalls = 0;
  const ineligibleReaderOptions: TaskGroupReceiptOptions = {
    readEligibility: async () => {
      readerCalls += 1;
      const value = eligibility(fixture, child) as Record<string, unknown>;
      return {
        ...value,
        task: {
          ...(value.task as Record<string, unknown>),
          displayState: "IN_PROGRESS",
        },
      };
    },
  };

  try {
    const retryPromise = receiveTaskGroupChildrenInTransaction(
      retryClient,
      {
        projectContext: fixture.projectContext,
        taskGroupId: fixture.taskGroupId,
        children: [retryInput],
      },
      ineligibleReaderOptions,
    );
    await preflightRead.wait;

    let firstResult:
      | Awaited<ReturnType<typeof receiveTaskGroupChildrenInTransaction>>
      | undefined;
    try {
      firstResult = await receiveTaskGroupChildrenInTransaction(
        database(),
        {
          projectContext: fixture.projectContext,
          taskGroupId: fixture.taskGroupId,
          children: [retryInput],
        },
        optionsFor(fixture),
      );
    } finally {
      firstCommitted.release();
    }
    assert.ok(firstResult);
    const firstChild = firstResult.children[0];
    assert.equal(firstChild?.outcome, "RECEIVED");

    const retryResult = await retryPromise;
    const retryChild = retryResult.children[0];
    assert.equal(retryChild?.outcome, "RECEIVED");
    assert.equal(readerCalls, 1);
    if (firstChild?.outcome === "RECEIVED" && retryChild?.outcome === "RECEIVED") {
      assert.deepEqual(retryChild.receipt, firstChild.receipt);
    }
    assert.deepEqual(await receiptCounts(fixture), {
      claims: 1,
      leases: 1,
      reservations: 1,
      executions: 1,
      outboxes: 1,
    });
  } finally {
    await deleteFixture(fixture);
  }
});

test("rejects a changed-payload child retry as a replay conflict without changing its receipt", async (t) => {
  if (prisma === undefined) {
    t.skip("Database integration requires RUN_DATABASE_INTEGRATION=1 and local awop_test.");
    return;
  }
  const fixture = await createFixture();
  const child = fixture.children[0]!;
  const originalInput = childInput(fixture, child, "replay-conflict");
  try {
    const firstResult = await receiveTaskGroupChildrenInTransaction(
      database(),
      {
        projectContext: fixture.projectContext,
        taskGroupId: fixture.taskGroupId,
        children: [originalInput],
      },
      optionsFor(fixture),
    );
    assert.equal(firstResult.children[0]?.outcome, "RECEIVED");

    const changedInput: ClaimReservationInput = {
      ...originalInput,
      command: {
        ...originalInput.command,
        payloadDigest: `sha256:${"5".repeat(64)}`,
      },
    };
    const retryResult = await receiveTaskGroupChildrenInTransaction(
      database(),
      {
        projectContext: fixture.projectContext,
        taskGroupId: fixture.taskGroupId,
        children: [changedInput],
      },
      optionsFor(fixture),
    );
    const rejected = retryResult.children[0];
    assert.equal(rejected?.outcome, "REJECTED");
    if (rejected?.outcome === "REJECTED") {
      assert.equal(rejected.code, CLAIM_RESERVATION_REPLAY_CONFLICT_CODE);
      assert.equal(rejected.rolledBack, true);
    }
    assert.deepEqual(await receiptCounts(fixture), {
      claims: 1,
      leases: 1,
      reservations: 1,
      executions: 1,
      outboxes: 1,
    });
    const [outbox] = await query<{ payload_digest: string }>(
      database(),
      "SELECT payload_digest FROM command_outbox WHERE project_id = $1 AND operation_id = $2",
      fixture.projectId,
      (originalInput.command.operationId as string),
    );
    assert.deepEqual(outbox, {
      payload_digest: originalInput.command.payloadDigest,
    });
  } finally {
    await deleteFixture(fixture);
  }
});
