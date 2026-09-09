import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { Prisma, PrismaClient } from "@prisma/client";

import {
  createQueueRepository,
  QueueRepositoryError,
} from "@/src/control-server/task-assignment/queue/queue-repository.js";
import { evaluateQueue } from "@/src/control-server/task-assignment/queue/queue-ordering.js";
import {
  QUEUE_TASK_STATES,
  type QueueConflictProjection,
  type QueueTaskProjection,
  type QueueTaskState,
} from "@/src/control-server/task-assignment/queue/queue-contract.js";
import { createProjectContext, type ProjectContext } from "@/src/control-server/persistence/project-context.js";
import { parseProjectId, parseTaskId } from "@/src/awop-protocol/contracts";

const integrationOptIn = process.env.RUN_DATABASE_INTEGRATION === "1";
const testDatabaseUrl = process.env.TEST_DATABASE_URL?.trim();
const localHosts = new Set(["localhost", "127.0.0.1", "::1"]);

function isDedicatedTestDatabaseUrl(value: string | undefined): value is string {
  if (value === undefined || value.length === 0) return false;
  try {
    const parsed = new URL(value);
    const hostname = parsed.hostname.replace(/^\[|\]$/gu, "");
    const databaseName = decodeURIComponent(parsed.pathname.slice(1));
    return ["postgres:", "postgresql:"].includes(parsed.protocol) &&
      localHosts.has(hostname) &&
      databaseName === "awop_test";
  } catch {
    return false;
  }
}

const databaseEnabled = integrationOptIn && isDedicatedTestDatabaseUrl(testDatabaseUrl);
let prisma: PrismaClient | undefined;
let fixtureSequence = 0;

type Fixture = Readonly<{
  projectId: string;
  userId: string;
  taskId: string;
  dependentTaskId: string;
  prerequisiteTaskId: string;
  projectContext: ProjectContext;
  restoreGeneration: bigint;
}>;

function database(): PrismaClient {
  assert.ok(prisma, "Database integration is disabled.");
  return prisma;
}

function id(kind: string): string {
  fixtureSequence += 1;
  return `awop-06-05-${process.pid}-${Date.now()}-${fixtureSequence}-${kind}`;
}

async function execute(
  client: PrismaClient | Prisma.TransactionClient,
  statement: string,
  ...values: unknown[]
): Promise<void> {
  await client.$executeRawUnsafe(statement, ...values);
}

async function createFixture(): Promise<Fixture> {
  const projectId = id("project");
  const userId = id("user");
  const requestId = id("request");
  const contractRootId = id("contract-root");
  const contractVersionId = id("contract-version");
  const approvalId = id("approval");
  const taskPlanId = id("task-plan");
  const taskId = id("task-first");
  const dependentTaskId = id("task-dependent");
  const prerequisiteTaskId = id("task-prerequisite");
  const timestamp = new Date("2026-09-08T00:00:00.000Z");

  const restoreGeneration = await database().$transaction(async (transaction) => {
    const current = await transaction.restoreGeneration.findFirst({
      where: { isCurrent: true },
      select: { generation: true },
    });
    assert.ok(current, "The dedicated database must have a current restore generation.");

    await execute(
      transaction,
      "INSERT INTO users (user_id, github_numeric_id, github_account_name, updated_at) VALUES ($1, $2, $3, $4)",
      userId,
      BigInt(Date.now()) * 1000n + BigInt(process.pid % 1000) + BigInt(fixtureSequence),
      userId,
      timestamp,
    );
    await execute(
      transaction,
      "INSERT INTO projects (project_id, name, created_by_user_id, updated_at) VALUES ($1, $2, $3, $4)",
      projectId,
      projectId,
      userId,
      timestamp,
    );
    await execute(
      transaction,
      "INSERT INTO requests (request_id, project_id, requester_user_id, status, updated_at) VALUES ($1, $2, $3, 'APPROVED', $4)",
      requestId,
      projectId,
      userId,
      timestamp,
    );
    await execute(
      transaction,
      "INSERT INTO contract_roots (contract_root_id, project_id, request_id, requester_user_id) VALUES ($1, $2, $3, $4)",
      contractRootId,
      projectId,
      requestId,
      userId,
    );
    const emptyObject = JSON.stringify({});
    const emptyArray = JSON.stringify([]);
    await execute(
      transaction,
      "INSERT INTO contract_versions (contract_version_id, project_id, contract_root_id, version_number, goal, acceptance_criteria, scope, forbidden_scope, constraints, non_goals, validation_requirements, known_risks, human_gate_conditions, evidence_refs, content_digest, created_by_user_id) VALUES ($1, $2, $3, 1, 'Queue integration fixture', $4::jsonb, $4::jsonb, $4::jsonb, $4::jsonb, $4::jsonb, $4::jsonb, $4::jsonb, $4::jsonb, $5::jsonb, $6, $7)",
      contractVersionId,
      projectId,
      contractRootId,
      emptyObject,
      emptyArray,
      `awop-06-05-digest-${fixtureSequence}`,
      userId,
    );
    await execute(
      transaction,
      "INSERT INTO approvals (approval_id, project_id, contract_version_id, requester_user_id, decision, decided_at) VALUES ($1, $2, $3, $4, 'APPROVED', $5)",
      approvalId,
      projectId,
      contractVersionId,
      userId,
      timestamp,
    );
    await execute(
      transaction,
      "INSERT INTO task_plans (task_plan_id, project_id, request_id, approved_contract_version_id, revision_number, status, scope, created_by_user_id, updated_at) VALUES ($1, $2, $3, $4, 1, 'READY', $5::jsonb, $6, $7)",
      taskPlanId,
      projectId,
      requestId,
      contractVersionId,
      emptyObject,
      userId,
      timestamp,
    );
    for (const [candidateTaskId, title, displayState] of [
      [taskId, "Queue first", "READY"],
      [dependentTaskId, "Queue dependent", "READY"],
      [prerequisiteTaskId, "Queue prerequisite", "IN_PROGRESS"],
    ] as const) {
      await execute(
        transaction,
        "INSERT INTO tasks (task_id, project_id, task_plan_id, title, task_kind, display_state, scope, created_by_user_id, updated_at) VALUES ($1, $2, $3, $4, 'IMPLEMENT', $5, $6::jsonb, $7, $8)",
        candidateTaskId,
        projectId,
        taskPlanId,
        title,
        displayState,
        emptyObject,
        userId,
        timestamp,
      );
    }
    await execute(
      transaction,
      "INSERT INTO task_dependencies (project_id, task_id, depends_on_task_id, dependency_kind, created_by_user_id, created_at) VALUES ($1, $2, $3, 'FINISH_TO_START', $4, $5)",
      projectId,
      dependentTaskId,
      prerequisiteTaskId,
      userId,
      timestamp,
    );
    return current.generation;
  });

  return {
    projectId,
    userId,
    taskId,
    dependentTaskId,
    prerequisiteTaskId,
    projectContext: createProjectContext(projectId),
    restoreGeneration,
  };
}

async function deleteFixture(fixture: Fixture): Promise<void> {
  await database().$transaction(async (transaction) => {
    for (const table of ["task_dependencies", "task_queue_entries", "tasks", "task_plans", "approvals", "contract_versions", "contract_roots", "requests", "projects"]) {
      await execute(transaction, `DELETE FROM ${table} WHERE project_id = $1`, fixture.projectId);
    }
    await execute(transaction, "DELETE FROM users WHERE user_id = $1", fixture.userId);
  });
}

const noConflict: QueueConflictProjection = Object.freeze({
  eligible: true,
  state: "ELIGIBLE",
  reasonCode: "NO_CONFLICT",
  decisionResult: "NO_CONFLICT",
  conflictDecisionId: "queue-integration-no-conflict",
  decisionVersion: 0,
  targetNodeIds: Object.freeze([]),
  conflictingTaskIds: Object.freeze([]),
  reason: "No conflict.",
  releaseCondition: "None.",
});

function state(value: string): QueueTaskState {
  assert.ok(QUEUE_TASK_STATES.includes(value as QueueTaskState));
  return value as QueueTaskState;
}

async function currentProjections(
  fixture: Fixture,
  repository: ReturnType<typeof createQueueRepository>,
): Promise<readonly QueueTaskProjection[]> {
  const [tasks, dependencies, queueEntries] = await Promise.all([
    database().task.findMany({
      where: { projectId: fixture.projectId },
      select: { taskId: true, displayState: true },
    }),
    database().taskDependency.findMany({
      where: { projectId: fixture.projectId },
      select: { taskId: true, dependsOnTaskId: true },
    }),
    repository.listQueuedEntries({ projectContext: fixture.projectContext }),
  ]);
  const stateByTaskId = new Map(tasks.map((task) => [task.taskId, state(task.displayState)]));
  const queueByTaskId = new Map(queueEntries.map((entry) => [entry.taskId, entry]));
  return Object.freeze(
    tasks
      .map((task): QueueTaskProjection | null => {
        const queueEntry = queueByTaskId.get(parseTaskId(task.taskId));
        if (queueEntry === undefined) return null;
        const taskId = parseTaskId(task.taskId);
        return {
          projectId: parseProjectId(fixture.projectId),
          taskId,
          displayState: state(task.displayState),
          accessMode: "READ",
          targetIds: [],
          queueEntry,
          dependencies: dependencies
            .filter((dependency) => dependency.taskId === task.taskId)
            .map((dependency) => ({
              projectId: parseProjectId(fixture.projectId),
              taskId,
              dependsOnTaskId: parseTaskId(dependency.dependsOnTaskId),
              displayState: stateByTaskId.get(dependency.dependsOnTaskId) ?? "CANCELED",
            })),
          conflict: noConflict,
          manuallyHeld: false,
          blockedBeforeQueue: false,
        };
      })
      .filter((task): task is QueueTaskProjection => task !== null),
  );
}

let fixture: Fixture | undefined;

before(async () => {
  if (!databaseEnabled) return;
  assert.ok(testDatabaseUrl);
  prisma = new PrismaClient({ datasources: { db: { url: testDatabaseUrl } } });
  await prisma.$connect();
  fixture = await createFixture();
});

after(async () => {
  if (prisma === undefined) return;
  if (fixture !== undefined) await deleteFixture(fixture);
  await prisma.$disconnect();
});

test("serializes simultaneous approved Queue inserts with unique FIFO sequence values", async (context) => {
  if (!databaseEnabled) return context.skip("Set RUN_DATABASE_INTEGRATION=1 with a dedicated local awop_test database.");
  assert.ok(fixture);
  const timestamp = new Date("2026-09-08T01:00:00.000Z");
  const backdated = new Date("2020-01-01T00:00:00.000Z");
  const clockedRepository = createQueueRepository(database(), { clock: () => timestamp });
  const [first, second] = await Promise.all([
    clockedRepository.enqueueApprovedTask({
      projectContext: fixture.projectContext,
      taskId: fixture.taskId,
      queueEntryId: id("queue-first"),
      restoreGeneration: fixture.restoreGeneration,
      eligibleAt: backdated,
      enqueuedAt: backdated,
    }),
    clockedRepository.enqueueApprovedTask({
      projectContext: fixture.projectContext,
      taskId: fixture.dependentTaskId,
      queueEntryId: id("queue-dependent"),
      restoreGeneration: fixture.restoreGeneration,
      eligibleAt: backdated,
      enqueuedAt: backdated,
    }),
  ]);
  assert.notEqual(first.queueSequence, second.queueSequence);
  assert.equal(first.enqueuedAt.toISOString(), timestamp.toISOString());
  assert.equal(second.enqueuedAt.toISOString(), timestamp.toISOString());
  assert.equal(first.eligibleAt.toISOString(), timestamp.toISOString());
  assert.equal(second.eligibleAt.toISOString(), timestamp.toISOString());
  const rows = await clockedRepository.listQueuedEntries({ projectContext: fixture.projectContext });
  assert.deepEqual(rows.map((row) => row.queueSequence), [...rows].sort((left, right) => Number(left.queueSequence - right.queueSequence)).map((row) => row.queueSequence));
});

test("rereads dependency state after completion, preserves FIFO timestamp, and requeues a manual hold at the tail", async (context) => {
  if (!databaseEnabled) return context.skip("Set RUN_DATABASE_INTEGRATION=1 with a dedicated local awop_test database.");
  assert.ok(fixture);
  const repository = createQueueRepository(database(), {
    clock: () => new Date("2026-09-08T03:00:00.000Z"),
  });
  const initial = await currentProjections(fixture, repository);
  const waiting = evaluateQueue({
    projectId: parseProjectId(fixture.projectId),
    now: new Date("2026-09-08T02:00:00.000Z"),
    tasks: initial,
  }).find((entry) => entry.taskId === fixture.dependentTaskId);
  assert.ok(waiting);
  assert.equal(waiting.waitingReason?.code, "DEPENDENCY_INCOMPLETE");
  const originalTimestamp = waiting.enqueuedAt.toISOString();

  await database().task.update({
    where: { projectId_taskId: { projectId: fixture.projectId, taskId: fixture.prerequisiteTaskId } },
    data: { displayState: "DONE" },
  });
  const completed = await currentProjections(fixture, repository);
  const reevaluated = evaluateQueue({
    projectId: parseProjectId(fixture.projectId),
    now: new Date("2026-09-08T02:00:00.000Z"),
    tasks: completed,
  }).find((entry) => entry.taskId === fixture.dependentTaskId);
  assert.ok(reevaluated);
  assert.equal(reevaluated.eligible, true);
  assert.equal(reevaluated.enqueuedAt.toISOString(), originalTimestamp);

  const dependentEntry = completed.find((task) => task.taskId === fixture.dependentTaskId)?.queueEntry;
  assert.ok(dependentEntry);
  const requeued = await repository.requeueAtTail({
    projectContext: fixture.projectContext,
    taskId: fixture.dependentTaskId,
    queueEntryId: dependentEntry.queueEntryId,
    restoreGeneration: fixture.restoreGeneration,
    reason: "MANUAL_HOLD",
    requeuedAt: new Date("2020-01-01T00:00:00.000Z"),
  });
  assert.equal(requeued.enqueuedAt.toISOString(), "2026-09-08T03:00:00.000Z");
  assert.equal(requeued.eligibleAt.toISOString(), "2026-09-08T03:00:00.000Z");
  assert.ok(requeued.queueSequence > dependentEntry.queueSequence);
  const queued = await repository.listQueuedEntries({ projectContext: fixture.projectContext });
  assert.equal(queued.some((entry) => entry.queueEntryId === dependentEntry.queueEntryId), false);
  assert.equal(queued.some((entry) => entry.queueEntryId === requeued.queueEntryId), true);

  await database().task.update({
    where: { projectId_taskId: { projectId: fixture.projectId, taskId: fixture.prerequisiteTaskId } },
    data: { displayState: "CANCELED" },
  });
  const canceled = evaluateQueue({
    projectId: parseProjectId(fixture.projectId),
    now: new Date("2026-09-08T04:00:00.000Z"),
    tasks: await currentProjections(fixture, repository),
  }).find((entry) => entry.taskId === fixture.dependentTaskId);
  assert.ok(canceled);
  assert.equal(canceled.waitingReason?.code, "DEPENDENCY_CANCELED");
});

test("rejects concurrent duplicate active Queue rows without leaving an orphan or sequence gap", async (context) => {
  if (!databaseEnabled) return context.skip("Set RUN_DATABASE_INTEGRATION=1 with a dedicated local awop_test database.");
  assert.ok(fixture);
  const repository = createQueueRepository(database(), {
    clock: () => new Date("2026-09-08T04:00:00.000Z"),
  });
  const backdated = new Date("2020-01-01T00:00:00.000Z");
  const results = await Promise.allSettled([
    repository.enqueueApprovedTask({
      projectContext: fixture.projectContext,
      taskId: fixture.taskId,
      queueEntryId: id("duplicate-a"),
      restoreGeneration: fixture.restoreGeneration,
      eligibleAt: backdated,
      enqueuedAt: backdated,
    }),
    repository.enqueueApprovedTask({
      projectContext: fixture.projectContext,
      taskId: fixture.taskId,
      queueEntryId: id("duplicate-b"),
      restoreGeneration: fixture.restoreGeneration,
      eligibleAt: backdated,
      enqueuedAt: backdated,
    }),
  ]);

  assert.equal(results.every((result) => result.status === "rejected"), true);
  for (const result of results) {
    if (result.status === "rejected") {
      assert.ok(result.reason instanceof QueueRepositoryError);
      assert.equal(result.reason.code, "QUEUE_REPOSITORY_INVARIANT_VIOLATION");
    }
  }

  const rows = await database().taskQueueEntry.findMany({
    where: { projectId: fixture.projectId, taskId: fixture.taskId },
    select: { queueEntryId: true, queueSequence: true, status: true },
  });
  assert.equal(rows.filter((row) => row.status === "QUEUED").length, 1);
  assert.equal(new Set(rows.map((row) => row.queueSequence.toString())).size, rows.length);

  const indexes = await database().$queryRaw<Array<{ index_name: string; index_definition: string }>>(Prisma.sql`
    SELECT indexname AS index_name, indexdef AS index_definition
    FROM pg_indexes
    WHERE schemaname = current_schema()
      AND tablename = 'task_queue_entries'
      AND indexname = 'task_queue_entries_queued_task_key'
  `);
  assert.equal(indexes.length, 1);
  assert.match(indexes[0]?.index_definition ?? "", /status.*QUEUED/u);
});
