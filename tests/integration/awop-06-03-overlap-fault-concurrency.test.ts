import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { PrismaClient, type Prisma } from "@prisma/client";

import { createProjectContext } from "@/src/control-server/persistence/project-context.js";
import {
  claimTaskInTransaction,
  CLAIM_RESERVATION_INELIGIBLE_CODE,
  CLAIM_RESERVATION_RESERVATION_CONFLICT_CODE,
  CLAIM_RESERVATION_VERSION_CONFLICT_CODE,
  type ClaimReservationInput,
} from "@/src/control-server/task-assignment/claim-reservation/claim-reservation-transaction.js";
import type { EligibilityInput } from "@/src/control-server/task-assignment/eligibility-input-predicate.js";
import {
  selectRunnerForTaskReceipt,
  type RunnerSelectionBinding,
} from "@/src/control-server/task-assignment/runner-selection/runner-selection.js";
import {
  parseProjectId,
  parseRestoreGeneration,
  parseRunnerId,
  parseTaskId,
  type ProjectId,
  type RunnerId,
  type TaskId,
} from "@/src/awop-protocol/contracts";
import type {
  ConflictDecisionId,
  ConflictInputHash,
} from "@/src/control-server/conflict/conflict-input.js";

const enabled = process.env.RUN_DATABASE_INTEGRATION === "1";
const databaseUrl = process.env.TEST_DATABASE_URL?.trim();
const localHosts = new Set(["localhost", "127.0.0.1", "::1"]);

let prisma: PrismaClient | undefined;
let fixtureSequence = 0;

type DatabaseClient = PrismaClient | Prisma.TransactionClient;
type QueryRow = Record<string, unknown>;
type Actor = Readonly<{ userId: string; runnerId: string; runnerSessionId: string }>;
type TaskFixture = Readonly<{ taskId: string; queueEntryId: string; actor: Actor }>;
type Fixture = Readonly<{
  projectId: string;
  repositoryId: string;
  mapVersionId: string;
  contractVersionId: string;
  restoreGeneration: bigint;
  tasks: readonly [TaskFixture, TaskFixture];
  projectContext: ReturnType<typeof createProjectContext>;
}>;

function database(): PrismaClient {
  if (prisma === undefined) throw new Error("database integration is not enabled");
  return prisma;
}

function nextId(kind: string): string {
  fixtureSequence += 1;
  return `c1-overlap-${process.pid}-${Date.now()}-${fixtureSequence}-${kind}`;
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
  const mapVersionId = nextId("map-version");
  const contractVersionId = nextId("contract-version");
  const requestId = nextId("request");
  const contractRootId = nextId("contract-root");
  const taskPlanId = nextId("task-plan");
  const tasks = [0, 1].map(() => ({
    taskId: nextId("task"),
    queueEntryId: nextId("queue"),
    actor: { userId: nextId("user"), runnerId: nextId("runner"), runnerSessionId: nextId("session") },
  })) as [TaskFixture, TaskFixture];
  const timestamp = new Date("2026-09-07T00:00:00.000Z");

  const restoreGeneration = await database().$transaction(async (transaction) => {
    const [current] = await query<{ generation: bigint }>(transaction, "SELECT generation FROM restore_generations WHERE is_current = TRUE");
    assert.ok(current, "the test database must have a current restore generation");

    for (const task of tasks) {
      await execute(transaction, "INSERT INTO users (user_id, github_numeric_id, github_account_name, updated_at) VALUES ($1, $2, $3, $4)", task.actor.userId, nextGithubId(), task.actor.userId, timestamp);
    }
    await execute(transaction, "INSERT INTO projects (project_id, name, created_by_user_id, updated_at) VALUES ($1, $2, $3, $4)", projectId, projectId, tasks[0].actor.userId, timestamp);
    await execute(transaction, "INSERT INTO repositories (repository_id, project_id, normalized_identifier, base_branch, status, created_by_user_id, updated_at) VALUES ($1, $2, $3, 'main', 'ACTIVE', $4, $5)", repositoryId, projectId, `${projectId}/repository`, tasks[0].actor.userId, timestamp);
    for (const task of tasks) {
      await execute(transaction, "INSERT INTO runners (runner_id, owner_user_id, display_name, platform, status, updated_at) VALUES ($1, $2, $3, 'MACOS', 'AVAILABLE', $4)", task.actor.runnerId, task.actor.userId, task.actor.runnerId, timestamp);
      await execute(transaction, "INSERT INTO runner_sessions (runner_session_id, runner_id, restore_generation, status, connected_at, last_heartbeat_at) VALUES ($1, $2, $3, 'CONNECTED', $4, $4)", task.actor.runnerSessionId, task.actor.runnerId, current.generation, timestamp);
    }
    await execute(transaction, "INSERT INTO map_versions (map_version_id, project_id, repository_id, version_number, map_kind, base_commit_sha, source_digest, status, created_by_runner_id, restore_generation, created_at, updated_at) VALUES ($1, $2, $3, 1, 'IMPACT', 'c1-overlap-base', 'c1-overlap-source', 'CURRENT', $4, $5, $6, $6)", mapVersionId, projectId, repositoryId, tasks[0].actor.runnerId, current.generation, timestamp);
    await execute(transaction, "INSERT INTO requests (request_id, project_id, requester_user_id, status, updated_at) VALUES ($1, $2, $3, 'APPROVED', $4)", requestId, projectId, tasks[0].actor.userId, timestamp);
    await execute(transaction, "INSERT INTO contract_roots (contract_root_id, project_id, request_id, requester_user_id) VALUES ($1, $2, $3, $4)", contractRootId, projectId, requestId, tasks[0].actor.userId);
    const emptyObject = JSON.stringify({});
    const emptyArray = JSON.stringify([]);
    await execute(transaction, "INSERT INTO contract_versions (contract_version_id, project_id, contract_root_id, version_number, goal, acceptance_criteria, scope, forbidden_scope, constraints, non_goals, validation_requirements, known_risks, human_gate_conditions, evidence_refs, content_digest, created_by_user_id) VALUES ($1, $2, $3, 1, 'C1 overlap fixture', $4::jsonb, $4::jsonb, $4::jsonb, $4::jsonb, $4::jsonb, $4::jsonb, $4::jsonb, $4::jsonb, $5::jsonb, 'c1-overlap-digest', $6)", contractVersionId, projectId, contractRootId, emptyObject, emptyArray, tasks[0].actor.userId);
    await execute(transaction, "INSERT INTO task_plans (task_plan_id, project_id, request_id, approved_contract_version_id, revision_number, status, scope, created_by_user_id, updated_at) VALUES ($1, $2, $3, $4, 1, 'READY', $5::jsonb, $6, $7)", taskPlanId, projectId, requestId, contractVersionId, emptyObject, tasks[0].actor.userId, timestamp);
    for (const [index, task] of tasks.entries()) {
      await execute(transaction, "INSERT INTO tasks (task_id, project_id, task_plan_id, title, task_kind, display_state, scope, created_by_user_id, updated_at) VALUES ($1, $2, $3, $4, 'IMPLEMENT', 'READY', $5::jsonb, $6, $7)", task.taskId, projectId, taskPlanId, `C1 overlap task ${index}`, emptyObject, task.actor.userId, timestamp);
      await execute(transaction, "INSERT INTO task_queue_entries (queue_entry_id, project_id, task_id, queue_sequence, status, eligible_at, enqueued_at, restore_generation) VALUES ($1, $2, $3, $4, 'QUEUED', $5, $5, $6)", task.queueEntryId, projectId, task.taskId, index + 1, timestamp, current.generation);
    }
    return current.generation;
  });

  return { projectId, repositoryId, mapVersionId, contractVersionId, restoreGeneration, tasks, projectContext: createProjectContext(projectId) };
}

async function deleteFixture(fixture: Fixture): Promise<void> {
  await database().$transaction(async (transaction) => {
    for (const table of ["command_outbox", "change_reservations", "executions", "leases", "claims"]) {
      await execute(transaction, `DELETE FROM ${table} WHERE project_id = $1`, fixture.projectId);
    }
    for (const table of ["task_queue_entries", "tasks", "task_plans", "contract_versions", "contract_roots", "requests", "map_versions", "repositories", "projects"]) {
      await execute(transaction, `DELETE FROM ${table} WHERE project_id = $1`, fixture.projectId);
    }
    for (const task of fixture.tasks) {
      await execute(transaction, "DELETE FROM runner_sessions WHERE runner_session_id = $1", task.actor.runnerSessionId);
      await execute(transaction, "DELETE FROM runners WHERE runner_id = $1", task.actor.runnerId);
      await execute(transaction, "DELETE FROM users WHERE user_id = $1", task.actor.userId);
    }
  });
}

function eligibility(fixture: Fixture, taskIndex: 0 | 1, mapVersion = 0): EligibilityInput {
  const task = fixture.tasks[taskIndex];
  const projectId: ProjectId = parseProjectId(fixture.projectId);
  const taskId: TaskId = parseTaskId(task.taskId);
  const runnerId: RunnerId = parseRunnerId(task.actor.runnerId);
  const restoreGeneration = parseRestoreGeneration(Number(fixture.restoreGeneration));
  const inputVersion = { membership: 0, permission: 0, task: 0, taskGroup: null, dependencies: 0, conflictDecision: 0, map: mapVersion, queue: 0, runner: 0, runnerSession: 0, restoreGeneration: Number(fixture.restoreGeneration), binding: 0, adapter: 0, executionLimits: 0, executionSlots: 0 };
  const decision = { schemaVersion: 1 as const, conflictDecisionId: "c1-overlap-decision" as ConflictDecisionId, projectId, result: "NO_CONFLICT" as const, reason: "No conflict", releaseCondition: "none", evidence: {}, conflictingTaskIds: [], targetNodeIds: [], decidedBy: task.actor.userId, decidedAt: new Date("2026-09-07T00:00:00.000Z"), inputSnapshotId: "c1-overlap-snapshot", inputSnapshotHash: "c1-overlap-snapshot-hash" as ConflictInputHash, version: 0 };
  return {
    projectId,
    actorUserId: task.actor.userId,
    inputVersion,
    task: { projectId, taskId, displayState: "READY", assigneeUserId: task.actor.userId, taskGroupId: null, version: 0 },
    membership: { projectId, userId: task.actor.userId, roleKey: "MEMBER", status: "ACTIVE", leftAt: null, version: 0 },
    permission: { projectId, roleKey: "MEMBER", operationKey: "TASK_RECEIVE", enabled: true, version: 0 },
    dependencies: [],
    taskGroup: null,
    conflict: { eligible: true, state: "ELIGIBLE", reasonCode: "NO_CONFLICT", requiresReevaluation: false, decision, decisionResult: "NO_CONFLICT", conflictDecisionId: decision.conflictDecisionId, decisionVersion: 0, inputSnapshotId: decision.inputSnapshotId, inputSnapshotHash: decision.inputSnapshotHash, targetNodeIds: [], reason: decision.reason, releaseCondition: decision.releaseCondition },
    map: { mapVersionId: fixture.mapVersionId, projectId, repositoryId: fixture.repositoryId, versionNumber: 1, mapKind: "IMPACT", status: "CURRENT", version: mapVersion },
    queue: { projectId, taskId, status: "QUEUED", queueSequence: taskIndex + 1, queuePosition: 0, eligibleAtReached: true, isNext: true, version: 0 },
    repositoryId: fixture.repositoryId,
    runner: {
      runnerId,
      ownerUserId: task.actor.userId,
      availability: { runnerId, status: "AVAILABLE", version: 0, taskReceiptAllowed: true },
      session: { runnerId, sessionId: task.actor.runnerSessionId, restoreGeneration, active: true, version: 0 },
      binding: { projectId, repositoryId: fixture.repositoryId, runnerId, ownerUserId: task.actor.userId, status: "ALLOWED", repositoryStatus: "ACTIVE", runnerStatus: "AVAILABLE", runnerBindingStatus: "ACTIVE", version: 0 },
      adapter: { projectId, repositoryId: fixture.repositoryId, runnerId, available: true, version: 0 },
      executionLimits: { allowed: true, maxConcurrentExecutions: 1, version: 0 },
      executionSlots: { capacity: 1, inUse: 0, version: 0 },
    },
  };
}

function claimInput(fixture: Fixture, taskIndex: 0 | 1, suffix: string): ClaimReservationInput {
  const task = fixture.tasks[taskIndex];
  const selection = selectRunnerForTaskReceipt([eligibility(fixture, taskIndex)]);
  if (selection.outcome !== "SELECTED") throw new Error("the fixture must select a Runner");
  const binding: RunnerSelectionBinding = selection.binding;
  return {
    projectContext: fixture.projectContext,
    actorUserId: task.actor.userId,
    runnerSelectionBinding: binding,
    claimId: nextId(`${suffix}-claim`),
    leaseId: nextId(`${suffix}-lease`),
    changeReservationId: nextId(`${suffix}-reservation`),
    executionId: nextId(`${suffix}-execution`),
    contractVersionId: fixture.contractVersionId,
    attemptNumber: 1,
    reservationKind: "WRITE",
    range: [{ path: "src/shared/overlap.ts" }],
    baseCommitSha: "c1-overlap-base",
    command: { commandId: nextId(`${suffix}-command`), operationId: nextId(`${suffix}-operation`), commandKind: "START", schemaVersion: 1, payloadDigest: `sha256:${"e".repeat(64)}`, safeParameters: { taskId: task.taskId }, sequence: 0 },
  };
}

async function readEligibilityFromCurrentMap(
  client: DatabaseClient,
  fixture: Fixture,
  taskIndex: 0 | 1,
): Promise<EligibilityInput> {
  const [mapVersion] = await query<{ version: number }>(
    client,
    "SELECT version FROM map_versions WHERE project_id = $1 AND map_version_id = $2",
    fixture.projectId,
    fixture.mapVersionId,
  );
  assert.ok(mapVersion);
  return eligibility(fixture, taskIndex, mapVersion.version);
}

async function changeMapVersionAfterTransactionStarts(
  fixture: Fixture,
  barrier: { arrive(): Promise<void> },
): Promise<void> {
  await barrier.arrive();
  await database().$transaction(async (transaction) => {
    await execute(
      transaction,
      "UPDATE map_versions SET version = version + 1 WHERE project_id = $1 AND map_version_id = $2",
      fixture.projectId,
      fixture.mapVersionId,
    );
  });
}

function errorCode(error: unknown): unknown {
  return error instanceof Error ? Reflect.get(error, "code") : undefined;
}

function createBarrier(expected: number): { arrive(): Promise<void>; count(): number } {
  let arrivals = 0;
  let release: () => void = () => undefined;
  const released = new Promise<void>((resolve) => { release = resolve; });
  return {
    arrive: () => {
      arrivals += 1;
      if (arrivals === expected) release();
      return released;
    },
    count: () => arrivals,
  };
}

before(async () => {
  if (!enabled) return;
  assert.ok(databaseUrl, "TEST_DATABASE_URL is required for database integration tests");
  const parsedUrl = new URL(databaseUrl);
  assert.ok(["postgres:", "postgresql:"].includes(parsedUrl.protocol));
  assert.ok(localHosts.has(parsedUrl.hostname));
  assert.equal(parsedUrl.pathname.slice(1), "awop_test");
  prisma = new PrismaClient({ datasources: { db: { url: databaseUrl } } });
  await prisma.$connect();
});

after(async () => { await prisma?.$disconnect(); });

test("a barrier makes two different Tasks compete for one overlapping WRITE reservation", async (t) => {
  if (prisma === undefined) { t.skip("Database integration requires RUN_DATABASE_INTEGRATION=1 and local awop_test."); return; }
  const fixture = await createFixture();
  try {
    const barrier = createBarrier(2);
    const inputs = [claimInput(fixture, 0, "first"), claimInput(fixture, 1, "second")] as const;
    const outcomes = await Promise.allSettled(inputs.map((input) => (async () => {
      await barrier.arrive();
      return claimTaskInTransaction(database(), input, { readEligibility: async () => eligibility(fixture, input === inputs[0] ? 0 : 1) });
    })()));
    assert.equal(barrier.count(), 2);
    assert.equal(outcomes.filter((outcome) => outcome.status === "fulfilled").length, 1);
    const failures = outcomes.filter((outcome): outcome is PromiseRejectedResult => outcome.status === "rejected");
    assert.equal(failures.length, 1);
    assert.ok([CLAIM_RESERVATION_RESERVATION_CONFLICT_CODE, CLAIM_RESERVATION_VERSION_CONFLICT_CODE].includes(errorCode(failures[0]?.reason) as typeof CLAIM_RESERVATION_RESERVATION_CONFLICT_CODE | typeof CLAIM_RESERVATION_VERSION_CONFLICT_CODE));
    const [row] = await query<{ reservations: bigint; claims: bigint; leases: bigint; executions: bigint; outboxes: bigint }>(database(), "SELECT (SELECT count(*) FROM change_reservations WHERE project_id = $1) AS reservations, (SELECT count(*) FROM claims WHERE project_id = $1) AS claims, (SELECT count(*) FROM leases WHERE project_id = $1) AS leases, (SELECT count(*) FROM executions WHERE project_id = $1) AS executions, (SELECT count(*) FROM command_outbox WHERE project_id = $1) AS outboxes", fixture.projectId);
    assert.deepEqual(row && { reservations: Number(row.reservations), claims: Number(row.claims), leases: Number(row.leases), executions: Number(row.executions), outboxes: Number(row.outboxes) }, { reservations: 1, claims: 1, leases: 1, executions: 1, outboxes: 1 });
  } finally { await deleteFixture(fixture); }
});

test("a Map Version change observed at the transaction read boundary rejects the stale selection", async (t) => {
  if (prisma === undefined) { t.skip("Database integration requires RUN_DATABASE_INTEGRATION=1 and local awop_test."); return; }
  const fixture = await createFixture();
  try {
    const barrier = createBarrier(2);
    const input = claimInput(fixture, 0, "stale-map");
    const mutation = changeMapVersionAfterTransactionStarts(fixture, barrier);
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
        await barrier.arrive();
        await mutation;
        return callback(transaction);
      }, options),
    } as unknown as PrismaClient;
    let observedEligibility: EligibilityInput | undefined;
    const receipt = claimTaskInTransaction(receiptClient, input, {
      readEligibility: async (transaction) => {
        observedEligibility = await readEligibilityFromCurrentMap(transaction, fixture, 0);
        return observedEligibility;
      },
    });
    const [receiptOutcome] = await Promise.allSettled([receipt, mutation]);
    assert.equal(receiptOutcome?.status, "rejected");
    assert.equal(errorCode(receiptOutcome?.reason), CLAIM_RESERVATION_INELIGIBLE_CODE);
    assert.equal(observedEligibility?.map.version, 1);
    const [row] = await query<{ count: bigint }>(database(), "SELECT count(*) AS count FROM change_reservations WHERE project_id = $1", fixture.projectId);
    assert.equal(Number(row?.count), 0);
  } finally { await deleteFixture(fixture); }
});
