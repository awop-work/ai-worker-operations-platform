import assert from "node:assert/strict";
import test from "node:test";

import {
  CONFLICT_DECISION_APPLICATION_STALE_CODE,
  evaluateConflictDecisionApplication,
} from "@/src/control-server/conflict/conflict-decision-application.js";
import {
  evaluateConflictEligibility,
  type ConflictEligibilityResult,
} from "@/src/control-server/conflict/conflict-eligibility-contract.js";
import {
  createConflictDecision,
  type ConflictDecisionResult,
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

const PROJECT_ID = "project-awop-07-03-c2";
const TASK_ID = "task-awop-07-03-c2";

function input(): ConflictInput {
  return validateConflictInput({
    schemaVersion: 1,
    projectId: PROJECT_ID,
    repositories: [
      {
        projectId: PROJECT_ID,
        repositoryId: "repository-1",
        baseCommitSha: "commit-1",
      },
    ],
    taskContractVersion: {
      projectId: PROJECT_ID,
      taskId: TASK_ID,
      contractVersionId: "contract-version-1",
      versionNumber: 1,
    },
    taskImpacts: [
      {
        projectId: PROJECT_ID,
        taskImpactId: "task-impact-1",
        taskId: TASK_ID,
        repositoryId: "repository-1",
        mapNodeId: "map-node-1",
        accessMode: "WRITE",
        operation: "MODIFY",
        beforeState: { state: "old" },
        afterState: { state: "new" },
      },
    ],
    mapVersions: [
      {
        projectId: PROJECT_ID,
        mapVersionId: "map-version-1",
        repositoryId: "repository-1",
        versionNumber: 1,
      },
    ],
    analysisScopes: [
      {
        projectId: PROJECT_ID,
        repositoryId: "repository-1",
        mode: "INITIAL",
        kind: "REPOSITORY",
        paths: ["*"],
      },
    ],
    evidenceRefs: [],
    relatedTasks: [],
    dependencies: [],
    queue: { projectId: PROJECT_ID, revision: 1 },
    claims: [{ projectId: PROJECT_ID, claimId: "claim-1", taskId: TASK_ID, revision: 1 }],
    reservations: [
      {
        projectId: PROJECT_ID,
        reservationId: "reservation-1",
        taskId: TASK_ID,
        revision: 1,
      },
    ],
  });
}

async function snapshot(): Promise<ConflictSnapshot> {
  const value = input();
  const identity = await createConflictDecisionIdentity(value);
  const references: ConflictSnapshotReference[] = [
    {
      projectId: PROJECT_ID as ConflictSnapshot["projectId"],
      kind: "PROJECT",
      referenceId: PROJECT_ID,
      revision: 1,
    },
    {
      projectId: PROJECT_ID as ConflictSnapshot["projectId"],
      kind: "TASK",
      referenceId: TASK_ID,
      revision: 1,
    },
    {
      projectId: PROJECT_ID as ConflictSnapshot["projectId"],
      kind: "MAP_VERSION",
      referenceId: "map-version-1",
      revision: 1,
    },
    {
      projectId: PROJECT_ID as ConflictSnapshot["projectId"],
      kind: "QUEUE_ENTRY",
      referenceId: "queue-1",
      revision: 1,
    },
    {
      projectId: PROJECT_ID as ConflictSnapshot["projectId"],
      kind: "CLAIM",
      referenceId: "claim-1",
      revision: 1,
    },
    {
      projectId: PROJECT_ID as ConflictSnapshot["projectId"],
      kind: "RESERVATION",
      referenceId: "reservation-1",
      revision: 1,
    },
  ];
  return {
    projectId: PROJECT_ID as ConflictSnapshot["projectId"],
    taskId: TASK_ID as ConflictSnapshot["taskId"],
    input: value,
    inputHash: identity.inputHash,
    decisionIdentity: identity,
    references,
  };
}

async function decision(
  result: ConflictDecisionResult,
  inputSnapshot: ConflictSnapshot,
) {
  return createConflictDecision({
    projectId: PROJECT_ID,
    result,
    reason: `Conflict review recorded ${result}.`,
    releaseCondition: "The recorded condition is satisfied.",
    evidence: { source: "c2-contract-test", result },
    conflictingTaskIds: result === "NO_CONFLICT" ? [] : ["task-other"],
    targetNodeIds: ["map-node-1"],
    decidedBy: "reviewer-1",
    decidedAt: new Date("2026-09-05T00:00:00.000Z"),
    inputSnapshot,
  });
}

function heldReservationStatuses(inputSnapshot: ConflictSnapshot) {
  return inputSnapshot.input.reservations.map((reservation) => ({
    reservationId: reservation.reservationId,
    revision:
      inputSnapshot.references.find(
        (reference) =>
          reference.kind === "RESERVATION" &&
          reference.referenceId === reservation.reservationId,
      )?.revision ?? reservation.revision,
    status: "HELD",
  }));
}

async function applicationFor(
  result: Parameters<typeof decision>[0],
  inputSnapshot: ConflictSnapshot,
) {
  const conflictDecision = await decision(result, inputSnapshot);
  const application = await evaluateConflictDecisionApplication({
    decision: { ...conflictDecision, inputSnapshot },
    currentSnapshot: inputSnapshot,
    reservationStatuses:
      result === "NO_CONFLICT" ? heldReservationStatuses(inputSnapshot) : undefined,
  });
  return { application, conflictDecision };
}

test("maps all five persisted Decision results without running another conflict check", async () => {
  const inputSnapshot = await snapshot();
  const expected: ReadonlyArray<{
    result: Parameters<typeof decision>[0];
    state: ConflictEligibilityResult["state"];
    eligible: boolean;
    reasonCode: ConflictEligibilityResult["reasonCode"];
  }> = [
    { result: "NO_CONFLICT", state: "ELIGIBLE", eligible: true, reasonCode: "NO_CONFLICT" },
    { result: "DEPENDENCY", state: "WAITING", eligible: false, reasonCode: "DEPENDENCY" },
    {
      result: "WAITING_FOR_TURN",
      state: "WAITING",
      eligible: false,
      reasonCode: "WAITING_FOR_TURN",
    },
    {
      result: "CONFIRMED_CONFLICT",
      state: "BLOCKED",
      eligible: false,
      reasonCode: "CONFIRMED_CONFLICT",
    },
    {
      result: "NEEDS_HUMAN_DECISION",
      state: "BLOCKED",
      eligible: false,
      reasonCode: "NEEDS_HUMAN_DECISION",
    },
  ];

  for (const expectedResult of expected) {
    const { application, conflictDecision } = await applicationFor(
      expectedResult.result,
      inputSnapshot,
    );
    const eligibility = evaluateConflictEligibility(application);

    assert.deepEqual(
      {
        state: eligibility.state,
        eligible: eligibility.eligible,
        reasonCode: eligibility.reasonCode,
        decisionResult: eligibility.decisionResult,
      },
      {
        state: expectedResult.state,
        eligible: expectedResult.eligible,
        reasonCode: expectedResult.reasonCode,
        decisionResult: expectedResult.result,
      },
    );
    assert.equal(eligibility.reason, conflictDecision.reason);
    assert.equal(eligibility.releaseCondition, conflictDecision.releaseCondition);
    assert.equal(eligibility.inputSnapshotId, inputSnapshot.decisionIdentity.conflictDecisionId);
    assert.equal(eligibility.inputSnapshotHash, inputSnapshot.inputHash);
  }
});

test("never makes a stale Decision eligible after Map, Queue, or Reservation updates", async () => {
  const inputSnapshot = await snapshot();
  const { application: freshApplication } = await applicationFor("NO_CONFLICT", inputSnapshot);
  const decisionValue = freshApplication.decision;

  for (const kind of ["MAP_VERSION", "QUEUE_ENTRY", "RESERVATION"] as const) {
    const currentSnapshot: ConflictSnapshot = {
      ...inputSnapshot,
      references: inputSnapshot.references.map((reference) =>
        reference.kind === kind
          ? { ...reference, revision: reference.revision + 1 }
          : reference,
      ),
    };
    const staleApplication = await evaluateConflictDecisionApplication({
      decision: { ...decisionValue, inputSnapshot },
      currentSnapshot,
      reservationStatuses: heldReservationStatuses(currentSnapshot),
    });
    const eligibility = evaluateConflictEligibility(staleApplication);

    if (staleApplication.status !== "rejected") {
      throw new Error(`Expected rejected result, got ${staleApplication.status}.`);
    }
    assert.equal(staleApplication.code, CONFLICT_DECISION_APPLICATION_STALE_CODE);
    assert.equal(eligibility.eligible, false);
    assert.equal(eligibility.state, "RECHECK_REQUIRED");
    assert.equal(eligibility.reasonCode, CONFLICT_DECISION_APPLICATION_STALE_CODE);
    assert.equal(eligibility.requiresReevaluation, true);
  }
});

test("requires reevaluation when the Reservation is released immediately after the Decision", async () => {
  const inputSnapshot = await snapshot();
  const { application: freshApplication } = await applicationFor("NO_CONFLICT", inputSnapshot);
  const releasedApplication = await evaluateConflictDecisionApplication({
    decision: { ...freshApplication.decision, inputSnapshot },
    currentSnapshot: inputSnapshot,
    reservationStatuses: [
      {
        reservationId: "reservation-1",
        revision: 1,
        status: "RELEASED",
      },
    ],
  });
  const eligibility = evaluateConflictEligibility(releasedApplication);

  assert.equal(eligibility.eligible, false);
  assert.equal(eligibility.state, "RECHECK_REQUIRED");
  assert.equal(eligibility.reasonCode, "RESERVATION_REQUIRED");
  assert.equal(eligibility.requiresReevaluation, true);
});

test("keeps CONFIRMED_CONFLICT as an explicit receipt-blocking reason", async () => {
  const inputSnapshot = await snapshot();
  const { application } = await applicationFor("CONFIRMED_CONFLICT", inputSnapshot);
  const eligibility = evaluateConflictEligibility(application);

  assert.equal(eligibility.eligible, false);
  assert.equal(eligibility.state, "BLOCKED");
  assert.equal(eligibility.reasonCode, "CONFIRMED_CONFLICT");
  assert.equal(eligibility.reason, "Conflict review recorded CONFIRMED_CONFLICT.");
  assert.equal(eligibility.requiresReevaluation, false);
});

test("projects eligibility without mutating the C1 application result", async () => {
  const inputSnapshot = await snapshot();
  const { application } = await applicationFor("NO_CONFLICT", inputSnapshot);
  const before = JSON.stringify(application);

  const eligibility = evaluateConflictEligibility(application);

  assert.equal(JSON.stringify(application), before);
  assert.equal(Object.isFrozen(eligibility), true);
  assert.equal(Object.isFrozen(eligibility.targetNodeIds), true);
});
