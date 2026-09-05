import assert from "node:assert/strict";
import test from "node:test";

import {
  CONFLICT_DECISION_APPLICATION_RESERVATION_REQUIRED_CODE,
  CONFLICT_DECISION_APPLICATION_STALE_CODE,
  INITIAL_QUEUE_OR_RECEIPT,
  WAITING_RESUME,
  evaluateConflictDecisionApplication,
} from "@/src/control-server/conflict/conflict-decision-application.js";
import {
  CONFIRMED_CONFLICT,
  createConflictDecision,
} from "@/src/control-server/conflict/conflict-decision.js";
import {
  createConflictDecisionIdentity,
  validateConflictInput,
  type ConflictInput,
} from "@/src/control-server/conflict/conflict-input.js";
import type {
  ConflictSnapshot,
  ConflictSnapshotReference,
} from "@/src/control-server/conflict/conflict-snapshot.js";

const PROJECT_ID = "project-awop-07-03-c1";
const TASK_ID = "task-awop-07-03-c1";

function input(withReservation = true): ConflictInput {
  return validateConflictInput({
    schemaVersion: 1,
    projectId: PROJECT_ID,
    repositories: [{ projectId: PROJECT_ID, repositoryId: "repository-1", baseCommitSha: "commit-1" }],
    taskContractVersion: {
      projectId: PROJECT_ID,
      taskId: TASK_ID,
      contractVersionId: "contract-version-1",
      versionNumber: 1,
    },
    taskImpacts: [{
      projectId: PROJECT_ID,
      taskImpactId: "task-impact-1",
      taskId: TASK_ID,
      repositoryId: "repository-1",
      mapNodeId: "map-node-1",
      accessMode: "WRITE",
      operation: "MODIFY",
      beforeState: { state: "old" },
      afterState: { state: "new" },
    }],
    mapVersions: [{ projectId: PROJECT_ID, mapVersionId: "map-version-1", repositoryId: "repository-1", versionNumber: 1 }],
    analysisScopes: [{ projectId: PROJECT_ID, repositoryId: "repository-1", mode: "INITIAL", kind: "REPOSITORY", paths: ["*"] }],
    evidenceRefs: [],
    relatedTasks: [],
    dependencies: [],
    queue: { projectId: PROJECT_ID, revision: 1 },
    claims: [{ projectId: PROJECT_ID, claimId: "claim-1", taskId: TASK_ID, revision: 1 }],
    reservations: withReservation
      ? [{ projectId: PROJECT_ID, reservationId: "reservation-1", taskId: TASK_ID, revision: 1 }]
      : [],
  });
}

async function snapshot(withReservation = true): Promise<ConflictSnapshot> {
  const value = input(withReservation);
  const identity = await createConflictDecisionIdentity(value);
  const references: ConflictSnapshotReference[] = [
    { projectId: PROJECT_ID as ConflictSnapshot["projectId"], kind: "PROJECT", referenceId: PROJECT_ID, revision: 1 },
    { projectId: PROJECT_ID as ConflictSnapshot["projectId"], kind: "TASK", referenceId: TASK_ID, revision: 1 },
    { projectId: PROJECT_ID as ConflictSnapshot["projectId"], kind: "MAP_VERSION", referenceId: "map-version-1", revision: 1 },
    { projectId: PROJECT_ID as ConflictSnapshot["projectId"], kind: "QUEUE_ENTRY", referenceId: "queue-1", revision: 1 },
    { projectId: PROJECT_ID as ConflictSnapshot["projectId"], kind: "CLAIM", referenceId: "claim-1", revision: 1 },
  ];
  if (withReservation) {
    references.push({ projectId: PROJECT_ID as ConflictSnapshot["projectId"], kind: "RESERVATION", referenceId: "reservation-1", revision: 1 });
  }
  return {
    projectId: PROJECT_ID as ConflictSnapshot["projectId"],
    taskId: TASK_ID as ConflictSnapshot["taskId"],
    input: value,
    inputHash: identity.inputHash,
    decisionIdentity: identity,
    references,
  };
}

async function decision(result: "NO_CONFLICT" | typeof CONFIRMED_CONFLICT, inputSnapshot: ConflictSnapshot) {
  return createConflictDecision({
    projectId: PROJECT_ID,
    result,
    reason: "Conflict review recorded the current state.",
    releaseCondition: "The current inputs remain unchanged.",
    evidence: { source: "unit-test" },
    conflictingTaskIds: result === "NO_CONFLICT" ? [] : ["task-other"],
    targetNodeIds: ["map-node-1"],
    decidedBy: "reviewer-1",
    decidedAt: new Date("2026-09-05T00:00:00.000Z"),
    inputSnapshot,
  });
}

function heldReservationStatuses(inputSnapshot: ConflictSnapshot): readonly {
  reservationId: string;
  revision: number;
  status: string;
}[] {
  return inputSnapshot.input.reservations.map((reservation) => ({
    reservationId: reservation.reservationId,
    revision: inputSnapshot.references.find((reference) =>
      reference.kind === "RESERVATION" && reference.referenceId === reservation.reservationId,
    )?.revision ?? reservation.revision,
    status: "HELD",
  }));
}

test("allows WAITING_RESUME only with a current held Reservation", async () => {
  const inputSnapshot = await snapshot();
  const conflictDecision = await decision("NO_CONFLICT", inputSnapshot);
  const result = await evaluateConflictDecisionApplication({
    phase: WAITING_RESUME,
    decision: { ...conflictDecision, inputSnapshot },
    currentSnapshot: inputSnapshot,
    reservationStatuses: heldReservationStatuses(inputSnapshot),
  });

  assert.equal(result.status, "allowed");
  assert.equal(result.eligible, true);
  assert.equal(result.reservationRechecked, true);
  assert.equal(result.comparison.changed, false);
});

test("allows INITIAL_QUEUE_OR_RECEIPT without a Task Reservation", async () => {
  const inputSnapshot = await snapshot(false);
  const conflictDecision = await decision("NO_CONFLICT", inputSnapshot);
  const result = await evaluateConflictDecisionApplication({
    phase: INITIAL_QUEUE_OR_RECEIPT,
    decision: { ...conflictDecision, inputSnapshot },
    currentSnapshot: inputSnapshot,
  });

  assert.equal(result.status, "allowed");
  assert.equal(result.eligible, true);
  assert.equal(result.phase, INITIAL_QUEUE_OR_RECEIPT);
});

test("rechecks existing Reservations during INITIAL_QUEUE_OR_RECEIPT", async () => {
  const inputSnapshot = await snapshot();
  const conflictDecision = await decision("NO_CONFLICT", inputSnapshot);
  const result = await evaluateConflictDecisionApplication({
    phase: INITIAL_QUEUE_OR_RECEIPT,
    decision: { ...conflictDecision, inputSnapshot },
    currentSnapshot: inputSnapshot,
  });

  assert.equal(result.status, "rejected");
  assert.equal(result.code, CONFLICT_DECISION_APPLICATION_RESERVATION_REQUIRED_CODE);
  assert.equal(result.requiresReevaluation, true);
});

test("rejects WAITING_RESUME when the Task Reservation is missing", async () => {
  const inputSnapshot = await snapshot();
  const currentSnapshot = await snapshot(false);
  const conflictDecision = await decision("NO_CONFLICT", inputSnapshot);
  const result = await evaluateConflictDecisionApplication({
    phase: WAITING_RESUME,
    decision: { ...conflictDecision, inputSnapshot },
    currentSnapshot,
    reservationStatuses: [],
  });

  assert.equal(result.status, "rejected");
  assert.equal(result.code, CONFLICT_DECISION_APPLICATION_RESERVATION_REQUIRED_CODE);
  assert.equal(result.requiresReevaluation, true);
  assert.equal(result.recheck?.reason, "RESERVATION_NOT_AVAILABLE");
});

test("rejects WAITING_RESUME when the Task Reservation revision does not match", async () => {
  const inputSnapshot = await snapshot();
  const conflictDecision = await decision("NO_CONFLICT", inputSnapshot);
  const result = await evaluateConflictDecisionApplication({
    phase: WAITING_RESUME,
    decision: { ...conflictDecision, inputSnapshot },
    currentSnapshot: inputSnapshot,
    reservationStatuses: inputSnapshot.input.reservations.map((reservation) => ({
      reservationId: reservation.reservationId,
      revision: reservation.revision + 1,
      status: "HELD",
    })),
  });

  assert.equal(result.status, "rejected");
  assert.equal(result.code, CONFLICT_DECISION_APPLICATION_RESERVATION_REQUIRED_CODE);
  assert.equal(result.requiresReevaluation, true);
  assert.equal(result.recheck?.reason, "RESERVATION_NOT_AVAILABLE");
});

test("turns a post-decision Task, Map, Queue, Claim, or Reservation update into re-evaluation", async () => {
  const inputSnapshot = await snapshot();
  const conflictDecision = await decision("NO_CONFLICT", inputSnapshot);
  for (const kind of ["TASK", "MAP_VERSION", "QUEUE_ENTRY", "CLAIM", "RESERVATION"] as const) {
    const currentSnapshot = {
      ...inputSnapshot,
      references: inputSnapshot.references.map((reference) =>
        reference.kind === kind ? { ...reference, revision: reference.revision + 1 } : reference,
      ),
    };
    if (!currentSnapshot.references.some((reference) => reference.kind === kind)) continue;
    const result = await evaluateConflictDecisionApplication({
      phase: INITIAL_QUEUE_OR_RECEIPT,
      decision: { ...conflictDecision, inputSnapshot },
      currentSnapshot,
      reservationStatuses: heldReservationStatuses(currentSnapshot),
    });
    assert.equal(result.status, "rejected");
    assert.equal(result.code, CONFLICT_DECISION_APPLICATION_STALE_CODE);
    assert.equal(result.requiresReevaluation, true);
    assert.equal(result.recheck?.reason, "CONFLICT_INPUT_CHANGED");
    assert.equal(result.recheck?.changedReferenceKinds.includes(kind), true);
  }
});

test("rejects a released Reservation even when its Snapshot reference matches", async () => {
  const inputSnapshot = await snapshot();
  const conflictDecision = await decision("NO_CONFLICT", inputSnapshot);
  const result = await evaluateConflictDecisionApplication({
    phase: WAITING_RESUME,
    decision: { ...conflictDecision, inputSnapshot },
    currentSnapshot: inputSnapshot,
    reservationStatuses: inputSnapshot.input.reservations.map((reservation) => ({
      reservationId: reservation.reservationId,
      revision: reservation.revision,
      status: "RELEASED",
    })),
  });

  assert.equal(result.status, "rejected");
  assert.equal(result.code, CONFLICT_DECISION_APPLICATION_RESERVATION_REQUIRED_CODE);
  assert.equal(result.requiresReevaluation, true);
  assert.equal(result.recheck?.reason, "RESERVATION_NOT_AVAILABLE");
});

test("returns CONFIRMED_CONFLICT as an explicit unavailable reason", async () => {
  const inputSnapshot = await snapshot();
  const conflictDecision = await decision(CONFIRMED_CONFLICT, inputSnapshot);
  const result = await evaluateConflictDecisionApplication({
    phase: INITIAL_QUEUE_OR_RECEIPT,
    decision: { ...conflictDecision, inputSnapshot },
    currentSnapshot: inputSnapshot,
  });

  if (result.status !== "rejected") {
    throw new Error(`Expected rejected result, got ${result.status}.`);
  }
  assert.deepEqual(
    { status: result.status, eligible: result.eligible, code: result.code },
    { status: "rejected", eligible: false, code: "CONFIRMED_CONFLICT" },
  );
  assert.equal(result.requiresReevaluation, false);
});
