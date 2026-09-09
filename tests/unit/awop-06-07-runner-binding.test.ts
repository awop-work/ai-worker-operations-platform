import assert from "node:assert/strict";
import test from "node:test";

import {
  createRunnerExecutionBinding,
  isRunnerResultBoundToSelection,
  selectRunnerForTaskReceipt,
  type RunnerExecutionIdentity,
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

const PROJECT_ID = parseProjectId("project-runner-selection-unit");
const TASK_ID = parseTaskId("task-runner-selection-unit");
const REPOSITORY_ID = "repository-runner-selection-unit";
const ACTOR_ID = "user-runner-selection-unit";
const RESTORE_GENERATION = parseRestoreGeneration(4);
const INPUT_VERSION = Object.freeze({
  membership: 1,
  permission: 2,
  task: 3,
  taskGroup: 4,
  dependencies: 5,
  conflictDecision: 6,
  map: 7,
  queue: 8,
  runner: 9,
  runnerSession: 10,
  restoreGeneration: RESTORE_GENERATION,
  binding: 11,
  adapter: 12,
  executionLimits: 13,
  executionSlots: 14,
}) satisfies EligibilityInputVersion;

function validInput(runnerValue: string): EligibilityInput {
  const runnerId = parseRunnerId(runnerValue);
  const taskGroupId = "group-runner-selection-unit";
  return {
    projectId: PROJECT_ID,
    actorUserId: ACTOR_ID,
    inputVersion: INPUT_VERSION,
    task: {
      projectId: PROJECT_ID,
      taskId: TASK_ID,
      displayState: "READY",
      assigneeUserId: ACTOR_ID,
      taskGroupId,
      version: INPUT_VERSION.task,
    },
    membership: {
      projectId: PROJECT_ID,
      userId: ACTOR_ID,
      roleKey: "MEMBER",
      status: "ACTIVE",
      leftAt: null,
      version: INPUT_VERSION.membership,
    },
    permission: {
      projectId: PROJECT_ID,
      roleKey: "MEMBER",
      operationKey: "TASK_RECEIVE",
      enabled: true,
      version: INPUT_VERSION.permission,
    },
    dependencies: [],
    taskGroup: {
      projectId: PROJECT_ID,
      taskGroupId,
      status: "READY",
      version: INPUT_VERSION.taskGroup,
    },
    conflict: {
      eligible: true,
      state: "ELIGIBLE",
      reasonCode: "NO_CONFLICT",
      requiresReevaluation: false,
      decision: {
        schemaVersion: 1,
        conflictDecisionId: "decision-runner-selection-unit" as never,
        projectId: PROJECT_ID,
        result: "NO_CONFLICT",
        reason: "No conflict.",
        releaseCondition: "No release condition.",
        evidence: null,
        conflictingTaskIds: [],
        targetNodeIds: [],
        decidedBy: ACTOR_ID,
        decidedAt: new Date("2026-01-01T00:00:00.000Z"),
        inputSnapshotId: "snapshot-runner-selection-unit",
        inputSnapshotHash:
          "sha256:0000000000000000000000000000000000000000000000000000000000000000" as never,
        version: INPUT_VERSION.conflictDecision,
      },
      decisionResult: "NO_CONFLICT",
      conflictDecisionId: "decision-runner-selection-unit",
      decisionVersion: INPUT_VERSION.conflictDecision,
      inputSnapshotId: "snapshot-runner-selection-unit",
      inputSnapshotHash:
        "sha256:0000000000000000000000000000000000000000000000000000000000000000",
      targetNodeIds: [],
      reason: "No conflict.",
      releaseCondition: "No release condition.",
    },
    map: {
      mapVersionId: "map-runner-selection-unit",
      projectId: PROJECT_ID,
      repositoryId: REPOSITORY_ID,
      versionNumber: 7,
      mapKind: "REPOSITORY_CODE_GRAPH",
      status: "CURRENT",
      version: INPUT_VERSION.map,
    },
    queue: {
      projectId: PROJECT_ID,
      taskId: TASK_ID,
      status: "QUEUED",
      queueSequence: 1,
      queuePosition: 0,
      eligibleAtReached: true,
      isNext: true,
      version: INPUT_VERSION.queue,
    },
    repositoryId: REPOSITORY_ID,
    runner: {
      runnerId,
      ownerUserId: ACTOR_ID,
      availability: {
        runnerId,
        status: "AVAILABLE",
        version: INPUT_VERSION.runner,
        taskReceiptAllowed: true,
      },
      session: {
        runnerId,
        sessionId: `session-${runnerValue}`,
        restoreGeneration: RESTORE_GENERATION,
        active: true,
        version: INPUT_VERSION.runnerSession,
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
        version: INPUT_VERSION.binding,
      },
      adapter: {
        projectId: PROJECT_ID,
        repositoryId: REPOSITORY_ID,
        runnerId,
        available: true,
        version: INPUT_VERSION.adapter,
      },
      executionLimits: {
        allowed: true,
        maxConcurrentExecutions: 1,
        version: INPUT_VERSION.executionLimits,
      },
      executionSlots: {
        capacity: 1,
        inUse: 0,
        version: INPUT_VERSION.executionSlots,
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

function runnerResultFrom(
  binding: RunnerExecutionIdentity,
  runnerId: ReturnType<typeof parseRunnerId> = binding.runnerId,
  executionId: ReturnType<typeof parseExecutionId> = binding.executionId,
) {
  return {
    projectId: binding.projectId,
    repositoryId: binding.repositoryId,
    taskId: binding.taskId,
    runnerId,
    runnerSessionId: binding.runnerSessionId,
    restoreGeneration: binding.restoreGeneration,
    executionId,
  };
}

test("selects one complete Runner and fixes Lease and Execution identities", () => {
  const result = selectRunnerForTaskReceipt({
    candidates: [validInput("runner-z"), validInput("runner-a")],
  });

  assert.equal(result.outcome, "SELECTED");
  assert.equal(result.selected, true);
  assert.equal(result.runnerId, parseRunnerId("runner-a"));
  assert.deepEqual(result.eligibleRunnerIds, [parseRunnerId("runner-a"), parseRunnerId("runner-z")]);
  assert.deepEqual(result.candidateRunnerIds, [parseRunnerId("runner-a"), parseRunnerId("runner-z")]);
  assert.ok(result.binding !== null);
  assert.equal(result.binding.runnerId, parseRunnerId("runner-a"));
  assert.equal(result.binding.runnerSessionId, "session-runner-a");
  assert.equal(result.binding.lease.runnerId, parseRunnerId("runner-a"));
  assert.equal(result.binding.execution.runnerId, parseRunnerId("runner-a"));
  assert.equal(result.binding.lease.runnerSessionId, result.binding.runnerSessionId);
  assert.equal(result.binding.execution.runnerSessionId, result.binding.runnerSessionId);
  assert.equal(Object.isFrozen(result), true);
  assert.equal(Object.isFrozen(result.binding), true);
  assert.equal(Object.isFrozen(result.binding.lease), true);
  assert.equal(Object.isFrozen(result.binding.execution), true);
});

test("does not combine availability, Binding, Adapter, or slot conditions across Runners", () => {
  const runnerA = validInput("runner-a");
  const runnerB = validInput("runner-b");
  const runnerAUnavailable = replaceRunner(runnerA, {
    adapter: { ...runnerA.runner.adapter, available: false },
  });
  const runnerBUnavailable = replaceRunner(runnerB, {
    availability: {
      ...runnerB.runner.availability,
      status: "PAUSED",
      taskReceiptAllowed: false,
    },
  });

  const result = selectRunnerForTaskReceipt({
    candidates: [runnerAUnavailable, runnerBUnavailable],
  });

  assert.deepEqual(result, {
    outcome: "REJECTED",
    selected: false,
    runnerId: null,
    binding: null,
    eligibleRunnerIds: [],
    candidateRunnerIds: [parseRunnerId("runner-a"), parseRunnerId("runner-b")],
  });
});

test("filters a full slot on the same Runner instead of borrowing another Runner's slot", () => {
  const runnerA = validInput("runner-a");
  const runnerB = validInput("runner-b");
  const fullRunner = replaceRunner(runnerA, {
    executionSlots: {
      ...runnerA.runner.executionSlots,
      inUse: runnerA.runner.executionSlots.capacity,
    },
  });

  const result = selectRunnerForTaskReceipt({
    candidates: [fullRunner, runnerB],
  });

  assert.equal(result.outcome, "SELECTED");
  assert.equal(result.runnerId, parseRunnerId("runner-b"));
  assert.ok(result.binding !== null);
  assert.equal(result.binding.runnerId, parseRunnerId("runner-b"));
});

test("selection is stable regardless of candidate order and rejects another Runner result", () => {
  const first = selectRunnerForTaskReceipt([
    validInput("runner-z"),
    validInput("runner-a"),
  ]);
  const second = selectRunnerForTaskReceipt([
    validInput("runner-a"),
    validInput("runner-z"),
  ]);

  assert.equal(first.outcome, "SELECTED");
  assert.equal(second.outcome, "SELECTED");
  assert.deepEqual(first, second);
  assert.ok(first.binding !== null);

  const selected = first.binding;
  const executionBinding = createRunnerExecutionBinding(
    selected,
    parseExecutionId("execution-runner-selection-unit"),
  );
  const selectedRunnerId = parseRunnerId("runner-a");
  const otherRunnerId = parseRunnerId("runner-z");
  assert.equal(
    isRunnerResultBoundToSelection(
      executionBinding,
      runnerResultFrom(executionBinding, selectedRunnerId),
    ),
    true,
  );
  assert.equal(
    isRunnerResultBoundToSelection(
      executionBinding,
      runnerResultFrom(executionBinding, otherRunnerId),
    ),
    false,
  );
  assert.equal(
    isRunnerResultBoundToSelection(
      executionBinding,
      runnerResultFrom(
        executionBinding,
        selectedRunnerId,
        parseExecutionId("execution-runner-selection-stale"),
      ),
    ),
    false,
  );
  assert.equal(
    isRunnerResultBoundToSelection(executionBinding, {
      ...runnerResultFrom(executionBinding),
      runnerSessionId: "session-runner-a-old",
    }),
    false,
  );
  assert.equal(
    isRunnerResultBoundToSelection(executionBinding, {
      ...runnerResultFrom(executionBinding),
      restoreGeneration: parseRestoreGeneration(3),
    }),
    false,
  );
});

test("rejects a mixed request context instead of selecting from an unrelated Task", () => {
  const otherTask = {
    ...validInput("runner-b"),
    task: {
      ...validInput("runner-b").task,
      taskId: parseTaskId("task-runner-selection-other"),
    },
  };

  const result = selectRunnerForTaskReceipt({
    candidates: [validInput("runner-a"), otherTask],
  });

  assert.equal(result.outcome, "REJECTED");
  assert.equal(result.binding, null);
  assert.deepEqual(result.candidateRunnerIds, [parseRunnerId("runner-a"), parseRunnerId("runner-b")]);
});
