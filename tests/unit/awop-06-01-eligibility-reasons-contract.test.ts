import assert from "node:assert/strict";
import test from "node:test";

import {
  evaluateTaskReceiptEligibilityReasons,
  type EligibilityReasonCode,
} from "@/src/control-server/task-assignment/eligibility-reasons-contract.js";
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

const PROJECT_ID = parseProjectId("project-reasons");
const TASK_ID = parseTaskId("task-reasons");
const RUNNER_ID = parseRunnerId("runner-reasons");
const ACTOR_ID = "user-reasons";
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
  restoreGeneration: parseRestoreGeneration(1),
  binding: 12,
  adapter: 13,
  executionLimits: 14,
  executionSlots: 15,
});

function validInput(overrides: Partial<EligibilityInput> = {}): EligibilityInput {
  const taskGroup = {
    projectId: PROJECT_ID,
    taskGroupId: "group-reasons",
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
        dependencyTaskId: parseTaskId("dependency-reasons"),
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
        conflictDecisionId: "decision-reasons" as never,
        projectId: PROJECT_ID,
        result: "NO_CONFLICT",
        reason: "No conflict.",
        releaseCondition: "No release condition.",
        evidence: null,
        conflictingTaskIds: [],
        targetNodeIds: [],
        decidedBy: ACTOR_ID,
        decidedAt: new Date("2026-01-01T00:00:00.000Z"),
        inputSnapshotId: "snapshot-reasons",
        inputSnapshotHash: "sha256:0000000000000000000000000000000000000000000000000000000000000000" as never,
        version: VERSION.conflictDecision,
      },
      decisionResult: "NO_CONFLICT",
      conflictDecisionId: "decision-reasons",
      decisionVersion: VERSION.conflictDecision,
      inputSnapshotId: "snapshot-reasons",
      inputSnapshotHash: "sha256:0000000000000000000000000000000000000000000000000000000000000000",
      targetNodeIds: [],
      reason: "No conflict.",
      releaseCondition: "No release condition.",
    },
    map: {
      mapVersionId: "map-reasons",
      projectId: PROJECT_ID,
      repositoryId: "repository-reasons",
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
    repositoryId: "repository-reasons",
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
        sessionId: "session-reasons",
        restoreGeneration: VERSION.restoreGeneration,
        active: true,
        version: VERSION.runnerSession,
      },
      binding: {
        projectId: PROJECT_ID,
        repositoryId: "repository-reasons",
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
        repositoryId: "repository-reasons",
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

const cases: readonly [
  string,
  EligibilityReasonCode,
  (input: EligibilityInput) => EligibilityInput,
][] = [
  ["unassigned Task", "ASSIGNEE_REQUIRED", (input) => ({
    ...input,
    task: { ...input.task, assigneeUserId: null },
  })],
  ["expired Membership", "MEMBERSHIP_INVALID", (input) => ({
    ...input,
    membership: { ...input.membership, status: "LEFT", leftAt: new Date() },
  })],
  ["Viewer with enabled Permission", "PERMISSION_DISABLED", (input) => ({
    ...input,
    membership: { ...input.membership, roleKey: "VIEWER" },
    permission: { ...input.permission, roleKey: "VIEWER", enabled: true },
  })],
  ["disabled Permission", "PERMISSION_DISABLED", (input) => ({
    ...input,
    permission: { ...input.permission, enabled: false },
  })],
  ["full Runner slot", "EXECUTION_SLOT_UNAVAILABLE", (input) => ({
    ...input,
    runner: {
      ...input.runner,
      executionSlots: { ...input.runner.executionSlots, inUse: 1 },
    },
  })],
  ["Runner Owner limit reached", "EXECUTION_SLOT_UNAVAILABLE", (input) => ({
    ...input,
    runner: {
      ...input.runner,
      executionSlots: { ...input.runner.executionSlots, capacity: 2, inUse: 1 },
    },
  })],
  ["capacity exceeds Runner Owner limit", "EXECUTION_SLOT_UNAVAILABLE", (input) => ({
    ...input,
    runner: {
      ...input.runner,
      executionSlots: { ...input.runner.executionSlots, capacity: 2 },
    },
  })],
  ["Binding mismatch", "RUNNER_BINDING_MISMATCH", (input) => ({
    ...input,
    runner: {
      ...input.runner,
      binding: { ...input.runner.binding, repositoryId: "other-repository" },
    },
  })],
  ["stale Map Version", "STALE_VERSION", (input) => ({
    ...input,
    inputVersion: { ...input.inputVersion, map: VERSION.map + 1 },
  })],
];

test("returns no reasons for the fully eligible C0 input", () => {
  const result = evaluateTaskReceiptEligibilityReasons(validInput());
  assert.deepEqual(result, {
    ...evaluateTaskReceiptEligibility(validInput()),
    reasons: [],
  });
  assert.equal(Object.isFrozen(result), true);
  assert.equal(Object.isFrozen(result.reasons), true);
});

test("returns an actionable reason for every table-driven missing condition", () => {
  for (const [name, code, mutate] of cases) {
    const result = evaluateTaskReceiptEligibilityReasons(mutate(validInput()));
    const matching = result.reasons.filter((item) => item.code === code);
    assert.equal(result.eligible, false, name);
    assert.equal(matching.length > 0, true, name);
    for (const item of matching) {
      assert.notEqual(item.reason.trim(), "", name);
      assert.notEqual(item.releaseCondition.trim(), "", name);
      assert.equal(item.resolutionSteps.length >= 2, true, name);
      assert.equal(Object.isFrozen(item), true, name);
      assert.equal(Object.isFrozen(item.resolutionSteps), true, name);
    }
  }
});

test("assigns membership and permission changes to Project Admin", () => {
  const base = validInput();
  const membership = evaluateTaskReceiptEligibilityReasons(validInput({
    membership: { ...base.membership, status: "LEFT", leftAt: new Date() },
  })).reasons.find((item) => item.code === "MEMBERSHIP_INVALID");
  const permission = evaluateTaskReceiptEligibilityReasons(validInput({
    permission: { ...base.permission, enabled: false },
  })).reasons.find((item) => item.code === "PERMISSION_DISABLED");
  const viewer = evaluateTaskReceiptEligibilityReasons(validInput({
    membership: { ...base.membership, roleKey: "VIEWER" },
    permission: { ...base.permission, roleKey: "VIEWER", enabled: true },
  })).reasons.find((item) => item.code === "PERMISSION_DISABLED");

  assert.equal(membership?.nextOperator, "PROJECT_ADMIN");
  assert.equal(permission?.nextOperator, "PROJECT_ADMIN");
  assert.equal(viewer?.nextOperator, "PROJECT_ADMIN");
});

test("assigns execution limit changes to the Runner Owner", () => {
  const base = validInput();
  const result = evaluateTaskReceiptEligibilityReasons(validInput({
    runner: {
      ...base.runner,
      executionLimits: { ...base.runner.executionLimits, allowed: false },
    },
  }));
  const limit = result.reasons.find((item) => item.code === "EXECUTION_LIMIT_DENIED");

  assert.equal(result.eligible, false);
  assert.equal(limit?.nextOperator, "RUNNER_OWNER");
});

test("preserves IP-07A conflict reason metadata without mutation", () => {
  const input = validInput({
    conflict: {
      ...validInput().conflict,
      eligible: false,
      state: "BLOCKED",
      reasonCode: "CONFIRMED_CONFLICT",
      requiresReevaluation: false,
    },
  });
  const before = structuredClone(input);
  const result = evaluateTaskReceiptEligibilityReasons(input);
  const conflict = result.reasons.find(
    (item) => item.code === "CONFLICT_NOT_ELIGIBLE",
  );
  assert.equal(conflict?.conflictReasonCode, "CONFIRMED_CONFLICT");
  assert.equal(conflict?.nextOperator, "CONFLICT_REVIEWER");
  assert.deepEqual(input, before);
});

test("collects all stale version fields deterministically", () => {
  const input = validInput({
    inputVersion: { ...VERSION, map: VERSION.map + 1, executionSlots: 99 },
  });
  const first = evaluateTaskReceiptEligibilityReasons(input);
  const second = evaluateTaskReceiptEligibilityReasons(input);
  assert.deepEqual(first, second);
  assert.deepEqual(
    first.reasons
      .filter((item) => item.code === "STALE_VERSION")
      .map((item) => item.versionField),
    ["map", "executionSlots"],
  );
});
