import assert from "node:assert/strict";
import test from "node:test";
import type { Prisma } from "@prisma/client";

import {
  CONFLICT_DECISION_APPLICATION_STALE_CODE,
  evaluateConflictDecisionApplicationForTesting,
  recheckConflictDecisionApplicationInTransaction,
  type ConflictDecisionApplicationResult,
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
import { readConflictSnapshotInTransaction } from "@/src/control-server/conflict/conflict-snapshot.js";
import { createProjectContext } from "@/src/control-server/persistence/project-context.js";

const PROJECT_ID = "project-awop-07-03-c2";
const TASK_ID = "task-awop-07-03-c2";
const CONFLICTING_TASK_ID = "task-awop-07-03-c2-conflicting";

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
    relatedTasks: [{
      projectId: PROJECT_ID,
      taskId: CONFLICTING_TASK_ID,
      contractVersionId: "contract-version-1",
      versionNumber: 1,
      revision: 1,
    }],
    dependencies: [{
      projectId: PROJECT_ID,
      taskId: TASK_ID,
      dependencyTaskId: CONFLICTING_TASK_ID,
      revision: 1,
    }],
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
    conflictingTaskIds: result === "NO_CONFLICT" ? [] : [CONFLICTING_TASK_ID],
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

type ApplicationTransactionOptions = Readonly<{
  phase?: "INITIAL_QUEUE_OR_RECEIPT" | "WAITING_RESUME";
  mapVersionRevision?: number;
  queueRevision?: number;
  reservationRevision?: number;
  reservationStatus?: string;
}>;

function applicationTransaction(
  decisionRecord: unknown = null,
  options: ApplicationTransactionOptions = {},
): Prisma.TransactionClient {
  const projectId = PROJECT_ID;
  const taskId = TASK_ID;
  const taskPlanId = "task-plan-1";
  const repositoryId = "repository-1";
  const contractVersionId = "contract-version-1";
  const mapVersionId = "map-version-1";
  const mapNodeId = "map-node-1";
  const taskImpactId = "task-impact-1";
  const claimId = "claim-1";
  const reservationId = "reservation-1";
  const updatedAt = new Date("2026-09-05T00:00:00.000Z");
  const mapVersionRevision = options.mapVersionRevision ?? 1;
  const queueRevision = options.queueRevision ?? 1;
  const reservationRevision = options.reservationRevision ?? 1;
  const reservationStatus = options.reservationStatus ?? "HELD";

  return {
    restoreGeneration: {
      findFirst: async () => ({ generation: 1n }),
    },
    conflictDecision: {
      findUnique: async () => decisionRecord,
    },
    project: {
      findUnique: async () => ({ projectId, version: 1 }),
    },
    task: {
      findUnique: async () => ({ taskId, projectId, taskPlanId, version: 1 }),
      findMany: async () => [
        { projectId, taskId, taskPlanId, version: 1 },
        { projectId, taskId: CONFLICTING_TASK_ID, taskPlanId, version: 1 },
      ],
    },
    taskPlan: {
      findUnique: async () => ({ projectId, approvedContractVersionId: contractVersionId }),
    },
    taskRepository: {
      findMany: async () => [{
        projectId,
        repositoryId,
        baseCommitSha: "commit-1",
        scope: [{ repositoryId, path: "*" }],
      }],
    },
    taskImpact: {
      findMany: async () => [{
        projectId,
        taskImpactId,
        taskId,
        mapVersionId,
        mapNodeId,
        accessMode: "WRITE",
        operation: "MODIFY",
        beforeState: { state: "old" },
        afterState: { state: "new" },
        evidenceId: null,
        updatedAt,
      }],
    },
    taskDependency: {
      findMany: async () => [{
        projectId,
        taskId,
        dependsOnTaskId: CONFLICTING_TASK_ID,
        createdAt: updatedAt,
      }],
    },
    taskQueueEntry: {
      findMany: async () => [{ projectId, queueEntryId: "queue-1", taskId, version: queueRevision }],
    },
    claim: {
      findMany: async () => [{ projectId, claimId, taskId, version: 1 }],
    },
    changeReservation: {
      findMany: async () => [{
        projectId,
        changeReservationId: reservationId,
        taskId,
        claimId,
        repositoryId,
        version: reservationRevision,
        status: reservationStatus,
      }],
    },
    contractVersion: {
      findUnique: async () => ({ projectId, contractVersionId, versionNumber: 1 }),
    },
    mapVersion: {
      findMany: async () => [{
        projectId,
        mapVersionId,
        repositoryId,
        versionNumber: 1,
        sourceDigest: "sha256:map",
        version: mapVersionRevision,
      }],
    },
    repository: {
      findMany: async () => [{ projectId, repositoryId, currentCommitSha: "commit-1", version: 1 }],
    },
    mapNode: {
      findMany: async () => [{
        projectId,
        mapNodeId,
        mapKind: "REPOSITORY_CODE_GRAPH",
        nodeKind: "FILE",
        identityKey: "file:src/app.ts",
      }],
    },
    mapVersionNode: {
      findMany: async () => [{ projectId, mapVersionId, mapNodeId, status: "ACTIVE" }],
    },
    evidence: {
      findMany: async () => [],
    },
    $queryRaw: async () => [],
  } as unknown as Prisma.TransactionClient;
}

async function applicationFor(
  result: Parameters<typeof decision>[0],
  options: ApplicationTransactionOptions = {},
) {
  const baselineSnapshot = await readConflictSnapshotInTransaction(
    applicationTransaction(),
    { projectId: PROJECT_ID, taskId: TASK_ID },
  );
  const inputSnapshot = baselineSnapshot;
  const conflictDecision = await decision(result, inputSnapshot);
  const now = new Date("2026-09-05T00:00:00.000Z");
  const decisionRecord = {
    ...conflictDecision,
    taskId: TASK_ID,
    inputSnapshot,
    restoreGeneration: 1n,
    createdAt: now,
    updatedAt: now,
  };
  const application = await recheckConflictDecisionApplicationInTransaction(
    applicationTransaction(decisionRecord, options),
    {
      phase: options.phase ?? "INITIAL_QUEUE_OR_RECEIPT",
      projectContext: createProjectContext(PROJECT_ID),
      conflictDecisionId: decisionRecord.conflictDecisionId,
      taskId: TASK_ID,
    },
  );
  return { application, conflictDecision };
}

test("maps all five persisted Decision results without running another conflict check", async () => {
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
    const { application, conflictDecision } = await applicationFor(expectedResult.result);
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
    assert.equal(eligibility.inputSnapshotId, conflictDecision.inputSnapshotId);
    assert.equal(eligibility.inputSnapshotHash, conflictDecision.inputSnapshotHash);
  }
});

test("never makes a stale Decision eligible after Map, Queue, or Reservation updates", async () => {
  const changedOptions: ReadonlyArray<ApplicationTransactionOptions> = [
    { mapVersionRevision: 2 },
    { queueRevision: 2 },
    { reservationRevision: 2 },
  ];

  for (const options of changedOptions) {
    const { application: staleApplication } = await applicationFor("NO_CONFLICT", options);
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
  const { application: releasedApplication } = await applicationFor("NO_CONFLICT", {
    phase: "WAITING_RESUME",
    reservationStatus: "RELEASED",
  });
  const eligibility = evaluateConflictEligibility(releasedApplication);

  assert.equal(eligibility.eligible, false);
  assert.equal(eligibility.state, "RECHECK_REQUIRED");
  assert.equal(eligibility.reasonCode, "RESERVATION_REQUIRED");
  assert.equal(eligibility.requiresReevaluation, true);
});

test("rejects pure evaluator output at the Eligibility boundary", async () => {
  const inputSnapshot = await snapshot();
  const conflictDecision = await decision("NO_CONFLICT", inputSnapshot);
  const untrustedApplication = await evaluateConflictDecisionApplicationForTesting({
    decision: { ...conflictDecision, inputSnapshot },
    currentSnapshot: inputSnapshot,
    reservationStatuses: heldReservationStatuses(inputSnapshot),
  });

  assert.throws(
    () => evaluateConflictEligibility(
      untrustedApplication as unknown as ConflictDecisionApplicationResult,
    ),
    TypeError,
  );
});

test("keeps CONFIRMED_CONFLICT as an explicit receipt-blocking reason", async () => {
  const { application } = await applicationFor("CONFIRMED_CONFLICT");
  const eligibility = evaluateConflictEligibility(application);

  assert.equal(eligibility.eligible, false);
  assert.equal(eligibility.state, "BLOCKED");
  assert.equal(eligibility.reasonCode, "CONFIRMED_CONFLICT");
  assert.equal(eligibility.reason, "Conflict review recorded CONFIRMED_CONFLICT.");
  assert.equal(eligibility.requiresReevaluation, false);
});

test("projects eligibility without mutating the C1 application result", async () => {
  const { application } = await applicationFor("NO_CONFLICT");
  const before = JSON.stringify(application);

  const eligibility = evaluateConflictEligibility(application);

  assert.equal(JSON.stringify(application), before);
  assert.equal(Object.isFrozen(eligibility), true);
  assert.equal(Object.isFrozen(eligibility.targetNodeIds), true);
});
