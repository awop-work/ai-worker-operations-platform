import assert from "node:assert/strict";
import test from "node:test";

import {
  CONFIRMED_CONFLICT,
  CONFLICT_DECISION_RESULTS,
  ConflictDecisionValidationError,
  NEEDS_HUMAN_DECISION,
  createConflictDecision,
  validateConflictDecisionWithSnapshot,
} from "@/src/control-server/conflict/conflict-decision.js";
import {
  computeConflictInputHash,
  createConflictDecisionIdentity,
  validateConflictInput,
  type ConflictInput,
} from "@/src/control-server/conflict/conflict-input.js";
import type { ConflictSnapshot } from "@/src/control-server/conflict/conflict-snapshot.js";
import {
  CONFLICT_DECISION_REPOSITORY_PROJECT_SCOPE_VIOLATION_CODE,
  ConflictDecisionRepository,
  ConflictDecisionRepositoryError,
} from "@/src/control-server/persistence/conflict-decision-repository.js";
import { createProjectContext } from "@/src/control-server/persistence/project-context.js";

const PROJECT_ID = "project-awop-07-03";
const TASK_ID = "task-awop-07-03";

function input(): ConflictInput {
  return validateConflictInput({
    schemaVersion: 1,
    projectId: PROJECT_ID,
    repositories: [
      { projectId: PROJECT_ID, repositoryId: "repository-1", baseCommitSha: "commit-1" },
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
    claims: [],
    reservations: [],
  });
}

async function snapshot(): Promise<ConflictSnapshot> {
  const value = input();
  const identity = await createConflictDecisionIdentity(value);
  return {
    projectId: PROJECT_ID as ConflictSnapshot["projectId"],
    taskId: TASK_ID as ConflictSnapshot["taskId"],
    input: value,
    inputHash: identity.inputHash,
    decisionIdentity: identity,
    references: [
      { projectId: PROJECT_ID as ConflictSnapshot["projectId"], kind: "TASK", referenceId: TASK_ID, revision: 1 },
    ],
  };
}

test("defines and validates all five durable decision results", async () => {
  assert.deepEqual(CONFLICT_DECISION_RESULTS, [
    "NO_CONFLICT",
    "DEPENDENCY",
    "WAITING_FOR_TURN",
    "CONFIRMED_CONFLICT",
    "NEEDS_HUMAN_DECISION",
  ]);
  const inputSnapshot = await snapshot();
  const decisions = await Promise.all(CONFLICT_DECISION_RESULTS.map((result) =>
    createConflictDecision({
      projectId: PROJECT_ID,
      result,
      reason: "The Conflict Engine recorded a deterministic result.",
      releaseCondition: "The recorded condition is satisfied.",
      evidence: { source: "conflict-review", confidence: "confirmed" },
      conflictingTaskIds: result === "NO_CONFLICT" ? [] : ["task-other"],
      targetNodeIds: ["map-node-1"],
      decidedBy: "user-reviewer",
      decidedAt: new Date("2026-09-05T00:00:00.000Z"),
      inputSnapshot,
    }),
  ));

  assert.deepEqual(decisions.map((decision) => decision.result), CONFLICT_DECISION_RESULTS);
  assert.equal(decisions[4]?.result, NEEDS_HUMAN_DECISION);
  assert.equal(decisions[0]?.conflictDecisionId, inputSnapshot.decisionIdentity.conflictDecisionId);
  assert.equal(decisions[0]?.inputSnapshotHash, inputSnapshot.inputHash);
  assert.equal(Object.isFrozen(decisions[0]), true);
  assert.equal(Object.isFrozen(decisions[0]?.evidence), true);
  assert.equal(CONFIRMED_CONFLICT, "CONFIRMED_CONFLICT");
});

test("rejects missing reason, release condition, and evidence", async () => {
  const inputSnapshot = await snapshot();
  const identity = await createConflictDecisionIdentity(inputSnapshot.input);
  const base = {
    conflictDecisionId: identity.conflictDecisionId,
    projectId: PROJECT_ID,
    result: "NO_CONFLICT",
    reason: "reason",
    releaseCondition: "condition",
    evidence: { source: "review" },
    decidedBy: "user-reviewer",
    decidedAt: new Date("2026-09-05T00:00:00.000Z"),
    inputSnapshotId: identity.conflictDecisionId,
    inputSnapshotHash: identity.inputHash,
  };

  for (const [field, value] of [
    ["reason", ""],
    ["releaseCondition", ""],
    ["evidence", undefined],
  ] as const) {
    const candidate = { ...base, [field]: value };
    assert.throws(
      () => validateConflictDecisionWithSnapshot(candidate, inputSnapshot),
      (error: unknown) =>
        error instanceof ConflictDecisionValidationError &&
        (error.field === field || error.field === "evidence"),
    );
  }
});

test("rejects empty evidence objects and arrays", async () => {
  const inputSnapshot = await snapshot();
  const identity = await createConflictDecisionIdentity(inputSnapshot.input);
  const base = {
    conflictDecisionId: identity.conflictDecisionId,
    projectId: PROJECT_ID,
    result: "NO_CONFLICT",
    reason: "Independent targets.",
    releaseCondition: "No release condition is required.",
    decidedBy: "user-reviewer",
    decidedAt: new Date("2026-09-05T00:00:00.000Z"),
    inputSnapshotId: identity.conflictDecisionId,
    inputSnapshotHash: identity.inputHash,
  };

  for (const evidence of [{}, []]) {
    assert.throws(
      () => validateConflictDecisionWithSnapshot({ ...base, evidence }, inputSnapshot),
      (error: unknown) =>
        error instanceof ConflictDecisionValidationError &&
        error.field === "evidence",
    );
  }
});

test("rejects a Snapshot crossing the Project boundary", async () => {
  const inputSnapshot = await snapshot();
  const identity = await createConflictDecisionIdentity(inputSnapshot.input);
  const decision = {
    conflictDecisionId: identity.conflictDecisionId,
    projectId: PROJECT_ID,
    result: "NO_CONFLICT",
    reason: "Independent targets.",
    releaseCondition: "No release condition is required.",
    evidence: { source: "review" },
    decidedBy: "user-reviewer",
    decidedAt: new Date("2026-09-05T00:00:00.000Z"),
    inputSnapshotId: identity.conflictDecisionId,
    inputSnapshotHash: identity.inputHash,
  };
  const crossed = { ...inputSnapshot, projectId: "other-project" };

  assert.throws(
    () => validateConflictDecisionWithSnapshot(decision, crossed),
    (error: unknown) =>
      error instanceof ConflictDecisionValidationError &&
      error.code === "PROJECT_SCOPE_VIOLATION",
  );
  assert.equal((await computeConflictInputHash(inputSnapshot.input)), inputSnapshot.inputHash);
});

test("accepts a validated decision at the repository boundary", async () => {
  const inputSnapshot = await snapshot();
  const decision = await createConflictDecision({
    projectId: PROJECT_ID,
    result: "CONFIRMED_CONFLICT",
    reason: "The same target is modified by two Tasks.",
    releaseCondition: "The conflicting change is resolved and reviewed.",
    evidence: { target: "map-node" },
    conflictingTaskIds: ["task-other"],
    targetNodeIds: ["map-node-1"],
    decidedBy: "user-reviewer",
    decidedAt: new Date("2026-09-05T00:00:00.000Z"),
    inputSnapshot,
  });
  const now = new Date("2026-09-05T00:00:00.000Z");
  const repository = new ConflictDecisionRepository(
    {} as never,
    async (operation) => operation({
      conflictDecision: {
        create: async () => ({
          ...decision,
          taskId: TASK_ID,
          inputSnapshot,
          restoreGeneration: 1n,
          createdAt: now,
          updatedAt: now,
        }),
        findUnique: async () => null,
        findMany: async () => [],
      },
    } as never),
  );

  const record = await repository.create({
    projectContext: createProjectContext(PROJECT_ID),
    decision,
    inputSnapshot,
    restoreGeneration: 1n,
  });
  assert.equal(record.conflictDecisionId, decision.conflictDecisionId);
  assert.equal(record.inputSnapshot.inputHash, inputSnapshot.inputHash);
});

test("rejects a read when the durable Decision belongs to another Project", async () => {
  const inputSnapshot = await snapshot();
  const decision = await createConflictDecision({
    projectId: PROJECT_ID,
    result: "CONFIRMED_CONFLICT",
    reason: "The same target is modified by two Tasks.",
    releaseCondition: "The conflicting change is resolved and reviewed.",
    evidence: { target: "map-node" },
    conflictingTaskIds: ["task-other"],
    targetNodeIds: ["map-node-1"],
    decidedBy: "user-reviewer",
    decidedAt: new Date("2026-09-05T00:00:00.000Z"),
    inputSnapshot,
  });
  const now = new Date("2026-09-05T00:00:00.000Z");
  let readWhere: unknown;
  const repository = new ConflictDecisionRepository(
    {} as never,
    async (operation) => operation({
      conflictDecision: {
        create: async () => ({
          ...decision,
          taskId: TASK_ID,
          inputSnapshot,
          restoreGeneration: 1n,
          createdAt: now,
          updatedAt: now,
        }),
        findUnique: async (input: { where: unknown }) => {
          readWhere = input.where;
          return {
            ...decision,
            taskId: TASK_ID,
            inputSnapshot,
            restoreGeneration: 1n,
            createdAt: now,
            updatedAt: now,
          };
        },
        findMany: async () => [],
      },
    } as never),
  );

  await assert.rejects(
    repository.read({
      projectContext: createProjectContext("project-awop-07-03-other"),
      conflictDecisionId: decision.conflictDecisionId,
    }),
    (error: unknown) =>
      error instanceof ConflictDecisionRepositoryError &&
      error.code === CONFLICT_DECISION_REPOSITORY_PROJECT_SCOPE_VIOLATION_CODE,
  );
  assert.deepEqual(readWhere, { conflictDecisionId: decision.conflictDecisionId });
});
