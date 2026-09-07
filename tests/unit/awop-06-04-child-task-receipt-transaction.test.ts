import assert from "node:assert/strict";
import test from "node:test";
import type { PrismaClient } from "@prisma/client";

import { createProjectContext } from "@/src/control-server/persistence/project-context.js";
import {
  CLAIM_RESERVATION_INELIGIBLE_CODE,
  CLAIM_RESERVATION_PERSISTENCE_CODE,
  type ClaimReservationInput,
} from "@/src/control-server/task-assignment/claim-reservation/claim-reservation-transaction.js";
import {
  CHILD_TASK_RECEIPT_INVALID_INPUT_CODE,
  receiveTaskGroupChildrenInTransaction,
  CHILD_TASK_RECEIPT_PROJECT_SCOPE_CODE,
} from "@/src/control-server/task-assignment/task-group/child-task-receipt-transaction.js";
import {
  selectRunnerForTaskReceipt,
  type RunnerSelectionBinding,
} from "@/src/control-server/task-assignment/runner-selection/runner-selection.js";
import type { EligibilityInput } from "@/src/control-server/task-assignment/eligibility-input-predicate.js";

const PROJECT_ID = "project-06-04-unit";
const GROUP_ID = "group-06-04-unit";
const REPOSITORY_ID = "repository-06-04-unit";
const RESTORE_GENERATION = 4;
const PAYLOAD_DIGEST = `sha256:${"6".repeat(64)}`;

type TaskState = {
  displayState: "READY" | "IN_PROGRESS";
  taskVersion: number;
  queueStatus: "QUEUED" | "DEQUEUED";
  queueVersion: number;
};

type ReceiptState = {
  tasks: Map<string, TaskState>;
  assigneeUserIds: Map<string, string | null>;
  claims: Array<Record<string, unknown>>;
  leases: Array<Record<string, unknown>>;
  reservations: Array<Record<string, unknown>>;
  executions: Array<Record<string, unknown>>;
  outboxes: Array<Record<string, unknown>>;
};

type HarnessOptions = Readonly<{
  failExecutionForTaskId?: string;
  failTaskReadForTaskId?: string;
  assigneeUserIds?: ReadonlyMap<string, string | null>;
}>;

type Harness = Readonly<{
  client: PrismaClient;
  state: ReceiptState;
  transactionCalls: () => number;
}>;

function createHarness(
  taskIds: readonly string[],
  options: HarnessOptions = {},
): Harness {
  const state: ReceiptState = {
    tasks: new Map(
      taskIds.map((taskId) => [
        taskId,
        {
          displayState: "READY",
          taskVersion: 0,
          queueStatus: "QUEUED",
          queueVersion: 0,
        },
      ]),
    ),
    assigneeUserIds: new Map(
      taskIds.map((taskId) => [
        taskId,
        options.assigneeUserIds?.get(taskId) ?? null,
      ]),
    ),
    claims: [],
    leases: [],
    reservations: [],
    executions: [],
    outboxes: [],
  };
  let calls = 0;

  const snapshot = (): ReceiptState => ({
    tasks: new Map(
      [...state.tasks].map(([taskId, task]) => [taskId, { ...task }]),
    ),
    assigneeUserIds: new Map(state.assigneeUserIds),
    claims: state.claims.map((row) => ({ ...row })),
    leases: state.leases.map((row) => ({ ...row })),
    reservations: state.reservations.map((row) => ({ ...row })),
    executions: state.executions.map((row) => ({ ...row })),
    outboxes: state.outboxes.map((row) => ({ ...row })),
  });

  const restore = (saved: ReceiptState): void => {
    state.tasks = new Map(
      [...saved.tasks].map(([taskId, task]) => [taskId, { ...task }]),
    );
    state.assigneeUserIds = new Map(saved.assigneeUserIds);
    state.claims = saved.claims.map((row) => ({ ...row }));
    state.leases = saved.leases.map((row) => ({ ...row }));
    state.reservations = saved.reservations.map((row) => ({ ...row }));
    state.executions = saved.executions.map((row) => ({ ...row }));
    state.outboxes = saved.outboxes.map((row) => ({ ...row }));
  };

  const transaction = {
    $queryRaw: async () => [],
    changeReservation: {
      findMany: async () =>
        state.reservations.map((row) => ({
          range: row.range,
          reservationKind: row.reservationKind,
        })),
      create: async ({ data }: { data: Record<string, unknown> }) => {
        state.reservations.push({ ...data });
        return data;
      },
    },
    task: {
      findUnique: async ({
        where,
      }: {
        where: { projectId_taskId: { taskId: string } };
      }) => {
        const taskId = where.projectId_taskId.taskId;
        if (taskId === options.failTaskReadForTaskId) {
          throw new Error("synthetic task read failure");
        }
        if (!state.tasks.has(taskId)) return null;
        return {
          projectId: PROJECT_ID,
          taskId,
          taskGroupId: GROUP_ID,
          assigneeUserId: state.assigneeUserIds.get(taskId) ?? null,
        };
      },
      updateMany: async ({
        where,
      }: {
        where: { taskId: string; version: number; displayState: string };
      }) => {
        const task = state.tasks.get(where.taskId);
        if (
          task === undefined ||
          task.displayState !== where.displayState ||
          task.taskVersion !== where.version
        ) {
          return { count: 0 };
        }
        task.displayState = "IN_PROGRESS";
        task.taskVersion += 1;
        return { count: 1 };
      },
    },
    taskQueueEntry: {
      updateMany: async ({
        where,
      }: {
        where: { taskId: string; version: number; status: string };
      }) => {
        const task = state.tasks.get(where.taskId);
        if (
          task === undefined ||
          task.queueStatus !== where.status ||
          task.queueVersion !== where.version
        ) {
          return { count: 0 };
        }
        task.queueStatus = "DEQUEUED";
        task.queueVersion += 1;
        return { count: 1 };
      },
    },
    claim: {
      create: async ({ data }: { data: Record<string, unknown> }) => {
        state.claims.push({ ...data });
        return data;
      },
    },
    lease: {
      create: async ({ data }: { data: Record<string, unknown> }) => {
        state.leases.push({ ...data });
        return data;
      },
    },
    execution: {
      create: async ({ data }: { data: Record<string, unknown> }) => {
        if (data.taskId === options.failExecutionForTaskId) {
          throw new Error("synthetic child execution failure");
        }
        state.executions.push({ ...data });
        return data;
      },
    },
    commandOutbox: {
      create: async ({ data }: { data: Record<string, unknown> }) => {
        state.outboxes.push({ ...data });
        return data;
      },
    },
  };

  const client = {
    $transaction: async (
      callback: (value: unknown) => Promise<unknown>,
      _options?: unknown,
    ) => {
      void _options;
      calls += 1;
      const saved = snapshot();
      try {
        return await callback(transaction);
      } catch (error: unknown) {
        restore(saved);
        throw error;
      }
    },
  } as unknown as PrismaClient;

  return { client, state, transactionCalls: () => calls };
}

type EligibilityOptions = Readonly<{
  assigneeUserId?: string | null;
  roleKey?: "MEMBER" | "VIEWER";
  permissionEnabled?: boolean;
  taskGroupId?: string | null;
  taskGroupProjectionId?: string;
}>;

function eligibility(
  taskId: string,
  userId: string,
  runnerId: string,
  runnerSessionId: string,
  options: EligibilityOptions = {},
): unknown {
  const roleKey = options.roleKey ?? "MEMBER";
  const taskGroupId = options.taskGroupId === undefined
    ? GROUP_ID
    : options.taskGroupId;
  const taskGroupProjectionId = options.taskGroupProjectionId ?? GROUP_ID;
  const inputVersion = {
    membership: 0,
    permission: 0,
    task: 0,
    taskGroup: taskGroupId === null ? null : 0,
    dependencies: 0,
    conflictDecision: 0,
    map: 0,
    queue: 0,
    runner: 0,
    runnerSession: 0,
    restoreGeneration: RESTORE_GENERATION,
    binding: 0,
    adapter: 0,
    executionLimits: 0,
    executionSlots: 0,
  };
  const decision = {
    schemaVersion: 1,
    conflictDecisionId: `decision-${taskId}`,
    projectId: PROJECT_ID,
    result: "NO_CONFLICT",
    reason: "No conflict",
    releaseCondition: "none",
    evidence: {},
    conflictingTaskIds: [],
    targetNodeIds: [],
    decidedBy: userId,
    decidedAt: new Date("2026-09-07T00:00:00.000Z"),
    inputSnapshotId: `snapshot-${taskId}`,
    inputSnapshotHash: `snapshot-hash-${taskId}`,
    version: 0,
  };
  return {
    projectId: PROJECT_ID,
    actorUserId: userId,
    inputVersion,
    task: {
      projectId: PROJECT_ID,
      taskId,
      displayState: "READY",
      assigneeUserId: options.assigneeUserId === undefined
        ? userId
        : options.assigneeUserId,
      taskGroupId,
      version: 0,
    },
    membership: {
      projectId: PROJECT_ID,
      userId,
      roleKey,
      status: "ACTIVE",
      leftAt: null,
      version: 0,
    },
    permission: {
      projectId: PROJECT_ID,
      roleKey,
      operationKey: "TASK_RECEIVE",
      enabled: options.permissionEnabled ?? roleKey !== "VIEWER",
      version: 0,
    },
    dependencies: [],
    taskGroup: taskGroupId === null
      ? null
      : {
          projectId: PROJECT_ID,
          taskGroupId: taskGroupProjectionId,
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
      mapVersionId: `map-${taskId}`,
      projectId: PROJECT_ID,
      repositoryId: REPOSITORY_ID,
      versionNumber: 1,
      mapKind: "CODE",
      status: "CURRENT",
      version: 0,
    },
    queue: {
      projectId: PROJECT_ID,
      taskId,
      status: "QUEUED",
      queueSequence: 1,
      queuePosition: 0,
      eligibleAtReached: true,
      isNext: true,
      version: 0,
    },
    repositoryId: REPOSITORY_ID,
    runner: {
      runnerId,
      ownerUserId: userId,
      availability: {
        runnerId,
        status: "AVAILABLE",
        version: 0,
        taskReceiptAllowed: true,
      },
      session: {
        runnerId,
        sessionId: runnerSessionId,
        restoreGeneration: RESTORE_GENERATION,
        active: true,
        version: 0,
      },
      binding: {
        projectId: PROJECT_ID,
        repositoryId: REPOSITORY_ID,
        runnerId,
        ownerUserId: userId,
        status: "ALLOWED",
        repositoryStatus: "ACTIVE",
        runnerStatus: "AVAILABLE",
        runnerBindingStatus: "ACTIVE",
        version: 0,
      },
      adapter: {
        projectId: PROJECT_ID,
        repositoryId: REPOSITORY_ID,
        runnerId,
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

function bindingFor(input: unknown): RunnerSelectionBinding {
  const selection = selectRunnerForTaskReceipt([
    input as EligibilityInput,
  ]);
  assert.equal(selection.outcome, "SELECTED");
  return selection.binding;
}

function childInput(
  taskId: string,
  userId: string,
  runnerId: string,
  runnerSessionId: string,
  suffix: string,
  inputEligibility: unknown,
  overrides: Readonly<{ projectContext?: unknown; commandId?: string }> = {},
): ClaimReservationInput {
  return {
    projectContext: overrides.projectContext ?? createProjectContext(PROJECT_ID),
    actorUserId: userId,
    runnerSelectionBinding: bindingFor(inputEligibility),
    claimId: `claim-${suffix}`,
    leaseId: `lease-${suffix}`,
    changeReservationId: `reservation-${suffix}`,
    executionId: `execution-${suffix}`,
    contractVersionId: `contract-${suffix}`,
    attemptNumber: 1,
    reservationKind: "WRITE",
    range: [{ path: `src/${taskId}.ts` }],
    baseCommitSha: `base-${suffix}`,
    command: {
      commandId: overrides.commandId ?? `command-${suffix}`,
      operationId: `operation-${suffix}`,
      commandKind: "START",
      schemaVersion: 1,
      payloadDigest: PAYLOAD_DIGEST,
      safeParameters: { taskId },
      sequence: 0,
    },
  };
}

function optionsFor(
  projections: ReadonlyMap<string, unknown>,
): {
  readEligibility: (
    _transaction: unknown,
    context: Readonly<{ taskId: string }>,
  ) => Promise<unknown>;
} {
  return {
    readEligibility: async (_transaction, context) =>
      projections.get(context.taskId),
  };
}

test("returns no assignee for an invalid child", async () => {
  const harness = createHarness([]);
  const result = await receiveTaskGroupChildrenInTransaction(
    harness.client,
    {
      projectContext: createProjectContext(PROJECT_ID),
      taskGroupId: GROUP_ID,
      children: [null as unknown as ClaimReservationInput],
    },
    optionsFor(new Map()),
  );

  const rejected = result.children[0];
  assert.equal(rejected?.outcome, "REJECTED");
  if (rejected?.outcome === "REJECTED") {
    assert.equal(rejected.code, CHILD_TASK_RECEIPT_INVALID_INPUT_CODE);
    assert.equal(rejected.assigneeUserId, null);
  }
  assert.equal(harness.transactionCalls(), 0);
});

test("receives children with different explicit assignees and records each result", async () => {
  const taskA = "task-06-04-a";
  const taskB = "task-06-04-b";
  const projectionA = eligibility(taskA, "user-06-04-a", "runner-06-04-a", "session-06-04-a");
  const projectionB = eligibility(taskB, "user-06-04-b", "runner-06-04-b", "session-06-04-b");
  const harness = createHarness([taskA, taskB], {
    assigneeUserIds: new Map([
      [taskA, "user-06-04-a"],
      [taskB, "user-06-04-b"],
    ]),
  });
  const result = await receiveTaskGroupChildrenInTransaction(
    harness.client,
    {
      projectContext: createProjectContext(PROJECT_ID),
      taskGroupId: GROUP_ID,
      children: [
        childInput(taskA, "user-06-04-a", "runner-06-04-a", "session-06-04-a", "a", projectionA),
        childInput(taskB, "user-06-04-b", "runner-06-04-b", "session-06-04-b", "b", projectionB),
      ],
    },
    optionsFor(new Map([[taskA, projectionA], [taskB, projectionB]])),
  );

  assert.equal(result.receivedCount, 2);
  assert.equal(result.rejectedCount, 0);
  assert.deepEqual(
    result.children.map((child) =>
      child.outcome === "RECEIVED"
        ? [child.outcome, child.taskId, child.assigneeUserId]
        : [child.outcome, child.taskId, child.code],
    ),
    [
      ["RECEIVED", taskA, "user-06-04-a"],
      ["RECEIVED", taskB, "user-06-04-b"],
    ],
  );
  assert.equal(harness.transactionCalls(), 2);
  assert.equal(harness.state.claims.length, 2);
  assert.equal(harness.state.leases.length, 2);
  assert.equal(harness.state.reservations.length, 2);
  assert.equal(harness.state.executions.length, 2);
  assert.equal(harness.state.outboxes.length, 2);
});

test("returns the current Task Assignee when another user requests a child", async () => {
  const taskId = "task-06-04-other-user";
  const requestedUserId = "user-06-04-requester";
  const assignedUserId = "user-06-04-assignee";
  const bindingProjection = eligibility(
    taskId,
    requestedUserId,
    "runner-06-04-other-user",
    "session-06-04-other-user",
  );
  const harness = createHarness([taskId], {
    assigneeUserIds: new Map([[taskId, assignedUserId]]),
  });
  const result = await receiveTaskGroupChildrenInTransaction(
    harness.client,
    {
      projectContext: createProjectContext(PROJECT_ID),
      taskGroupId: GROUP_ID,
      children: [
        childInput(
          taskId,
          requestedUserId,
          "runner-06-04-other-user",
          "session-06-04-other-user",
          "other-user",
          bindingProjection,
        ),
      ],
    },
    optionsFor(new Map([[taskId, bindingProjection]])),
  );

  assert.equal(result.taskGroupId, GROUP_ID);
  assert.equal(result.children.length, 1);
  const rejected = result.children[0];
  assert.equal(rejected?.outcome, "REJECTED");
  if (rejected?.outcome === "REJECTED") {
    assert.equal(rejected.assigneeUserId, assignedUserId);
    const reason = rejected.reasons.find(
      (item) => item.code === "ASSIGNEE_MISMATCH",
    );
    assert.equal(reason?.nextOperator, "PROJECT_ADMIN_OR_MEMBER");
    assert.notEqual(reason?.releaseCondition.trim(), "");
    assert.ok((reason?.resolutionSteps.length ?? 0) >= 2);
  }
  assert.equal(harness.state.claims.length, 0);
});

test("returns the conflict reason without creating a child receipt", async () => {
  const taskId = "task-06-04-conflict";
  const userId = "user-06-04-conflict";
  const bindingProjection = eligibility(
    taskId,
    userId,
    "runner-06-04-conflict",
    "session-06-04-conflict",
  );
  const conflictProjection = {
    ...(bindingProjection as Record<string, unknown>),
    conflict: {
      ...((bindingProjection as Record<string, unknown>).conflict as Record<
        string,
        unknown
      >),
      eligible: false,
      state: "BLOCKED",
      reasonCode: "CONFIRMED_CONFLICT",
      requiresReevaluation: false,
    },
  };
  const harness = createHarness([taskId], {
    assigneeUserIds: new Map([[taskId, userId]]),
  });
  const result = await receiveTaskGroupChildrenInTransaction(
    harness.client,
    {
      projectContext: createProjectContext(PROJECT_ID),
      taskGroupId: GROUP_ID,
      children: [
        childInput(
          taskId,
          userId,
          "runner-06-04-conflict",
          "session-06-04-conflict",
          "conflict",
          bindingProjection,
        ),
      ],
    },
    optionsFor(new Map([[taskId, conflictProjection]])),
  );

  const rejected = result.children[0];
  assert.equal(rejected?.outcome, "REJECTED");
  if (rejected?.outcome === "REJECTED") {
    const reason = rejected.reasons.find(
      (item) => item.code === "CONFLICT_NOT_ELIGIBLE",
    );
    assert.equal(reason?.conflictReasonCode, "CONFIRMED_CONFLICT");
    assert.equal(reason?.nextOperator, "CONFLICT_REVIEWER");
  }
  assert.equal(harness.state.claims.length, 0);
  assert.equal(harness.state.reservations.length, 0);
});

test("returns no assignee when reading the Task fails", async () => {
  const taskId = "task-06-04-read-failure";
  const requestedUserId = "user-06-04-read-requester";
  const assignedUserId = "user-06-04-read-assignee";
  const projection = eligibility(
    taskId,
    requestedUserId,
    "runner-06-04-read-failure",
    "session-06-04-read-failure",
  );
  const harness = createHarness([taskId], {
    assigneeUserIds: new Map([[taskId, assignedUserId]]),
    failTaskReadForTaskId: taskId,
  });
  const result = await receiveTaskGroupChildrenInTransaction(
    harness.client,
    {
      projectContext: createProjectContext(PROJECT_ID),
      taskGroupId: GROUP_ID,
      children: [
        childInput(
          taskId,
          requestedUserId,
          "runner-06-04-read-failure",
          "session-06-04-read-failure",
          "read-failure",
          projection,
        ),
      ],
    },
    optionsFor(new Map([[taskId, projection]])),
  );

  const rejected = result.children[0];
  assert.equal(rejected?.outcome, "REJECTED");
  if (rejected?.outcome === "REJECTED") {
    assert.equal(rejected.code, CLAIM_RESERVATION_PERSISTENCE_CODE);
    assert.equal(rejected.assigneeUserId, null);
  }
  assert.equal(harness.state.claims.length, 0);
});

test("allows the same explicit assignee on multiple children without a group assignment", async () => {
  const taskA = "task-06-04-same-a";
  const taskB = "task-06-04-same-b";
  const userId = "user-06-04-same";
  const projectionA = eligibility(taskA, userId, "runner-06-04-same-a", "session-06-04-same-a");
  const projectionB = eligibility(taskB, userId, "runner-06-04-same-b", "session-06-04-same-b");
  const harness = createHarness([taskA, taskB], {
    assigneeUserIds: new Map([
      [taskA, userId],
      [taskB, userId],
    ]),
  });
  const result = await receiveTaskGroupChildrenInTransaction(
    harness.client,
    {
      projectContext: createProjectContext(PROJECT_ID),
      taskGroupId: GROUP_ID,
      children: [
        childInput(taskA, userId, "runner-06-04-same-a", "session-06-04-same-a", "same-a", projectionA),
        childInput(taskB, userId, "runner-06-04-same-b", "session-06-04-same-b", "same-b", projectionB),
      ],
    },
    optionsFor(new Map([[taskA, projectionA], [taskB, projectionB]])),
  );

  assert.deepEqual(result.children.map((child) => child.outcome), ["RECEIVED", "RECEIVED"]);
  assert.equal(harness.state.claims.some((claim) => "taskGroupId" in claim), false);
});

test("does not split one same-Repository child into synthetic children", async () => {
  const taskId = "task-06-04-unsplit";
  const userId = "user-06-04-unsplit";
  const projection = eligibility(
    taskId,
    userId,
    "runner-06-04-unsplit",
    "session-06-04-unsplit",
  );
  const harness = createHarness([taskId], {
    assigneeUserIds: new Map([[taskId, userId]]),
  });
  const result = await receiveTaskGroupChildrenInTransaction(
    harness.client,
    {
      projectContext: createProjectContext(PROJECT_ID),
      taskGroupId: GROUP_ID,
      children: [
        childInput(
          taskId,
          userId,
          "runner-06-04-unsplit",
          "session-06-04-unsplit",
          "unsplit",
          projection,
        ),
      ],
    },
    optionsFor(new Map([[taskId, projection]])),
  );

  assert.equal(result.children.length, 1);
  assert.equal(result.receivedCount, 1);
  assert.equal(harness.transactionCalls(), 1);
  assert.equal(harness.state.claims.length, 1);
  assert.equal(harness.state.claims[0]?.taskId, taskId);
});

test("keeps a rejected unassigned child independent from a received sibling", async () => {
  const taskA = "task-06-04-unassigned";
  const taskB = "task-06-04-valid";
  const bindingProjectionA = eligibility(
    taskA,
    "user-06-04-unassigned",
    "runner-06-04-unassigned",
    "session-06-04-unassigned",
  );
  const projectionB = eligibility(taskB, "user-06-04-valid", "runner-06-04-valid", "session-06-04-valid");
  const harness = createHarness([taskA, taskB], {
    assigneeUserIds: new Map([
      [taskA, null],
      [taskB, "user-06-04-valid"],
    ]),
  });
  const result = await receiveTaskGroupChildrenInTransaction(
    harness.client,
    {
      projectContext: createProjectContext(PROJECT_ID),
      taskGroupId: GROUP_ID,
      children: [
        childInput(taskA, "user-06-04-unassigned", "runner-06-04-unassigned", "session-06-04-unassigned", "unassigned", bindingProjectionA),
        childInput(taskB, "user-06-04-valid", "runner-06-04-valid", "session-06-04-valid", "valid", projectionB),
      ],
    },
    optionsFor(new Map([[taskA, bindingProjectionA], [taskB, projectionB]])),
  );

  assert.deepEqual(
    result.children.map((child) => child.outcome),
    ["REJECTED", "RECEIVED"],
  );
  const rejected = result.children[0];
  assert.equal(rejected?.outcome, "REJECTED");
  if (rejected?.outcome === "REJECTED") {
    assert.equal(rejected.code, CLAIM_RESERVATION_INELIGIBLE_CODE);
    assert.equal(rejected.assigneeUserId, null);
    assert.ok(rejected.reasons.some((item) => item.code === "ASSIGNEE_REQUIRED"));
    assert.equal(rejected.rolledBack, true);
  }
  assert.equal(harness.state.claims.length, 1);
  assert.equal(harness.state.claims[0]?.taskId, taskB);
  assert.deepEqual(harness.state.tasks.get(taskA), {
    displayState: "READY",
    taskVersion: 0,
    queueStatus: "QUEUED",
    queueVersion: 0,
  });
});

test("rejects a Viewer child with an independent reason and no receipt writes", async () => {
  const taskA = "task-06-04-viewer";
  const userId = "user-06-04-viewer";
  const runnerId = "runner-06-04-viewer";
  const sessionId = "session-06-04-viewer";
  const bindingProjection = eligibility(taskA, userId, runnerId, sessionId);
  const viewerProjection = eligibility(taskA, userId, runnerId, sessionId, {
    roleKey: "VIEWER",
    permissionEnabled: false,
  });
  const harness = createHarness([taskA], {
    assigneeUserIds: new Map([[taskA, userId]]),
  });
  const result = await receiveTaskGroupChildrenInTransaction(
    harness.client,
    {
      projectContext: createProjectContext(PROJECT_ID),
      taskGroupId: GROUP_ID,
      children: [
        childInput(taskA, userId, runnerId, sessionId, "viewer", bindingProjection),
      ],
    },
    optionsFor(new Map([[taskA, viewerProjection]])),
  );

  assert.deepEqual(result.children.map((child) => child.outcome), ["REJECTED"]);
  const rejected = result.children[0];
  assert.equal(rejected?.outcome, "REJECTED");
  if (rejected?.outcome === "REJECTED") {
    assert.equal(rejected.code, CLAIM_RESERVATION_INELIGIBLE_CODE);
    assert.match(rejected.reason, /eligibility/u);
  }
  assert.equal(harness.transactionCalls(), 1);
  assert.equal(harness.state.claims.length, 0);
  assert.equal(harness.state.leases.length, 0);
  assert.equal(harness.state.reservations.length, 0);
  assert.equal(harness.state.executions.length, 0);
  assert.equal(harness.state.outboxes.length, 0);
});

test("rolls back only a failing child's partial writes and preserves prior child results", async () => {
  const taskA = "task-06-04-rollback-a";
  const taskB = "task-06-04-rollback-b";
  const projectionA = eligibility(taskA, "user-06-04-rollback-a", "runner-06-04-rollback-a", "session-06-04-rollback-a");
  const projectionB = eligibility(taskB, "user-06-04-rollback-b", "runner-06-04-rollback-b", "session-06-04-rollback-b");
  const harness = createHarness([taskA, taskB], {
    failExecutionForTaskId: taskB,
    assigneeUserIds: new Map([
      [taskA, "user-06-04-rollback-a"],
      [taskB, "user-06-04-rollback-b"],
    ]),
  });
  const result = await receiveTaskGroupChildrenInTransaction(
    harness.client,
    {
      projectContext: createProjectContext(PROJECT_ID),
      taskGroupId: GROUP_ID,
      children: [
        childInput(taskA, "user-06-04-rollback-a", "runner-06-04-rollback-a", "session-06-04-rollback-a", "rollback-a", projectionA),
        childInput(taskB, "user-06-04-rollback-b", "runner-06-04-rollback-b", "session-06-04-rollback-b", "rollback-b", projectionB),
      ],
    },
    optionsFor(new Map([[taskA, projectionA], [taskB, projectionB]])),
  );

  assert.deepEqual(result.children.map((child) => child.outcome), ["RECEIVED", "REJECTED"]);
  const rejected = result.children[1];
  assert.equal(rejected?.outcome, "REJECTED");
  if (rejected?.outcome === "REJECTED") {
    assert.equal(rejected.code, CLAIM_RESERVATION_PERSISTENCE_CODE);
    assert.equal(rejected.assigneeUserId, "user-06-04-rollback-b");
  }
  assert.equal(harness.state.claims.length, 1);
  assert.equal(harness.state.leases.length, 1);
  assert.equal(harness.state.reservations.length, 1);
  assert.equal(harness.state.executions.length, 1);
  assert.equal(harness.state.outboxes.length, 1);
  assert.deepEqual(harness.state.tasks.get(taskB), {
    displayState: "READY",
    taskVersion: 0,
    queueStatus: "QUEUED",
    queueVersion: 0,
  });
});

test("rejects a child with a different project context without touching its sibling", async () => {
  const taskA = "task-06-04-scope-a";
  const taskB = "task-06-04-scope-b";
  const projectionA = eligibility(taskA, "user-06-04-scope-a", "runner-06-04-scope-a", "session-06-04-scope-a");
  const projectionB = eligibility(taskB, "user-06-04-scope-b", "runner-06-04-scope-b", "session-06-04-scope-b");
  const harness = createHarness([taskA, taskB], {
    assigneeUserIds: new Map([
      [taskA, "user-06-04-scope-a"],
      [taskB, "user-06-04-scope-b"],
    ]),
  });
  const result = await receiveTaskGroupChildrenInTransaction(
    harness.client,
    {
      projectContext: createProjectContext(PROJECT_ID),
      taskGroupId: GROUP_ID,
      children: [
        childInput(taskA, "user-06-04-scope-a", "runner-06-04-scope-a", "session-06-04-scope-a", "scope-a", projectionA, {
          projectContext: createProjectContext("project-06-04-other"),
        }),
        childInput(taskB, "user-06-04-scope-b", "runner-06-04-scope-b", "session-06-04-scope-b", "scope-b", projectionB),
      ],
    },
    optionsFor(new Map([[taskA, projectionA], [taskB, projectionB]])),
  );

  assert.deepEqual(result.children.map((child) => child.outcome), ["REJECTED", "RECEIVED"]);
  const rejected = result.children[0];
  assert.equal(rejected?.outcome, "REJECTED");
  if (rejected?.outcome === "REJECTED") {
    assert.equal(rejected.code, CHILD_TASK_RECEIPT_PROJECT_SCOPE_CODE);
    assert.equal(rejected.assigneeUserId, null);
  }
  assert.equal(harness.state.claims.length, 1);
  assert.equal(harness.state.claims[0]?.taskId, taskB);
});

test("returns no assignee for a malformed project context without touching its sibling", async () => {
  const taskA = "task-06-04-invalid-context-a";
  const taskB = "task-06-04-invalid-context-b";
  const userA = "user-06-04-invalid-context-a";
  const userB = "user-06-04-invalid-context-b";
  const projectionA = eligibility(
    taskA,
    userA,
    "runner-06-04-invalid-context-a",
    "session-06-04-invalid-context-a",
  );
  const projectionB = eligibility(
    taskB,
    userB,
    "runner-06-04-invalid-context-b",
    "session-06-04-invalid-context-b",
  );
  const harness = createHarness([taskA, taskB], {
    assigneeUserIds: new Map([
      [taskA, userA],
      [taskB, userB],
    ]),
  });
  const result = await receiveTaskGroupChildrenInTransaction(
    harness.client,
    {
      projectContext: createProjectContext(PROJECT_ID),
      taskGroupId: GROUP_ID,
      children: [
        childInput(
          taskA,
          userA,
          "invalid-context-a",
          "session-06-04-invalid-context-a",
          "invalid-context-a",
          projectionA,
          { projectContext: { projectId: PROJECT_ID } },
        ),
        childInput(
          taskB,
          userB,
          "invalid-context-b",
          "session-06-04-invalid-context-b",
          "invalid-context-b",
          projectionB,
        ),
      ],
    },
    optionsFor(
      new Map([
        [taskA, projectionA],
        [taskB, projectionB],
      ]),
    ),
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
  assert.equal(harness.transactionCalls(), 1);
  assert.equal(harness.state.claims.length, 1);
  assert.equal(harness.state.claims[0]?.taskId, taskB);
  assert.deepEqual(harness.state.tasks.get(taskA), {
    displayState: "READY",
    taskVersion: 0,
    queueStatus: "QUEUED",
    queueVersion: 0,
  });
});
