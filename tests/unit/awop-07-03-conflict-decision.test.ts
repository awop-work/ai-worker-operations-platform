import assert from "node:assert/strict";
import test from "node:test";

import {
  CONFIRMED_CONFLICT,
  CONFLICT_DECISION_RESULTS,
  CONFLICT_DECISION_INCOMPLETE_REFERENCE_CODE,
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
  CONFLICT_DECISION_REPOSITORY_INVARIANT_VIOLATION_CODE,
  ConflictDecisionRepository,
  ConflictDecisionRepositoryError,
} from "@/src/control-server/persistence/conflict-decision-repository.js";
import { GenerationFenceError } from "@/src/control-server/persistence/generation-fence.js";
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

async function snapshotWithDecisionReferences(): Promise<ConflictSnapshot> {
  const value = validateConflictInput({
    ...input(),
    relatedTasks: [
      {
        projectId: PROJECT_ID,
        taskId: "task-related",
        contractVersionId: "contract-version-related",
        versionNumber: 1,
        revision: 1,
      },
    ],
    dependencies: [
      {
        projectId: PROJECT_ID,
        taskId: TASK_ID,
        dependencyTaskId: "task-related",
        revision: 1,
      },
    ],
    claims: [
      {
        projectId: PROJECT_ID,
        claimId: "claim-related",
        taskId: "task-related",
        revision: 1,
      },
    ],
    reservations: [
      {
        projectId: PROJECT_ID,
        reservationId: "reservation-related",
        taskId: "task-related",
        revision: 1,
      },
    ],
  });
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

test("requires result-specific counterpart and target references", async () => {
  const inputSnapshot = await snapshot();
  const identity = await createConflictDecisionIdentity(inputSnapshot.input);
  const base = {
    conflictDecisionId: identity.conflictDecisionId,
    projectId: PROJECT_ID,
    reason: "The Conflict Engine recorded a result.",
    releaseCondition: "The recorded condition is satisfied.",
    evidence: { source: "review" },
    targetNodeIds: ["map-node-1"],
    decidedBy: "user-reviewer",
    decidedAt: new Date("2026-09-05T00:00:00.000Z"),
    inputSnapshotId: identity.conflictDecisionId,
    inputSnapshotHash: identity.inputHash,
  };

  for (const result of ["DEPENDENCY", "WAITING_FOR_TURN", "CONFIRMED_CONFLICT"] as const) {
    assert.throws(
      () => validateConflictDecisionWithSnapshot({
        ...base,
        result,
        conflictingTaskIds: [],
      }, inputSnapshot),
      (error: unknown) =>
        error instanceof ConflictDecisionValidationError &&
        error.code === CONFLICT_DECISION_INCOMPLETE_REFERENCE_CODE &&
        error.field === "conflictingTaskIds",
    );
  }

  assert.throws(
    () => validateConflictDecisionWithSnapshot({
      ...base,
      result: "NO_CONFLICT",
      conflictingTaskIds: [TASK_ID],
    }, inputSnapshot),
    (error: unknown) =>
      error instanceof ConflictDecisionValidationError &&
      error.code === CONFLICT_DECISION_INCOMPLETE_REFERENCE_CODE &&
      error.field === "conflictingTaskIds",
  );

  assert.throws(
    () => validateConflictDecisionWithSnapshot({
      ...base,
      result: "CONFIRMED_CONFLICT",
      conflictingTaskIds: [TASK_ID],
      targetNodeIds: [],
    }, inputSnapshot),
    (error: unknown) =>
      error instanceof ConflictDecisionValidationError &&
      error.code === CONFLICT_DECISION_INCOMPLETE_REFERENCE_CODE &&
      error.field === "targetNodeIds",
  );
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
    conflictingTaskIds: [],
    targetNodeIds: ["map-node-1"],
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
  const inputSnapshot = await snapshotWithDecisionReferences();
  const decision = await createConflictDecision({
    projectId: PROJECT_ID,
    result: "CONFIRMED_CONFLICT",
    reason: "The same target is modified by two Tasks.",
    releaseCondition: "The conflicting change is resolved and reviewed.",
    evidence: { target: "map-node" },
    conflictingTaskIds: ["task-related"],
    targetNodeIds: ["map-node-1"],
    decidedBy: "user-reviewer",
    decidedAt: new Date("2026-09-05T00:00:00.000Z"),
    inputSnapshot,
  });
  const now = new Date("2026-09-05T00:00:00.000Z");
  const repository = new ConflictDecisionRepository(
    {} as never,
    async (operation) => operation({
      restoreGeneration: {
        findFirst: async () => ({ generation: 1n }),
      },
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
    actorId: "user-reviewer",
    decision,
    inputSnapshot,
    restoreGeneration: 1n,
  });
  assert.equal(record.conflictDecisionId, decision.conflictDecisionId);
  assert.equal(record.inputSnapshot.inputHash, inputSnapshot.inputHash);
});

test("returns the same null result for cross-Project and missing reads", async () => {
  const inputSnapshot = await snapshot();
  const decision = await createConflictDecision({
    projectId: PROJECT_ID,
    result: "CONFIRMED_CONFLICT",
    reason: "The same target is modified by two Tasks.",
    releaseCondition: "The conflicting change is resolved and reviewed.",
    evidence: { target: "map-node" },
    conflictingTaskIds: [TASK_ID],
    targetNodeIds: ["map-node-1"],
    decidedBy: "user-reviewer",
    decidedAt: new Date("2026-09-05T00:00:00.000Z"),
    inputSnapshot,
  });
  const now = new Date("2026-09-05T00:00:00.000Z");
  const readWheres: unknown[] = [];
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
          readWheres.push(input.where);
          const where = input.where as {
            projectId_conflictDecisionId?: {
              projectId: string;
              conflictDecisionId: string;
            };
          };
          if (
            where.projectId_conflictDecisionId?.projectId !== PROJECT_ID ||
            where.projectId_conflictDecisionId.conflictDecisionId !== decision.conflictDecisionId
          ) {
            return null;
          }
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

  const crossProject = await repository.read({
    projectContext: createProjectContext("project-awop-07-03-other"),
    conflictDecisionId: decision.conflictDecisionId,
  });
  const missing = await repository.read({
    projectContext: createProjectContext("project-awop-07-03-other"),
    conflictDecisionId: "missing-conflict-decision",
  });
  assert.equal(crossProject, null);
  assert.equal(missing, null);
  assert.deepEqual(readWheres, [
    {
      projectId_conflictDecisionId: {
        projectId: "project-awop-07-03-other",
        conflictDecisionId: decision.conflictDecisionId,
      },
    },
    {
      projectId_conflictDecisionId: {
        projectId: "project-awop-07-03-other",
        conflictDecisionId: "missing-conflict-decision",
      },
    },
  ]);
});

test("rejects a changed Snapshot before the transaction or database write", async () => {
  const inputSnapshot = await snapshot();
  const decision = await createConflictDecision({
    projectId: PROJECT_ID,
    result: "CONFIRMED_CONFLICT",
    reason: "The same target is modified by two Tasks.",
    releaseCondition: "The conflicting change is resolved and reviewed.",
    evidence: { target: "map-node" },
    conflictingTaskIds: [TASK_ID],
    targetNodeIds: ["map-node-1"],
    decidedBy: "trusted-actor",
    decidedAt: new Date("2026-09-05T00:00:00.000Z"),
    inputSnapshot,
  });
  const tamperedSnapshot = {
    ...inputSnapshot,
    input: {
      ...inputSnapshot.input,
      queue: { ...inputSnapshot.input.queue, revision: 2 },
    },
  };
  let writes = 0;
  let fenceReads = 0;
  const repository = new ConflictDecisionRepository(
    {} as never,
    async (operation) => operation({
      restoreGeneration: {
        findFirst: async () => {
          fenceReads += 1;
          return { generation: 1n };
        },
      },
      conflictDecision: {
        create: async () => {
          writes += 1;
          throw new Error("unexpected write");
        },
        findUnique: async () => null,
        findMany: async () => [],
      },
    } as never),
  );

  await assert.rejects(
    repository.create({
      projectContext: createProjectContext(PROJECT_ID),
      actorId: "trusted-actor",
      decision,
      inputSnapshot: tamperedSnapshot,
      restoreGeneration: 1n,
    }),
    (error: unknown) => error instanceof ConflictDecisionRepositoryError,
  );
  assert.equal(writes, 0);
  assert.equal(fenceReads, 0);
});

test("rejects a changed durable Snapshot on read", async () => {
  const inputSnapshot = await snapshot();
  const decision = await createConflictDecision({
    projectId: PROJECT_ID,
    result: "CONFIRMED_CONFLICT",
    reason: "The same target is modified by two Tasks.",
    releaseCondition: "The conflicting change is resolved and reviewed.",
    evidence: { target: "map-node" },
    conflictingTaskIds: [TASK_ID],
    targetNodeIds: ["map-node-1"],
    decidedBy: "trusted-actor",
    decidedAt: new Date("2026-09-05T00:00:00.000Z"),
    inputSnapshot,
  });
  const tamperedSnapshot = {
    ...inputSnapshot,
    input: {
      ...inputSnapshot.input,
      queue: { ...inputSnapshot.input.queue, revision: 2 },
    },
  };
  const now = new Date("2026-09-05T00:00:00.000Z");
  const repository = new ConflictDecisionRepository(
    {} as never,
    async (operation) => operation({
      conflictDecision: {
        create: async () => {
          throw new Error("unexpected write");
        },
        findUnique: async () => ({
          ...decision,
          taskId: TASK_ID,
          inputSnapshot: tamperedSnapshot,
          restoreGeneration: 1n,
          createdAt: now,
          updatedAt: now,
        }),
        findMany: async () => [],
      },
    } as never),
  );

  await assert.rejects(
    repository.read({
      projectContext: createProjectContext(PROJECT_ID),
      conflictDecisionId: decision.conflictDecisionId,
    }),
    (error: unknown) =>
      error instanceof ConflictDecisionRepositoryError &&
      error.code === CONFLICT_DECISION_REPOSITORY_INVARIANT_VIOLATION_CODE,
  );
});

test("binds references and the server-owned actor before persistence", async () => {
  const inputSnapshot = await snapshot();
  let runnerCalls = 0;
  const repository = new ConflictDecisionRepository(
    {} as never,
    async () => {
      runnerCalls += 1;
      throw new Error("unexpected transaction");
    },
  );
  const base = {
    projectId: PROJECT_ID,
    result: "CONFIRMED_CONFLICT" as const,
    reason: "The same target is modified by two Tasks.",
    releaseCondition: "The conflicting change is resolved and reviewed.",
    evidence: { target: "map-node" },
    decidedAt: new Date("2026-09-05T00:00:00.000Z"),
    inputSnapshot,
  };

  const unrelatedTaskDecision = await createConflictDecision({
    ...base,
    conflictingTaskIds: ["unrelated-task"],
    targetNodeIds: ["map-node-1"],
    decidedBy: "trusted-actor",
  });
  await assert.rejects(
    repository.create({
      projectContext: createProjectContext(PROJECT_ID),
      actorId: "trusted-actor",
      decision: unrelatedTaskDecision,
      inputSnapshot,
      restoreGeneration: 1n,
    }),
    (error: unknown) => error instanceof ConflictDecisionRepositoryError,
  );

  const selfConflictDecision = await createConflictDecision({
    ...base,
    conflictingTaskIds: [inputSnapshot.taskId],
    targetNodeIds: ["map-node-1"],
    decidedBy: "trusted-actor",
  });
  await assert.rejects(
    repository.create({
      projectContext: createProjectContext(PROJECT_ID),
      actorId: "trusted-actor",
      decision: selfConflictDecision,
      inputSnapshot,
      restoreGeneration: 1n,
    }),
    (error: unknown) => error instanceof ConflictDecisionRepositoryError,
  );

  const unrelatedNodeDecision = await createConflictDecision({
    ...base,
    conflictingTaskIds: [TASK_ID],
    targetNodeIds: ["unrelated-node"],
    decidedBy: "trusted-actor",
  });
  await assert.rejects(
    repository.create({
      projectContext: createProjectContext(PROJECT_ID),
      actorId: "trusted-actor",
      decision: unrelatedNodeDecision,
      inputSnapshot,
      restoreGeneration: 1n,
    }),
    (error: unknown) => error instanceof ConflictDecisionRepositoryError,
  );

  const replacementActorDecision = await createConflictDecision({
    ...base,
    conflictingTaskIds: [TASK_ID],
    targetNodeIds: ["map-node-1"],
    decidedBy: "decision-actor",
  });
  await assert.rejects(
    repository.create({
      projectContext: createProjectContext(PROJECT_ID),
      actorId: "trusted-actor",
      decision: replacementActorDecision,
      inputSnapshot,
      restoreGeneration: 1n,
    }),
    (error: unknown) => error instanceof ConflictDecisionRepositoryError,
  );
  assert.equal(runnerCalls, 0);
});

test("rejects a stale Restore Generation before the decision write", async () => {
  const inputSnapshot = await snapshotWithDecisionReferences();
  const decision = await createConflictDecision({
    projectId: PROJECT_ID,
    result: "CONFIRMED_CONFLICT",
    reason: "The same target is modified by two Tasks.",
    releaseCondition: "The conflicting change is resolved and reviewed.",
    evidence: { target: "map-node" },
    conflictingTaskIds: ["task-related"],
    targetNodeIds: ["map-node-1"],
    decidedBy: "trusted-actor",
    decidedAt: new Date("2026-09-05T00:00:00.000Z"),
    inputSnapshot,
  });
  let writes = 0;
  const repository = new ConflictDecisionRepository(
    {} as never,
    async (operation) => operation({
      restoreGeneration: {
        findFirst: async () => ({ generation: 7n }),
      },
      conflictDecision: {
        create: async () => {
          writes += 1;
          throw new Error("unexpected write");
        },
        findUnique: async () => null,
        findMany: async () => [],
      },
    } as never),
  );

  await assert.rejects(
    repository.create({
      projectContext: createProjectContext(PROJECT_ID),
      actorId: "trusted-actor",
      decision,
      inputSnapshot,
      restoreGeneration: 6n,
    }),
    (error: unknown) => error instanceof GenerationFenceError,
  );
  assert.equal(writes, 0);
});
