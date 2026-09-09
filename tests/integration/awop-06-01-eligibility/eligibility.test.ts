import assert from "node:assert/strict";
import test from "node:test";

import {
  evaluateTaskReceiptEligibility,
  type EligibilityInput,
  type EligibilityInputVersion,
} from "@/src/control-server/task-assignment/eligibility-input-predicate.js";
import {
  evaluateTaskReceiptEligibilityReasons,
  type EligibilityNextOperator,
  type EligibilityReasonCode,
} from "@/src/control-server/task-assignment/eligibility-reasons-contract.js";
import {
  parseProjectId,
  parseRestoreGeneration,
  parseRunnerId,
  parseTaskId,
} from "@/src/awop-protocol/contracts";

const PROJECT_ID = parseProjectId("project-eligibility-integration");
const FOREIGN_PROJECT_ID = parseProjectId("project-eligibility-foreign");
const TASK_ID = parseTaskId("task-eligibility-integration");
const RUNNER_ID = parseRunnerId("runner-eligibility-integration");
const FOREIGN_RUNNER_ID = parseRunnerId("runner-eligibility-foreign");
const ACTOR_ID = "user-eligibility-integration";
const REPOSITORY_ID = "repository-eligibility-integration";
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
}) satisfies EligibilityInputVersion;

type ProjectProjection = Pick<
  EligibilityInput,
  | "projectId"
  | "actorUserId"
  | "inputVersion"
  | "membership"
  | "permission"
  | "conflict"
  | "map"
  | "repositoryId"
>;

type TaskProjection = Pick<
  EligibilityInput,
  "task" | "dependencies" | "taskGroup" | "queue"
>;

type RunnerProjection = Pick<EligibilityInput, "runner">;

function createProjectProjection(): ProjectProjection {
  return {
    projectId: PROJECT_ID,
    actorUserId: ACTOR_ID,
    inputVersion: VERSION,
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
    conflict: {
      eligible: true,
      state: "ELIGIBLE",
      reasonCode: "NO_CONFLICT",
      requiresReevaluation: false,
      decision: {
        schemaVersion: 1,
        conflictDecisionId: "decision-eligibility-integration" as never,
        projectId: PROJECT_ID,
        result: "NO_CONFLICT",
        reason: "No conflict.",
        releaseCondition: "No release condition.",
        evidence: null,
        conflictingTaskIds: [],
        targetNodeIds: [],
        decidedBy: ACTOR_ID,
        decidedAt: new Date("2026-01-01T00:00:00.000Z"),
        inputSnapshotId: "snapshot-eligibility-integration",
        inputSnapshotHash:
          "sha256:0000000000000000000000000000000000000000000000000000000000000000" as never,
        version: VERSION.conflictDecision,
      },
      decisionResult: "NO_CONFLICT",
      conflictDecisionId: "decision-eligibility-integration",
      decisionVersion: VERSION.conflictDecision,
      inputSnapshotId: "snapshot-eligibility-integration",
      inputSnapshotHash:
        "sha256:0000000000000000000000000000000000000000000000000000000000000000",
      targetNodeIds: [],
      reason: "No conflict.",
      releaseCondition: "No release condition.",
    },
    map: {
      mapVersionId: "map-eligibility-integration",
      projectId: PROJECT_ID,
      repositoryId: REPOSITORY_ID,
      versionNumber: 8,
      mapKind: "REPOSITORY_CODE_GRAPH",
      status: "CURRENT",
      version: VERSION.map,
    },
    repositoryId: REPOSITORY_ID,
  };
}

function createTaskProjection(): TaskProjection {
  const taskGroup = {
    projectId: PROJECT_ID,
    taskGroupId: "group-eligibility-integration",
    status: "READY" as const,
    version: VERSION.taskGroup,
  };

  return {
    task: {
      projectId: PROJECT_ID,
      taskId: TASK_ID,
      displayState: "READY",
      assigneeUserId: ACTOR_ID,
      taskGroupId: taskGroup.taskGroupId,
      version: VERSION.task,
    },
    dependencies: [
      {
        projectId: PROJECT_ID,
        taskId: TASK_ID,
        dependencyTaskId: parseTaskId("dependency-eligibility-integration"),
        displayState: "DONE",
        version: VERSION.dependencies,
      },
    ],
    taskGroup,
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
  };
}

function createRunnerProjection(): RunnerProjection {
  return {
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
        sessionId: "session-eligibility-integration",
        restoreGeneration: VERSION.restoreGeneration,
        active: true,
        version: VERSION.runnerSession,
      },
      binding: {
        projectId: PROJECT_ID,
        repositoryId: REPOSITORY_ID,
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
        repositoryId: REPOSITORY_ID,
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
  };
}

function composeEligibilityInput(
  project: ProjectProjection,
  task: TaskProjection,
  runner: RunnerProjection,
): EligibilityInput {
  return { ...project, ...task, ...runner };
}

function validInput(): EligibilityInput {
  return composeEligibilityInput(
    createProjectProjection(),
    createTaskProjection(),
    createRunnerProjection(),
  );
}

type NegativeCase = Readonly<{
  name: string;
  code: EligibilityReasonCode;
  nextOperator: EligibilityNextOperator;
  mutate: (input: EligibilityInput) => EligibilityInput;
  versionField?: keyof EligibilityInputVersion;
}>;

const negativeCases: readonly NegativeCase[] = [
  {
    name: "client-selected project does not override project-scoped projections",
    code: "PROJECT_SCOPE_MISMATCH",
    nextOperator: "SYSTEM",
    mutate: (input) => ({
      ...input,
      projectId: FOREIGN_PROJECT_ID,
    }),
  },
  {
    name: "foreign Task projection",
    code: "PROJECT_SCOPE_MISMATCH",
    nextOperator: "SYSTEM",
    mutate: (input) => ({
      ...input,
      task: { ...input.task, projectId: FOREIGN_PROJECT_ID },
    }),
  },
  {
    name: "unassigned Task",
    code: "ASSIGNEE_REQUIRED",
    nextOperator: "PROJECT_ADMIN_OR_MEMBER",
    mutate: (input) => ({
      ...input,
      task: { ...input.task, assigneeUserId: null },
    }),
  },
  {
    name: "expired Membership",
    code: "MEMBERSHIP_INVALID",
    nextOperator: "PROJECT_ADMIN",
    mutate: (input) => ({
      ...input,
      membership: { ...input.membership, status: "LEFT" },
    }),
  },
  {
    name: "disabled Permission",
    code: "PERMISSION_DISABLED",
    nextOperator: "PROJECT_ADMIN",
    mutate: (input) => ({
      ...input,
      permission: { ...input.permission, enabled: false },
    }),
  },
  {
    name: "Viewer with enabled TASK_RECEIVE projection",
    code: "PERMISSION_DISABLED",
    nextOperator: "PROJECT_ADMIN",
    mutate: (input) => ({
      ...input,
      membership: { ...input.membership, roleKey: "VIEWER" },
      permission: { ...input.permission, roleKey: "VIEWER", enabled: true },
    }),
  },
  {
    name: "full Runner slot",
    code: "EXECUTION_SLOT_UNAVAILABLE",
    nextOperator: "SYSTEM",
    mutate: (input) => ({
      ...input,
      runner: {
        ...input.runner,
        executionSlots: { ...input.runner.executionSlots, inUse: 1 },
      },
    }),
  },
  {
    name: "Runner Owner execution limit reached",
    code: "EXECUTION_SLOT_UNAVAILABLE",
    nextOperator: "SYSTEM",
    mutate: (input) => ({
      ...input,
      runner: {
        ...input.runner,
        executionSlots: { ...input.runner.executionSlots, capacity: 2, inUse: 1 },
      },
    }),
  },
  {
    name: "physical capacity exceeds Runner Owner limit",
    code: "EXECUTION_SLOT_UNAVAILABLE",
    nextOperator: "SYSTEM",
    mutate: (input) => ({
      ...input,
      runner: {
        ...input.runner,
        executionSlots: { ...input.runner.executionSlots, capacity: 2 },
      },
    }),
  },
  {
    name: "execution limit denied",
    code: "EXECUTION_LIMIT_DENIED",
    nextOperator: "RUNNER_OWNER",
    mutate: (input) => ({
      ...input,
      runner: {
        ...input.runner,
        executionLimits: { ...input.runner.executionLimits, allowed: false },
      },
    }),
  },
  {
    name: "Binding mismatch",
    code: "RUNNER_BINDING_MISMATCH",
    nextOperator: "PROJECT_ADMIN_OR_MEMBER",
    mutate: (input) => ({
      ...input,
      runner: {
        ...input.runner,
        binding: { ...input.runner.binding, runnerId: FOREIGN_RUNNER_ID },
      },
    }),
  },
  {
    name: "client-selected Runner does not override Runner projections",
    code: "RUNNER_BINDING_MISMATCH",
    nextOperator: "PROJECT_ADMIN_OR_MEMBER",
    mutate: (input) => ({
      ...input,
      runner: { ...input.runner, runnerId: FOREIGN_RUNNER_ID },
    }),
  },
  {
    name: "stale Map Version",
    code: "STALE_VERSION",
    nextOperator: "SYSTEM",
    versionField: "map",
    mutate: (input) => ({
      ...input,
      inputVersion: { ...input.inputVersion, map: VERSION.map + 1 },
    }),
  },
];

test("composes Project, Task, and Runner projections into one receipt decision", () => {
  const project = createProjectProjection();
  const task = createTaskProjection();
  const runner = createRunnerProjection();
  const input = composeEligibilityInput(project, task, runner);

  const c0Result = evaluateTaskReceiptEligibility(input);
  const c1Result = evaluateTaskReceiptEligibilityReasons(input);

  assert.deepEqual(c0Result, {
    eligible: true,
    userId: project.actorUserId,
    runnerId: runner.runner.runnerId,
    inputVersion: project.inputVersion,
  });
  assert.deepEqual(c1Result, { ...c0Result, reasons: [] });
  assert.equal(c1Result.userId, task.task.assigneeUserId);
  assert.equal(c1Result.runnerId, runner.runner.binding.runnerId);
});

test("rejects composed projections when any representative receipt condition fails", () => {
  for (const testCase of negativeCases) {
    const input = testCase.mutate(validInput());
    const result = evaluateTaskReceiptEligibilityReasons(input);
    const matchingReasons = result.reasons.filter(
      (item) => item.code === testCase.code,
    );

    assert.equal(result.eligible, false, testCase.name);
    assert.equal(result.userId, null, testCase.name);
    assert.equal(result.runnerId, null, testCase.name);
    assert.deepEqual(result.inputVersion, input.inputVersion, testCase.name);
    assert.ok(matchingReasons.length > 0, testCase.name);

    for (const item of matchingReasons) {
      assert.notEqual(item.reason.trim(), "", testCase.name);
      assert.equal(item.nextOperator, testCase.nextOperator, testCase.name);
      assert.notEqual(item.releaseCondition.trim(), "", testCase.name);
      assert.ok(item.resolutionSteps.length >= 2, testCase.name);
    }

    if (testCase.versionField !== undefined) {
      assert.ok(
        matchingReasons.some((item) => item.versionField === testCase.versionField),
        testCase.name,
      );
    }
  }
});

test("keeps C0 and C1 deterministic and leaves the fixed projections unchanged", () => {
  const input = validInput();
  const before = structuredClone(input);

  const firstC0 = evaluateTaskReceiptEligibility(input);
  const secondC0 = evaluateTaskReceiptEligibility(input);
  const firstC1 = evaluateTaskReceiptEligibilityReasons(input);
  const secondC1 = evaluateTaskReceiptEligibilityReasons(input);

  assert.deepEqual(firstC0, secondC0);
  assert.deepEqual(firstC1, secondC1);
  assert.deepEqual(input, before);
});
