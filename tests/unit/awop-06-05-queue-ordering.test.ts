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
import { parseProjectId, parseTaskId } from "@/src/awop-protocol/contracts";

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

test("orders same-time directly contending entries by queue sequence", () => {
  const first = task("task-queue-second", 20, {
    accessMode: "WRITE",
    targetIds: ["node-shared"],
  });
  const second = task("task-queue-first", 19, {
    accessMode: "WRITE",
    targetIds: ["node-shared"],
  });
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

test("keeps READ tasks on the same target concurrently receivable", () => {
  const first = task("task-read-first", 1, { targetIds: ["node-shared"] });
  const second = task("task-read-second", 2, { targetIds: ["node-shared"] });
  const result = evaluateQueue({ projectId: PROJECT_ID, now: NOW, tasks: [second, first] });

  for (const taskId of ["task-read-first", "task-read-second"]) {
    const model = byTask(result, taskId);
    assert.equal(model.queuePosition, 0);
    assert.equal(model.isNext, true);
    assert.equal(model.receivable, true);
  }
});

test("keeps targetless and physically independent WRITE tasks concurrently receivable", () => {
  const targetless = task("task-targetless", 1, { accessMode: "WRITE" });
  const writeA = task("task-write-a", 2, {
    accessMode: "WRITE",
    targetIds: ["node-a"],
  });
  const writeB = task("task-write-b", 3, {
    accessMode: "WRITE",
    targetIds: ["node-b"],
  });
  const result = evaluateQueue({
    projectId: PROJECT_ID,
    now: NOW,
    tasks: [writeB, targetless, writeA],
  });

  for (const taskId of ["task-targetless", "task-write-a", "task-write-b"]) {
    const model = byTask(result, taskId);
    assert.equal(model.queuePosition, 0);
    assert.equal(model.isNext, true);
    assert.equal(model.receivable, true);
  }
});

test("does not serialize semantically independent WRITE tasks but honors an explicit conflict link", () => {
  const independentA = task("task-semantic-a", 1, {
    accessMode: "WRITE",
    targetIds: ["node-a"],
  });
  const independentB = task("task-semantic-b", 2, {
    accessMode: "WRITE",
    targetIds: ["node-b"],
  });
  const resultWithoutSemanticConflict = evaluateQueue({
    projectId: PROJECT_ID,
    now: NOW,
    tasks: [independentB, independentA],
  });
  assert.equal(byTask(resultWithoutSemanticConflict, "task-semantic-a").receivable, true);
  assert.equal(byTask(resultWithoutSemanticConflict, "task-semantic-b").receivable, true);

  const semanticallyBlockedB = {
    ...independentB,
    conflict: conflict({
      eligible: false,
      state: "WAITING",
      reasonCode: "WAITING_FOR_TURN",
      decisionResult: "WAITING_FOR_TURN",
      conflictingTaskIds: [independentA.taskId],
      targetNodeIds: ["semantic-node"],
      releaseCondition: "The earlier semantic change completes.",
    }),
  };
  const resultWithSemanticConflict = evaluateQueue({
    projectId: PROJECT_ID,
    now: NOW,
    tasks: [semanticallyBlockedB, independentA],
  });
  assert.equal(byTask(resultWithSemanticConflict, "task-semantic-a").receivable, true);
  assert.equal(byTask(resultWithSemanticConflict, "task-semantic-b").queuePosition, 1);
  assert.equal(byTask(resultWithSemanticConflict, "task-semantic-b").waitingReason?.code, "WAITING_FOR_TURN");
  assert.equal(byTask(resultWithSemanticConflict, "task-semantic-b").waitingReason?.predecessorTaskId, "task-semantic-a");
});

test("uses direct contention frontiers instead of serializing a connected component", () => {
  const first = task("task-frontier-a", 1, {
    accessMode: "WRITE",
    targetIds: ["node-a"],
  });
  const independent = task("task-frontier-c", 2, {
    accessMode: "WRITE",
    targetIds: ["node-b"],
  });
  const bridge = task("task-frontier-b", 3, {
    accessMode: "WRITE",
    targetIds: ["node-a", "node-b"],
  });

  const result = evaluateQueue({
    projectId: PROJECT_ID,
    now: NOW,
    tasks: [bridge, independent, first],
  });

  for (const taskId of ["task-frontier-a", "task-frontier-c"]) {
    const model = byTask(result, taskId);
    assert.equal(model.queuePosition, 0);
    assert.equal(model.isNext, true);
    assert.equal(model.receivable, true);
  }
  const waitingBridge = byTask(result, "task-frontier-b");
  assert.equal(waitingBridge.queuePosition, 2);
  assert.equal(waitingBridge.isNext, false);
  assert.equal(waitingBridge.receivable, false);
  assert.equal(waitingBridge.waitingReason?.code, "WAITING_FOR_TURN");
  assert.equal(waitingBridge.waitingReason?.predecessorTaskId, "task-frontier-a");

  const afterFirst = evaluateQueue({
    projectId: PROJECT_ID,
    now: NOW,
    tasks: [{ ...first, displayState: "DONE" }, independent, bridge],
  });
  const stillWaiting = byTask(afterFirst, "task-frontier-b");
  assert.equal(stillWaiting.queuePosition, 1);
  assert.equal(stillWaiting.waitingReason?.predecessorTaskId, "task-frontier-c");

  const afterBoth = evaluateQueue({
    projectId: PROJECT_ID,
    now: NOW,
    tasks: [{ ...first, displayState: "DONE" }, { ...independent, displayState: "DONE" }, bridge],
  });
  const releasedBridge = byTask(afterBoth, "task-frontier-b");
  assert.equal(releasedBridge.queuePosition, 0);
  assert.equal(releasedBridge.isNext, true);
  assert.equal(releasedBridge.receivable, true);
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
