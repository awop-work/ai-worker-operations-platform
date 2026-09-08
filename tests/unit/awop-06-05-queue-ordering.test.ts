import assert from "node:assert/strict";
import test from "node:test";

import {
  evaluateQueue,
  assertDependencyGraphAcyclic,
} from "@/src/control-server/task-assignment/queue/queue-ordering.js";
import {
  QueueDependencyCycleError,
  type QueueConflictProjection,
  type QueueTaskProjection,
} from "@/src/control-server/task-assignment/queue/queue-contract.js";
import { parseProjectId, parseTaskId } from "@/src/shared/contracts.js";

const PROJECT_ID = parseProjectId("project-awop-06-05-unit");
const NOW = new Date("2026-09-08T00:00:00.000Z");

function conflict(
  overrides: Partial<QueueConflictProjection> = {},
): QueueConflictProjection {
  return {
    eligible: true,
    state: "ELIGIBLE",
    reasonCode: "NO_CONFLICT",
    decisionResult: "NO_CONFLICT",
    conflictDecisionId: "decision-queue-unit",
    decisionVersion: 1,
    targetNodeIds: [],
    conflictingTaskIds: [],
    reason: "No conflict.",
    releaseCondition: "None.",
    ...overrides,
  };
}

function task(
  taskId: string,
  queueSequence: number,
  overrides: Partial<QueueTaskProjection> = {},
): QueueTaskProjection {
  const parsedTaskId = parseTaskId(taskId);
  const enqueuedAt = overrides.queueEntry?.enqueuedAt ?? new Date("2026-09-08T00:00:00.000Z");
  return {
    projectId: PROJECT_ID,
    taskId: parsedTaskId,
    displayState: "READY",
    accessMode: "READ",
    targetIds: [],
    queueEntry: {
      projectId: PROJECT_ID,
      queueEntryId: `queue-${taskId}`,
      taskId: parsedTaskId,
      queueSequence,
      status: "QUEUED",
      eligibleAt: new Date(enqueuedAt),
      enqueuedAt,
      version: 0,
    },
    dependencies: [],
    conflict: conflict(),
    manuallyHeld: false,
    blockedBeforeQueue: false,
    ...overrides,
  };
}

function byTask(result: ReturnType<typeof evaluateQueue>, taskId: string) {
  const found = result.find((entry) => entry.taskId === taskId);
  assert.ok(found, `missing Queue read model for ${taskId}`);
  return found;
}

test("orders same-time entries by queue sequence and exposes one receivable head", () => {
  const first = task("task-queue-second", 20);
  const second = task("task-queue-first", 19);
  const result = evaluateQueue({
    projectId: PROJECT_ID,
    now: NOW,
    tasks: [first, second],
  });

  assert.deepEqual(result.map((entry) => entry.taskId), ["task-queue-first", "task-queue-second"]);
  assert.equal(byTask(result, "task-queue-first").queuePosition, 0);
  assert.equal(byTask(result, "task-queue-first").receivable, true);
  assert.equal(byTask(result, "task-queue-second").queuePosition, 1);
  assert.equal(byTask(result, "task-queue-second").receivable, false);
});

test("waits for an earlier compatible WRITE Task without changing its original Queue timestamp", () => {
  const enqueuedAt = new Date("2026-09-07T12:00:00.000Z");
  const predecessor = task("task-predecessor", 1, {
    accessMode: "WRITE",
    targetIds: ["node-form"],
    queueEntry: {
      ...task("task-predecessor", 1).queueEntry!,
      enqueuedAt,
      eligibleAt: enqueuedAt,
    },
  });
  const follower = task("task-follower", 2, {
    accessMode: "WRITE",
    targetIds: ["node-form"],
    queueEntry: {
      ...task("task-follower", 2).queueEntry!,
      enqueuedAt: new Date("2026-09-07T12:01:00.000Z"),
      eligibleAt: new Date("2026-09-07T12:01:00.000Z"),
    },
    conflict: conflict({
      eligible: false,
      state: "WAITING",
      reasonCode: "WAITING_FOR_TURN",
      decisionResult: "WAITING_FOR_TURN",
      conflictingTaskIds: [parseTaskId("task-predecessor")],
      targetNodeIds: ["node-form"],
      releaseCondition: "Predecessor completes.",
    }),
  });

  const result = evaluateQueue({ projectId: PROJECT_ID, now: NOW, tasks: [follower, predecessor] });
  const model = byTask(result, "task-follower");
  assert.equal(model.internalState, "WAITING");
  assert.equal(model.waitingReason?.code, "WAITING_FOR_TURN");
  assert.equal(model.waitingReason?.predecessorTaskId, "task-predecessor");
  assert.equal(model.enqueuedAt.toISOString(), "2026-09-07T12:01:00.000Z");
  assert.equal(model.originalEnqueuedAt.toISOString(), "2026-09-07T12:01:00.000Z");
});

test("does not turn a specification conflict into FIFO and does not release it after predecessor completion", () => {
  const blocked = task("task-conflict", 2, {
    accessMode: "WRITE",
    targetIds: ["node-form"],
    conflict: conflict({
      eligible: false,
      state: "BLOCKED",
      reasonCode: "CONFIRMED_CONFLICT",
      decisionResult: "CONFIRMED_CONFLICT",
      targetNodeIds: ["node-form"],
      reason: "Acceptance criteria conflict.",
      releaseCondition: "A Human Gate resolves the specification.",
    }),
  });
  const completedPredecessor = task("task-completed", 1, {
    displayState: "DONE",
    accessMode: "WRITE",
    targetIds: ["node-form"],
  });

  const result = evaluateQueue({
    projectId: PROJECT_ID,
    now: NOW,
    tasks: [blocked, completedPredecessor],
  });
  const model = byTask(result, "task-conflict");
  assert.equal(model.internalState, "BLOCKED");
  assert.equal(model.waitingReason?.code, "CONFLICT_BLOCKED");
  assert.equal(model.waitingReason?.conflictReasonCode, "CONFIRMED_CONFLICT");
});

test("requires every dependency to be DONE and re-evaluates against the latest state", () => {
  const candidate = task("task-dependent", 1, {
    dependencies: [{
      projectId: PROJECT_ID,
      taskId: parseTaskId("task-dependent"),
      dependsOnTaskId: parseTaskId("task-prerequisite"),
      displayState: "IN_PROGRESS",
    }],
  });

  const waiting = byTask(evaluateQueue({ projectId: PROJECT_ID, now: NOW, tasks: [candidate] }), "task-dependent");
  assert.equal(waiting.eligible, false);
  assert.equal(waiting.waitingReason?.code, "DEPENDENCY_INCOMPLETE");

  const reevaluated = byTask(
    evaluateQueue({
      projectId: PROJECT_ID,
      now: NOW,
      tasks: [{
        ...candidate,
        dependencies: [{ ...candidate.dependencies[0], displayState: "DONE" }],
      }],
    }),
    "task-dependent",
  );
  assert.equal(reevaluated.eligible, true);
  assert.equal(reevaluated.waitingReason, null);

  const canceled = byTask(
    evaluateQueue({
      projectId: PROJECT_ID,
      now: NOW,
      tasks: [{
        ...candidate,
        dependencies: [{ ...candidate.dependencies[0], displayState: "CANCELED" }],
      }],
    }),
    "task-dependent",
  );
  assert.equal(canceled.waitingReason?.code, "DEPENDENCY_CANCELED");
});

test("rejects a cyclic dependency graph", () => {
  const taskA = task("task-cycle-a", 1);
  const taskB = task("task-cycle-b", 2);
  const a = {
    ...taskA,
    dependencies: [{
      projectId: PROJECT_ID,
      taskId: parseTaskId("task-cycle-a"),
      dependsOnTaskId: parseTaskId("task-cycle-b"),
      displayState: "IN_PROGRESS" as const,
    }],
  };
  const b = {
    ...taskB,
    dependencies: [{
      projectId: PROJECT_ID,
      taskId: parseTaskId("task-cycle-b"),
      dependsOnTaskId: parseTaskId("task-cycle-a"),
      displayState: "IN_PROGRESS" as const,
    }],
  };

  assert.throws(
    () => assertDependencyGraphAcyclic(PROJECT_ID, [a, b]),
    (error: unknown) => error instanceof QueueDependencyCycleError,
  );
});

test("keeps FIFO wait and manual hold as WAITING while exposing internal blockers", () => {
  const manual = task("task-manual-hold", 1, { manuallyHeld: true });
  const blockedBeforeQueue = task("task-prequeue-blocked", 2, { blockedBeforeQueue: true });
  const notYet = task("task-not-yet", 3, {
    queueEntry: {
      ...task("task-not-yet", 3).queueEntry!,
      eligibleAt: new Date("2026-09-09T00:00:00.000Z"),
    },
  });

  const result = evaluateQueue({ projectId: PROJECT_ID, now: NOW, tasks: [manual, blockedBeforeQueue, notYet] });
  assert.equal(byTask(result, "task-manual-hold").displayState, "WAITING");
  assert.equal(byTask(result, "task-manual-hold").internalState, "WAITING");
  assert.equal(byTask(result, "task-manual-hold").waitingReason?.code, "MANUAL_HOLD");
  assert.equal(byTask(result, "task-prequeue-blocked").waitingReason?.code, "BLOCKED_BEFORE_QUEUE");
  assert.equal(byTask(result, "task-not-yet").eligibleAtReached, false);
});
