import assert from "node:assert/strict";
import test from "node:test";

import {
  isRunnerResultBoundToSelection,
  selectRunnerForTaskReceipt,
} from "@/src/control-server/task-assignment/runner-selection/runner-selection.js";
import type {
  EligibilityInput,
  EligibilityInputVersion,
} from "@/src/control-server/task-assignment/eligibility-input-predicate.js";
import {
  parseProjectId,
  parseRestoreGeneration,
  parseRunnerId,
  parseTaskId,
} from "@/src/shared/contracts.js";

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
  const foreignRunnerId = parseRunnerId("runner-z");
  assert.equal(
    isRunnerResultBoundToSelection(selected, {
      projectId: PROJECT_ID,
      repositoryId: REPOSITORY_ID,
      taskId: TASK_ID,
      runnerId: foreignRunnerId,
      sessionId: "session-runner-z",
      restoreGeneration: RESTORE_GENERATION,
    }),
    false,
  );
  assert.equal(
    isRunnerResultBoundToSelection(selected, {
      projectId: PROJECT_ID,
      repositoryId: REPOSITORY_ID,
      taskId: TASK_ID,
      runnerId: selected.runnerId,
      runnerSessionId: selected.runnerSessionId,
      restoreGeneration: selected.restoreGeneration,
    }),
    true,
  );
});
