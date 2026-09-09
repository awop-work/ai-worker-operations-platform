import assert from "node:assert/strict";
import test from "node:test";

import {
  evaluateTaskReceiptEligibility,
  type EligibilityInput,
} from "@/src/control-server/task-assignment/eligibility-input-predicate.js";
import {
  parseProjectId,
  parseRunnerId,
  parseRestoreGeneration,
  parseTaskId,
} from "@/src/awop-protocol/contracts";

const PROJECT_ID = parseProjectId("project-eligibility");
const TASK_ID = parseTaskId("task-eligibility");
const RUNNER_ID = parseRunnerId("runner-eligibility");
const ACTOR_ID = "user-eligibility";
const VERSION = Object.freeze({
  membership: 2,
  permission: 3,
  task: 4,
  taskGroup: 5,
  dependencies: 6,
  conflictDecision: 7,
  map: 8,
  queue: 9,
  runner: 10,
  runnerSession: 11,
  restoreGeneration: 1,
  binding: 12,
  adapter: 13,
  executionLimits: 14,
  executionSlots: 15,
});

function validInput(overrides: Partial<EligibilityInput> = {}): EligibilityInput {
  const taskGroup = {
    projectId: PROJECT_ID,
    taskGroupId: "group-eligibility",
    status: "READY" as const,
    version: VERSION.taskGroup,
  };
  return {
    projectId: PROJECT_ID,
    actorUserId: ACTOR_ID,
    inputVersion: VERSION,
    task: {
      projectId: PROJECT_ID,
      taskId: TASK_ID,
      displayState: "READY",
      assigneeUserId: ACTOR_ID,
      taskGroupId: taskGroup.taskGroupId,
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
    dependencies: [
      {
        projectId: PROJECT_ID,
        taskId: TASK_ID,
        dependencyTaskId: parseTaskId("dependency-eligibility"),
        displayState: "DONE",
        version: VERSION.dependencies,
      },
    ],
    taskGroup,
    conflict: {
      eligible: true,
      state: "ELIGIBLE",
      reasonCode: "NO_CONFLICT",
      requiresReevaluation: false,
      decision: {
        schemaVersion: 1,
        conflictDecisionId: "decision-eligibility" as never,
        projectId: PROJECT_ID,
        result: "NO_CONFLICT",
        reason: "No conflict",
        releaseCondition: "None",
        evidence: null,
        conflictingTaskIds: [],
        targetNodeIds: [],
        decidedBy: ACTOR_ID,
        decidedAt: new Date("2026-01-01T00:00:00.000Z"),
        inputSnapshotId: "snapshot-eligibility",
        inputSnapshotHash: "sha256:0000000000000000000000000000000000000000000000000000000000000000" as never,
        version: VERSION.conflictDecision,
      },
      decisionResult: "NO_CONFLICT",
      conflictDecisionId: "decision-eligibility",
      decisionVersion: VERSION.conflictDecision,
      inputSnapshotId: "snapshot-eligibility",
      inputSnapshotHash: "sha256:0000000000000000000000000000000000000000000000000000000000000000",
      targetNodeIds: [],
      reason: "No conflict",
      releaseCondition: "None",
    },
    map: {
      mapVersionId: "map-eligibility",
      projectId: PROJECT_ID,
      repositoryId: "repository-eligibility",
      versionNumber: 8,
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
    repositoryId: "repository-eligibility",
    runner: {
      runnerId: RUNNER_ID,
      ownerUserId: ACTOR_ID,
      availability: {
        runnerId: RUNNER_ID,
        status: "AVAILABLE",
        version: VERSION.runner,
        taskReceiptAllowed: true,
      },
      session: {
        runnerId: RUNNER_ID,
        sessionId: "session-eligibility",
        restoreGeneration: parseRestoreGeneration(1),
        active: true,
        version: VERSION.runnerSession,
      },
      binding: {
        projectId: PROJECT_ID,
        repositoryId: "repository-eligibility",
        runnerId: RUNNER_ID,
        ownerUserId: ACTOR_ID,
        status: "ALLOWED",
        repositoryStatus: "ACTIVE",
        runnerStatus: "AVAILABLE",
        runnerBindingStatus: "ACTIVE",
        version: VERSION.binding,
      },
      adapter: {
        projectId: PROJECT_ID,
        repositoryId: "repository-eligibility",
        runnerId: RUNNER_ID,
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
    ...overrides,
  };
}

const cases: readonly [string, (input: EligibilityInput) => EligibilityInput][] = [
  ["explicit assignee", (input) => ({ ...input, task: { ...input.task, assigneeUserId: "other-user" } })],
  ["Viewer role despite enabled permission", (input) => ({
    ...input,
    membership: { ...input.membership, roleKey: "VIEWER" },
    permission: { ...input.permission, roleKey: "VIEWER", enabled: true },
  })],
  ["membership", (input) => ({ ...input, membership: { ...input.membership, status: "LEFT" } })],
  ["permission", (input) => ({ ...input, permission: { ...input.permission, enabled: false } })],
  ["task state", (input) => ({ ...input, task: { ...input.task, displayState: "WAITING" } })],
  ["dependency", (input) => ({ ...input, dependencies: input.dependencies.map((dependency) => ({ ...dependency, displayState: "IN_PROGRESS" })) })],
  ["task group", (input) => ({ ...input, taskGroup: { ...input.taskGroup!, status: "PLANNED" } })],
  ["conflict decision", (input) => ({
    ...input,
    conflict: {
      ...input.conflict,
      eligible: false,
      state: "RECHECK_REQUIRED",
      reasonCode: "STALE_CONFLICT_DECISION",
      requiresReevaluation: true,
    },
  })],
  ["map version", (input) => ({ ...input, map: { ...input.map, status: "STALE" } })],
  ["queue head", (input) => ({ ...input, queue: { ...input.queue, isNext: false } })],
  ["runner owner", (input) => ({ ...input, runner: { ...input.runner, ownerUserId: "other-user" } })],
  ["runner availability", (input) => ({ ...input, runner: { ...input.runner, availability: { ...input.runner.availability, status: "PAUSED", taskReceiptAllowed: false } } })],
  ["repository binding", (input) => ({ ...input, runner: { ...input.runner, binding: { ...input.runner.binding, repositoryId: "other-repository" } } })],
  ["adapter", (input) => ({ ...input, runner: { ...input.runner, adapter: { ...input.runner.adapter, available: false } } })],
  ["execution limit", (input) => ({ ...input, runner: { ...input.runner, executionLimits: { ...input.runner.executionLimits, allowed: false } } })],
  ["execution slot", (input) => ({ ...input, runner: { ...input.runner, executionSlots: { ...input.runner.executionSlots, inUse: 1 } } })],
  ["execution limit is full before physical capacity", (input) => ({
    ...input,
    runner: {
      ...input.runner,
      executionSlots: { ...input.runner.executionSlots, capacity: 2, inUse: 1 },
    },
  })],
  ["physical capacity exceeds execution limit", (input) => ({
    ...input,
    runner: {
      ...input.runner,
      executionSlots: { ...input.runner.executionSlots, capacity: 2 },
    },
  })],
  ["invalid execution slot count", (input) => ({
    ...input,
    runner: {
      ...input.runner,
      executionSlots: { ...input.runner.executionSlots, capacity: Number.NaN },
    },
  })],
  ["runner session", (input) => ({ ...input, runner: { ...input.runner, session: { ...input.runner.session, active: false } } })],
  ["stale input version", (input) => ({ ...input, inputVersion: { ...input.inputVersion, map: VERSION.map + 1 } })],
];

test("accepts a fully version-matched User, Task, Map, Queue, and Runner", () => {
  const result = evaluateTaskReceiptEligibility(validInput());
  assert.deepEqual(result, {
    eligible: true,
    userId: ACTOR_ID,
    runnerId: RUNNER_ID,
    inputVersion: VERSION,
  });
  assert.equal(Object.isFrozen(result), true);
  assert.equal(Object.isFrozen(result.inputVersion), true);
});

test("rejects every missing or stale eligibility predicate", () => {
  for (const [name, mutate] of cases) {
    const input = mutate(validInput());
    const result = evaluateTaskReceiptEligibility(input);
    assert.deepEqual(result, {
      eligible: false,
      userId: null,
      runnerId: null,
      inputVersion: input.inputVersion,
    }, name);
  }
});

test("rejects a Viewer even when TASK_RECEIVE is enabled in the projection", () => {
  const base = validInput();
  const input = validInput({
    membership: { ...base.membership, roleKey: "VIEWER" },
    permission: { ...base.permission, roleKey: "VIEWER", enabled: true },
  });

  assert.equal(evaluateTaskReceiptEligibility(input).eligible, false);
});

test("requires both the physical slot and the Runner Owner limit", () => {
  const base = validInput();
  const input = validInput({
    runner: {
      ...base.runner,
      executionSlots: { ...base.runner.executionSlots, capacity: 2, inUse: 1 },
    },
  });

  assert.equal(evaluateTaskReceiptEligibility(input).eligible, false);
});

test("is deterministic and does not mutate its fixed input", () => {
  const input = validInput();
  const before = structuredClone(input);
  const first = evaluateTaskReceiptEligibility(input);
  const second = evaluateTaskReceiptEligibility(input);
  assert.deepEqual(first, second);
  assert.deepEqual(input, before);
});
