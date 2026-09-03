import assert from "node:assert/strict";
import { test } from "node:test";

import {
  CONFLICT_SEMANTIC_CODE,
  NEEDS_SEMANTIC_REVIEW_CODE,
  NO_CONFLICT_SEMANTIC_CODE,
  evaluateSemanticImpact,
} from "@/src/control-server/conflict/conflict-semantic-impact.js";
import { validateConflictInput } from "@/src/control-server/conflict/conflict-input.js";

const PROJECT_ID = "project-a";

function scoped(fields: Record<string, unknown> = {}): Record<string, unknown> {
  return { projectId: PROJECT_ID, ...fields };
}

function semanticState(version: string) {
  return {
    semantic: {
      api: {
        identity: "orders.v1",
        state: { version },
      },
    },
  };
}

function impact(
  taskId: string,
  repositoryId: string,
  taskImpactId: string,
  operation: string,
  accessMode: "READ" | "WRITE",
  beforeState: unknown,
  afterState: unknown,
  mapNodeId = `node-${taskImpactId}`,
): Record<string, unknown> {
  return scoped({
    taskImpactId,
    taskId,
    repositoryId,
    mapNodeId,
    mapKind: "REPOSITORY_CODE_GRAPH",
    nodeKind: "FILE",
    identityKey: `file:src/${taskId}.ts`,
    accessMode,
    operation,
    beforeState,
    afterState,
  });
}

function input(
  taskId: string,
  repositoryId: string,
  taskImpacts: readonly Record<string, unknown>[],
  options: {
    paths?: readonly string[];
    relatedTasks?: readonly Record<string, unknown>[];
  } = {},
) {
  return validateConflictInput({
    schemaVersion: 1,
    projectId: PROJECT_ID,
    repositories: [scoped({ repositoryId, baseCommitSha: `commit-${repositoryId}` })],
    taskContractVersion: scoped({
      taskId,
      contractVersionId: `contract-${taskId}`,
      versionNumber: 1,
    }),
    taskImpacts,
    mapVersions: [scoped({
      mapVersionId: `map-${repositoryId}`,
      repositoryId,
      versionNumber: 1,
    })],
    analysisScopes: [scoped({
      repositoryId,
      mode: "INCREMENTAL",
      kind: "CHANGED_PATHS",
      paths: options.paths ?? [`src/${taskId}.ts`],
    })],
    evidenceRefs: [],
    relatedTasks: options.relatedTasks ?? [],
    dependencies: [],
    queue: scoped({ revision: 1 }),
    claims: [],
    reservations: [],
  });
}

function relatedTask(taskId: string): Record<string, unknown> {
  return scoped({
    taskId,
    contractVersionId: `contract-${taskId}`,
    versionNumber: 1,
    revision: 1,
  });
}

test("keeps compatible cross-repository write evidence but requires review", () => {
  const state = semanticState("stable");
  const left = input("task-a", "frontend", [
    impact("task-a", "frontend", "impact-a", "MODIFY", "WRITE", state, state),
  ]);
  const right = input("task-b", "backend", [
    impact("task-b", "backend", "impact-b", "MODIFY", "WRITE", state, state),
  ]);

  const result = evaluateSemanticImpact(left, right);

  assert.equal(result.decision, NEEDS_SEMANTIC_REVIEW_CODE);
  assert.equal(result.unknown, false);
  assert.deepEqual(result.conflicts, []);
  assert.deepEqual(result.evidence, [{
    leftTaskId: "task-a",
    rightTaskId: "task-b",
    leftRepositoryId: "frontend",
    rightRepositoryId: "backend",
    kind: "API",
    semanticId: "orders.v1",
    leftAccessMode: "WRITE",
    rightAccessMode: "WRITE",
    relation: "COMPATIBLE_SAME_CONTRACT",
  }]);
});

test("requires review for compatible writes on distinct same-repository physical targets", () => {
  const state = semanticState("stable");
  const left = input("task-a", "repository-a", [
    impact("task-a", "repository-a", "impact-left", "MODIFY", "WRITE", state, state, "node-left"),
  ]);
  const right = input("task-b", "repository-a", [
    impact("task-b", "repository-a", "impact-right", "MODIFY", "WRITE", state, state, "node-right"),
  ]);

  const result = evaluateSemanticImpact(left, right);

  assert.equal(result.physicalDecision, "NO_CONFLICT");
  assert.equal(result.decision, NEEDS_SEMANTIC_REVIEW_CODE);
  assert.equal(result.unknown, false);
  assert.deepEqual(result.conflicts, []);
  assert.deepEqual(result.evidence, [{
    leftTaskId: "task-a",
    rightTaskId: "task-b",
    leftRepositoryId: "repository-a",
    rightRepositoryId: "repository-a",
    kind: "API",
    semanticId: "orders.v1",
    leftAccessMode: "WRITE",
    rightAccessMode: "WRITE",
    relation: "COMPATIBLE_SAME_CONTRACT",
  }]);
  assert.deepEqual(result, evaluateSemanticImpact(right, left));
});

test("keeps same-contract READ/READ compatible", () => {
  const state = semanticState("stable");
  const left = input("task-a", "repository-a", [
    impact("task-a", "repository-a", "impact-a", "MODIFY", "READ", state, state),
  ]);
  const right = input("task-b", "repository-b", [
    impact("task-b", "repository-b", "impact-b", "MODIFY", "READ", state, state),
  ]);

  const result = evaluateSemanticImpact(left, right);

  assert.equal(result.decision, NO_CONFLICT_SEMANTIC_CODE);
  assert.equal(result.unknown, false);
  assert.equal(result.evidence[0]?.relation, "COMPATIBLE_SAME_CONTRACT");
});

test("limits semantic comparison to each input's contract task", () => {
  const state = semanticState("stable");
  const relatedState = semanticState("legacy");
  const left = input(
    "task-a",
    "repository-a",
    [
      impact("task-a", "repository-a", "impact-a", "MODIFY", "WRITE", state, state),
      impact("related-task", "repository-a", "impact-related", "MODIFY", "WRITE", relatedState, relatedState),
    ],
    { relatedTasks: [relatedTask("related-task")] },
  );
  const right = input("task-b", "repository-b", [
    impact("task-b", "repository-b", "impact-b", "MODIFY", "WRITE", state, state),
  ]);

  const result = evaluateSemanticImpact(left, right);

  assert.equal(result.decision, NEEDS_SEMANTIC_REVIEW_CODE);
  assert.equal(result.conflicts.length, 0);
  assert.equal(result.evidence.length, 1);
  assert.equal(result.evidence[0]?.leftTaskId, "task-a");
  assert.equal(result.evidence[0]?.semanticId, "orders.v1");
});

test("compares operation transitions instead of only effective state", () => {
  const state = semanticState("stable");
  const cases = [
    {
      name: "DELETE x MODIFY",
      leftOperation: "DELETE",
      leftBefore: state,
      leftAfter: {},
      rightOperation: "MODIFY",
      rightBefore: state,
      rightAfter: state,
    },
    {
      name: "ADD x MODIFY",
      leftOperation: "ADD",
      leftBefore: {},
      leftAfter: state,
      rightOperation: "MODIFY",
      rightBefore: state,
      rightAfter: state,
    },
  ] as const;

  for (const testCase of cases) {
    const left = input("task-a", "repository-a", [
      impact(
        "task-a",
        "repository-a",
        `impact-left-${testCase.leftOperation}`,
        testCase.leftOperation,
        "WRITE",
        testCase.leftBefore,
        testCase.leftAfter,
      ),
    ]);
    const right = input("task-b", "repository-b", [
      impact(
        "task-b",
        "repository-b",
        `impact-right-${testCase.leftOperation}`,
        testCase.rightOperation,
        "WRITE",
        testCase.rightBefore,
        testCase.rightAfter,
      ),
    ]);

    const result = evaluateSemanticImpact(left, right);

    assert.equal(result.decision, CONFLICT_SEMANTIC_CODE, testCase.name);
    assert.equal(result.conflicts.length, 1, testCase.name);
    assert.equal(result.conflicts[0]?.relation, "INCOMPATIBLE_CONTRACT", testCase.name);
  }
});

test("compares before and after state together", () => {
  const after = semanticState("stable");
  const left = input("task-a", "repository-a", [
    impact("task-a", "repository-a", "impact-left", "MODIFY", "WRITE", semanticState("v1"), after),
  ]);
  const right = input("task-b", "repository-b", [
    impact("task-b", "repository-b", "impact-right", "MODIFY", "WRITE", semanticState("v2"), after),
  ]);

  const result = evaluateSemanticImpact(left, right);

  assert.equal(result.decision, CONFLICT_SEMANTIC_CODE);
  assert.equal(result.conflicts.length, 1);
});

test("routes incomplete transitions and unknown operations to review", () => {
  const state = semanticState("stable");
  const partial = input("task-a", "repository-a", [
    impact("task-a", "repository-a", "impact-partial", "MODIFY", "WRITE", state, {}),
  ]);
  const unknownOperation = input("task-c", "repository-c", [
    impact("task-c", "repository-c", "impact-unknown", "RENAME", "WRITE", state, state),
  ]);
  const right = input("task-b", "repository-b", [
    impact("task-b", "repository-b", "impact-right", "MODIFY", "WRITE", state, state),
  ]);

  const partialResult = evaluateSemanticImpact(partial, right);
  const unknownResult = evaluateSemanticImpact(unknownOperation, right);

  assert.equal(partialResult.decision, NEEDS_SEMANTIC_REVIEW_CODE);
  assert.equal(partialResult.unknown, true);
  assert.equal(unknownResult.decision, NEEDS_SEMANTIC_REVIEW_CODE);
  assert.equal(unknownResult.unknown, true);
});

test("does not turn a physical conflict into semantic NO_CONFLICT", () => {
  const state = semanticState("stable");
  const left = input("task-a", "repository-a", [
    impact("task-a", "repository-a", "impact-left", "MODIFY", "WRITE", state, state, "shared-node"),
  ]);
  const right = input("task-b", "repository-a", [
    impact("task-b", "repository-a", "impact-right", "MODIFY", "WRITE", state, state, "shared-node"),
  ]);

  const result = evaluateSemanticImpact(left, right);

  assert.equal(result.physicalDecision, CONFLICT_SEMANTIC_CODE);
  assert.equal(result.decision, CONFLICT_SEMANTIC_CODE);
  assert.notEqual(result.decision, NO_CONFLICT_SEMANTIC_CODE);
});
