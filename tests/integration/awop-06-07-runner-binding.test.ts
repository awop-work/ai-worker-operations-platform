import assert from "node:assert/strict";
import test from "node:test";
import type { PrismaClient } from "@prisma/client";

import {
  claimTaskInTransaction,
  type ClaimReservationInput,
} from "@/src/control-server/task-assignment/claim-reservation/claim-reservation-transaction.js";
import { createProjectContext } from "@/src/control-server/persistence/project-context.js";
import {
  createRunnerExecutionBinding,
  isRunnerResultBoundToSelection,
  selectRunnerForTaskReceipt,
  type RunnerSelectionBinding,
} from "@/src/control-server/task-assignment/runner-selection/runner-selection.js";
import type {
  EligibilityInput,
  EligibilityInputVersion,
} from "@/src/control-server/task-assignment/eligibility-input-predicate.js";
import {
  parseExecutionId,
  parseProjectId,
  parseRestoreGeneration,
  parseRunnerId,
  parseTaskId,
} from "@/src/awop-protocol/contracts";

const PROJECT_ID = parseProjectId("project-runner-selection-integration");
const TASK_ID = parseTaskId("task-runner-selection-integration");
const REPOSITORY_ID = "repository-runner-selection-integration";
const ACTOR_ID = "user-runner-selection-integration";
const RESTORE_GENERATION = parseRestoreGeneration(8);
const VERSION = Object.freeze({
  membership: 11,
  permission: 12,
  task: 13,
  taskGroup: 14,
  dependencies: 15,
  conflictDecision: 16,
  map: 17,
  queue: 18,
  runner: 19,
  runnerSession: 20,
  restoreGeneration: RESTORE_GENERATION,
  binding: 21,
  adapter: 22,
  executionLimits: 23,
  executionSlots: 24,
}) satisfies EligibilityInputVersion;

const RECEIPT_DIGEST = `sha256:${"e".repeat(64)}`;

function validInput(runnerValue: string): EligibilityInput {
  const runnerId = parseRunnerId(runnerValue);
  const taskGroupId = "group-runner-selection-integration";
  return {
    projectId: PROJECT_ID,
    actorUserId: ACTOR_ID,
    inputVersion: VERSION,
    task: {
      projectId: PROJECT_ID,
      taskId: TASK_ID,
      displayState: "READY",
      assigneeUserId: ACTOR_ID,
      taskGroupId,
      version: VERSION.task,
    },
    membership: {
      projectId: PROJECT_ID,
      userId: ACTOR_ID,
      roleKey: "MEMBER",
      status: "ACTIVE",
      leftAt: null,
      version: VERSION.membership,
    },
    permission: {
      projectId: PROJECT_ID,
      roleKey: "MEMBER",
      operationKey: "TASK_RECEIVE",
      enabled: true,
      version: VERSION.permission,
    },
    dependencies: [],
    taskGroup: {
      projectId: PROJECT_ID,
      taskGroupId,
      status: "READY",
      version: VERSION.taskGroup,
    },
    conflict: {
      eligible: true,
      state: "ELIGIBLE",
      reasonCode: "NO_CONFLICT",
      requiresReevaluation: false,
      decision: {
        schemaVersion: 1,
        conflictDecisionId: "decision-runner-selection-integration" as never,
        projectId: PROJECT_ID,
        result: "NO_CONFLICT",
        reason: "No conflict.",
        releaseCondition: "No release condition.",
        evidence: null,
        conflictingTaskIds: [],
        targetNodeIds: [],
        decidedBy: ACTOR_ID,
        decidedAt: new Date("2026-01-01T00:00:00.000Z"),
        inputSnapshotId: "snapshot-runner-selection-integration",
        inputSnapshotHash:
          "sha256:0000000000000000000000000000000000000000000000000000000000000000" as never,
        version: VERSION.conflictDecision,
      },
      decisionResult: "NO_CONFLICT",
      conflictDecisionId: "decision-runner-selection-integration",
      decisionVersion: VERSION.conflictDecision,
      inputSnapshotId: "snapshot-runner-selection-integration",
      inputSnapshotHash:
        "sha256:0000000000000000000000000000000000000000000000000000000000000000",
      targetNodeIds: [],
      reason: "No conflict.",
      releaseCondition: "No release condition.",
    },
    map: {
      mapVersionId: "map-runner-selection-integration",
      projectId: PROJECT_ID,
      repositoryId: REPOSITORY_ID,
      versionNumber: 17,
      mapKind: "REPOSITORY_CODE_GRAPH",
      status: "CURRENT",
      version: VERSION.map,
    },
    queue: {
      projectId: PROJECT_ID,
      taskId: TASK_ID,
      status: "QUEUED",
      queueSequence: 1,
      queuePosition: 0,
      eligibleAtReached: true,
      isNext: true,
      version: VERSION.queue,
    },
    repositoryId: REPOSITORY_ID,
    runner: {
      runnerId,
      ownerUserId: ACTOR_ID,
      availability: {
        runnerId,
        status: "AVAILABLE",
        version: VERSION.runner,
        taskReceiptAllowed: true,
      },
      session: {
        runnerId,
        sessionId: `session-${runnerValue}`,
        restoreGeneration: RESTORE_GENERATION,
        active: true,
        version: VERSION.runnerSession,
      },
      binding: {
        projectId: PROJECT_ID,
        repositoryId: REPOSITORY_ID,
        runnerId,
        ownerUserId: ACTOR_ID,
        status: "ALLOWED",
        repositoryStatus: "ACTIVE",
        runnerStatus: "AVAILABLE",
        runnerBindingStatus: "ACTIVE",
        version: VERSION.binding,
      },
      adapter: {
        projectId: PROJECT_ID,
        repositoryId: REPOSITORY_ID,
        runnerId,
        available: true,
        version: VERSION.adapter,
      },
      executionLimits: {
        allowed: true,
        maxConcurrentExecutions: 1,
        version: VERSION.executionLimits,
      },
      executionSlots: {
        capacity: 1,
        inUse: 0,
        version: VERSION.executionSlots,
      },
    },
  };
}

function replaceRunner(
  input: EligibilityInput,
  runner: Partial<EligibilityInput["runner"]>,
): EligibilityInput {
  return {
    ...input,
    runner: {
      ...input.runner,
      ...runner,
    },
  };
}

function receiptInput(binding: RunnerSelectionBinding): ClaimReservationInput {
  return {
    projectContext: createProjectContext(binding.projectId),
    actorUserId: ACTOR_ID,
    runnerSelectionBinding: binding,
    claimId: "claim-runner-binding-integration",
    leaseId: "lease-runner-binding-integration",
    changeReservationId: "reservation-runner-binding-integration",
    executionId: "execution-runner-binding-integration",
    contractVersionId: "contract-runner-binding-integration",
    attemptNumber: 1,
    reservationKind: "WRITE",
    range: [{ path: "src/runner-binding-integration.ts" }],
    baseCommitSha: "runner-binding-integration-base",
    command: {
      commandId: "command-runner-binding-integration",
      operationId: "operation-runner-binding-integration",
      commandKind: "START",
      schemaVersion: 1,
      payloadDigest: RECEIPT_DIGEST,
      safeParameters: { taskId: binding.taskId },
      sequence: 0,
    },
  };
}

test("selects one eligible Runner for a User with two registered Runners", () => {
  const runnerA = validInput("runner-a");
  const runnerB = validInput("runner-b");
  const pausedRunner = replaceRunner(runnerA, {
    availability: {
      ...runnerA.runner.availability,
      status: "PAUSED",
      taskReceiptAllowed: false,
    },
  });

  const result = selectRunnerForTaskReceipt({
    candidates: [pausedRunner, runnerB],
  });

  assert.equal(result.outcome, "SELECTED");
  assert.equal(result.runnerId, parseRunnerId("runner-b"));
  assert.ok(result.binding !== null);
  assert.equal(result.binding.runnerId, parseRunnerId("runner-b"));
  assert.equal(result.binding.lease.runnerId, parseRunnerId("runner-b"));
  assert.equal(result.binding.execution.runnerId, parseRunnerId("runner-b"));
  assert.equal(result.binding.runnerSessionId, "session-runner-b");
});

test("rejects candidates when Binding and Adapter conditions are split across Runners", () => {
  const runnerA = validInput("runner-a");
  const runnerB = validInput("runner-b");
  const bindingMismatch = replaceRunner(runnerA, {
    binding: {
      ...runnerA.runner.binding,
      runnerId: runnerB.runner.runnerId,
    },
  });
  const adapterUnavailable = replaceRunner(runnerB, {
    adapter: {
      ...runnerB.runner.adapter,
      runnerId: runnerA.runner.runnerId,
    },
  });

  const result = selectRunnerForTaskReceipt({
    candidates: [bindingMismatch, adapterUnavailable],
  });

  assert.equal(result.outcome, "REJECTED");
  assert.equal(result.selected, false);
  assert.equal(result.binding, null);
  assert.deepEqual(result.eligibleRunnerIds, []);
});

test("keeps the chosen Runner fixed when another same-User Runner sends a result", () => {
  const result = selectRunnerForTaskReceipt({
    candidates: [validInput("runner-z"), validInput("runner-a")],
  });
  assert.equal(result.outcome, "SELECTED");
  assert.ok(result.binding !== null);

  const selected = result.binding;
  const executionBinding = createRunnerExecutionBinding(
    selected,
    parseExecutionId("execution-runner-selection-integration"),
  );
  const foreignRunnerId = parseRunnerId("runner-z");
  assert.equal(
    isRunnerResultBoundToSelection(executionBinding, {
      projectId: PROJECT_ID,
      repositoryId: REPOSITORY_ID,
      taskId: TASK_ID,
      runnerId: foreignRunnerId,
      sessionId: "session-runner-z",
      restoreGeneration: RESTORE_GENERATION,
      executionId: executionBinding.executionId,
    }),
    false,
  );
  assert.equal(
    isRunnerResultBoundToSelection(executionBinding, {
      projectId: PROJECT_ID,
      repositoryId: REPOSITORY_ID,
      taskId: TASK_ID,
      runnerId: selected.runnerId,
      runnerSessionId: selected.runnerSessionId,
      restoreGeneration: selected.restoreGeneration,
      executionId: executionBinding.executionId,
    }),
    true,
  );
  assert.equal(
    isRunnerResultBoundToSelection(executionBinding, {
      projectId: PROJECT_ID,
      repositoryId: REPOSITORY_ID,
      taskId: TASK_ID,
      runnerId: selected.runnerId,
      runnerSessionId: selected.runnerSessionId,
      restoreGeneration: selected.restoreGeneration,
      executionId: parseExecutionId("execution-runner-selection-stale"),
    }),
    false,
  );
  assert.equal(
    isRunnerResultBoundToSelection(executionBinding, {
      projectId: PROJECT_ID,
      repositoryId: REPOSITORY_ID,
      taskId: TASK_ID,
      runnerId: selected.runnerId,
      runnerSessionId: "session-runner-a-old",
      restoreGeneration: selected.restoreGeneration,
      executionId: executionBinding.executionId,
    }),
    false,
  );
  assert.equal(
    isRunnerResultBoundToSelection(executionBinding, {
      projectId: PROJECT_ID,
      repositoryId: REPOSITORY_ID,
      taskId: TASK_ID,
      runnerId: selected.runnerId,
      runnerSessionId: selected.runnerSessionId,
      restoreGeneration: parseRestoreGeneration(7),
      executionId: executionBinding.executionId,
    }),
    false,
  );
});

test("consumes the selected Runner binding through receipt and Result authorization", async () => {
  const selectedInput = validInput("runner-a");
  const selection = selectRunnerForTaskReceipt({
    candidates: [validInput("runner-z"), selectedInput],
  });
  assert.equal(selection.outcome, "SELECTED");

  let leaseData: Record<string, unknown> | undefined;
  let executionData: Record<string, unknown> | undefined;
  let outboxData: Record<string, unknown> | undefined;
  const transaction = {
    $queryRaw: async () => [],
    changeReservation: {
      findMany: async () => [],
      create: async ({ data }: { data: Record<string, unknown> }) => data,
    },
    task: { updateMany: async () => ({ count: 1 }) },
    taskQueueEntry: { updateMany: async () => ({ count: 1 }) },
    claim: { create: async ({ data }: { data: Record<string, unknown> }) => data },
    lease: {
      create: async ({ data }: { data: Record<string, unknown> }) => {
        leaseData = data;
        return data;
      },
    },
    execution: {
      create: async ({ data }: { data: Record<string, unknown> }) => {
        executionData = data;
        return data;
      },
    },
    commandOutbox: {
      create: async ({ data }: { data: Record<string, unknown> }) => {
        outboxData = data;
        return data;
      },
    },
  };
  const client = {
    $transaction: async (callback: (value: unknown) => Promise<unknown>) =>
      callback(transaction),
  } as unknown as PrismaClient;

  const result = await claimTaskInTransaction(
    client,
    receiptInput(selection.binding),
    {
      readEligibility: async () => selectedInput,
      now: () => new Date("2026-09-06T00:01:00.000Z"),
    },
  );

  assert.deepEqual(
    {
      runnerId: leaseData?.runnerId,
      runnerSessionId: leaseData?.runnerSessionId,
      restoreGeneration: leaseData?.restoreGeneration,
    },
    {
      runnerId: "runner-a",
      runnerSessionId: "session-runner-a",
      restoreGeneration: 8n,
    },
  );
  assert.deepEqual(
    {
      executionId: executionData?.executionId,
      runnerId: executionData?.runnerId,
      runnerSessionId: executionData?.runnerSessionId,
      restoreGeneration: executionData?.restoreGeneration,
    },
    {
      executionId: "execution-runner-binding-integration",
      runnerId: "runner-a",
      runnerSessionId: "session-runner-a",
      restoreGeneration: 8n,
    },
  );
  assert.deepEqual(
    {
      taskId: outboxData?.taskId,
      executionId: outboxData?.executionId,
      runnerSessionId: outboxData?.runnerSessionId,
      restoreGeneration: outboxData?.restoreGeneration,
    },
    {
      taskId: TASK_ID,
      executionId: "execution-runner-binding-integration",
      runnerSessionId: "session-runner-a",
      restoreGeneration: 8n,
    },
  );
  assert.equal(result.binding.runnerId, parseRunnerId("runner-a"));
  assert.equal(result.binding.runnerSessionId, "session-runner-a");
  assert.equal(result.binding.restoreGeneration, RESTORE_GENERATION);

  assert.equal(
    isRunnerResultBoundToSelection(result.binding, {
      projectId: result.binding.projectId,
      repositoryId: result.binding.repositoryId,
      taskId: result.binding.taskId,
      runnerId: result.binding.runnerId,
      runnerSessionId: result.binding.runnerSessionId,
      restoreGeneration: result.binding.restoreGeneration,
      executionId: result.binding.executionId,
    }),
    true,
  );
  assert.equal(
    isRunnerResultBoundToSelection(result.binding, {
      projectId: result.binding.projectId,
      repositoryId: result.binding.repositoryId,
      taskId: result.binding.taskId,
      runnerId: parseRunnerId("runner-z"),
      runnerSessionId: "session-runner-z",
      restoreGeneration: result.binding.restoreGeneration,
      executionId: result.binding.executionId,
    }),
    false,
  );
  assert.equal(
    isRunnerResultBoundToSelection(result.binding, {
      projectId: result.binding.projectId,
      repositoryId: result.binding.repositoryId,
      taskId: result.binding.taskId,
      runnerId: result.binding.runnerId,
      runnerSessionId: result.binding.runnerSessionId,
      restoreGeneration: result.binding.restoreGeneration,
      executionId: parseExecutionId("execution-runner-binding-stale"),
    }),
    false,
  );
});

test("snapshots a mutable binding before an awaited receipt callback can change it", async () => {
  const selectedInput = validInput("runner-a");
  const selected = selectRunnerForTaskReceipt({ candidates: [selectedInput] });
  const alternate = selectRunnerForTaskReceipt({ candidates: [validInput("runner-b")] });
  assert.equal(selected.outcome, "SELECTED");
  assert.equal(alternate.outcome, "SELECTED");

  const callerBinding = {
    ...selected.binding,
    inputVersion: { ...selected.binding.inputVersion },
    lease: { ...selected.binding.lease },
    execution: { ...selected.binding.execution },
  };

  let taskWhere: Record<string, unknown> | undefined;
  let queueWhere: Record<string, unknown> | undefined;
  let leaseData: Record<string, unknown> | undefined;
  let executionData: Record<string, unknown> | undefined;
  let outboxData: Record<string, unknown> | undefined;
  const transaction = {
    $queryRaw: async () => [],
    changeReservation: {
      findMany: async () => [],
      create: async ({ data }: { data: Record<string, unknown> }) => data,
    },
    task: {
      updateMany: async ({ where }: { where: Record<string, unknown> }) => {
        taskWhere = where;
        return { count: 1 };
      },
    },
    taskQueueEntry: {
      updateMany: async ({ where }: { where: Record<string, unknown> }) => {
        queueWhere = where;
        return { count: 1 };
      },
    },
    claim: { create: async ({ data }: { data: Record<string, unknown> }) => data },
    lease: {
      create: async ({ data }: { data: Record<string, unknown> }) => {
        leaseData = data;
        return data;
      },
    },
    execution: {
      create: async ({ data }: { data: Record<string, unknown> }) => {
        executionData = data;
        return data;
      },
    },
    commandOutbox: {
      create: async ({ data }: { data: Record<string, unknown> }) => {
        outboxData = data;
        return data;
      },
    },
  };
  const client = {
    $transaction: async (callback: (value: unknown) => Promise<unknown>) =>
      callback(transaction),
  } as unknown as PrismaClient;

  let readStartedResolve!: () => void;
  let releaseReadEligibility!: () => void;
  const readStarted = new Promise<void>((resolve) => {
    readStartedResolve = resolve;
  });
  const releaseRead = new Promise<void>((resolve) => {
    releaseReadEligibility = resolve;
  });
  const resultPromise = claimTaskInTransaction(
    client,
    receiptInput(callerBinding),
    {
      readEligibility: async () => {
        readStartedResolve();
        await releaseRead;
        return selectedInput;
      },
      now: () => new Date("2026-09-06T00:02:00.000Z"),
    },
  );

  await readStarted;
  Object.assign(callerBinding, {
    runnerId: alternate.binding.runnerId,
    runnerSessionId: alternate.binding.runnerSessionId,
    restoreGeneration: alternate.binding.restoreGeneration,
    inputVersion: {
      ...alternate.binding.inputVersion,
      task: alternate.binding.inputVersion.task + 100,
      queue: alternate.binding.inputVersion.queue + 100,
    },
    lease: { ...alternate.binding.lease },
    execution: { ...alternate.binding.execution },
  });
  assert.equal(callerBinding.runnerId, alternate.binding.runnerId);
  assert.equal(callerBinding.runnerSessionId, alternate.binding.runnerSessionId);
  assert.equal(callerBinding.inputVersion.task, VERSION.task + 100);
  assert.equal(callerBinding.inputVersion.queue, VERSION.queue + 100);
  releaseReadEligibility();
  const result = await resultPromise;

  assert.deepEqual(
    {
      runnerId: leaseData?.runnerId,
      runnerSessionId: leaseData?.runnerSessionId,
      restoreGeneration: leaseData?.restoreGeneration,
    },
    {
      runnerId: "runner-a",
      runnerSessionId: "session-runner-a",
      restoreGeneration: 8n,
    },
  );
  assert.deepEqual(
    {
      executionId: executionData?.executionId,
      runnerId: executionData?.runnerId,
      runnerSessionId: executionData?.runnerSessionId,
      restoreGeneration: executionData?.restoreGeneration,
    },
    {
      executionId: "execution-runner-binding-integration",
      runnerId: "runner-a",
      runnerSessionId: "session-runner-a",
      restoreGeneration: 8n,
    },
  );
  assert.deepEqual(
    {
      executionId: outboxData?.executionId,
      runnerSessionId: outboxData?.runnerSessionId,
      restoreGeneration: outboxData?.restoreGeneration,
    },
    {
      executionId: "execution-runner-binding-integration",
      runnerSessionId: "session-runner-a",
      restoreGeneration: 8n,
    },
  );
  assert.deepEqual(
    {
      projectId: result.binding.projectId,
      repositoryId: result.binding.repositoryId,
      taskId: result.binding.taskId,
      runnerId: result.binding.runnerId,
      runnerSessionId: result.binding.runnerSessionId,
      restoreGeneration: result.binding.restoreGeneration,
      executionId: result.binding.executionId,
      taskVersion: result.taskVersion,
      queueVersion: result.queueVersion,
    },
    {
      projectId: PROJECT_ID,
      repositoryId: REPOSITORY_ID,
      taskId: TASK_ID,
      runnerId: parseRunnerId("runner-a"),
      runnerSessionId: "session-runner-a",
      restoreGeneration: RESTORE_GENERATION,
      executionId: parseExecutionId("execution-runner-binding-integration"),
      taskVersion: VERSION.task + 1,
      queueVersion: VERSION.queue + 1,
    },
  );
  assert.deepEqual(taskWhere, {
    projectId: PROJECT_ID,
    taskId: TASK_ID,
    displayState: "READY",
    version: VERSION.task,
  });
  assert.deepEqual(queueWhere, {
    projectId: PROJECT_ID,
    taskId: TASK_ID,
    status: "QUEUED",
    version: VERSION.queue,
  });
  assert.equal(Object.isFrozen(result.binding), true);
});
