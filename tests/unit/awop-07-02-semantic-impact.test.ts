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

function validInput(
  taskId: string,
  repositoryId: string,
  semantic?: Record<string, unknown>,
  accessMode: "READ" | "WRITE" = "WRITE",
): ReturnType<typeof validateConflictInput> {
  const state = semantic === undefined ? { enabled: true } : { semantic };
  return validateConflictInput({
    schemaVersion: 1,
    projectId: PROJECT_ID,
    repositories: [scoped({ repositoryId, baseCommitSha: `commit-${repositoryId}` })],
    taskContractVersion: scoped({
      taskId,
      contractVersionId: `contract-${taskId}`,
      versionNumber: 1,
    }),
    taskImpacts: [scoped({
      taskImpactId: `impact-${taskId}`,
      taskId,
      repositoryId,
      mapNodeId: `node-${taskId}`,
      mapKind: "REPOSITORY_CODE_GRAPH",
      nodeKind: "FILE",
      identityKey: `file:src/${taskId}.ts`,
      accessMode,
      operation: "MODIFY",
      beforeState: state,
      afterState: state,
    })],
    mapVersions: [scoped({
      mapVersionId: `map-${taskId}`,
      repositoryId,
      versionNumber: 1,
    })],
    analysisScopes: [scoped({
      repositoryId,
      mode: "INCREMENTAL",
      kind: "CHANGED_PATHS",
      paths: [`src/${taskId}.ts`],
    })],
    evidenceRefs: [],
    relatedTasks: [],
    dependencies: [],
    queue: scoped({ revision: 1 }),
    claims: [],
    reservations: [],
  });
}

function apiContract(version: string): Record<string, unknown> {
  return {
    api: {
      identity: "orders.v1",
      state: { response: { version } },
    },
  };
}

test("routes a compatible cross-repository API write to review", () => {
  const left = validInput("task-a", "repository-a", apiContract("stable"));
  const right = validInput("task-b", "repository-b", apiContract("stable"));

  const result = evaluateSemanticImpact(left, right);

  assert.equal(result.decision, NEEDS_SEMANTIC_REVIEW_CODE);
  assert.equal(result.physicalDecision, "NO_CONFLICT");
  assert.deepEqual(result.conflicts, []);
  assert.equal(result.unknown, false);
  assert.deepEqual(result, evaluateSemanticImpact(right, left));
  assert.deepEqual(result.evidence, [{
    leftTaskId: "task-a",
    rightTaskId: "task-b",
    leftRepositoryId: "repository-a",
    rightRepositoryId: "repository-b",
    kind: "API",
    semanticId: "orders.v1",
    leftAccessMode: "WRITE",
    rightAccessMode: "WRITE",
    relation: "COMPATIBLE_SAME_CONTRACT",
  }]);
});

test("reports incompatible API contract changes across repositories", () => {
  const left = validInput("task-a", "repository-a", apiContract("v1"));
  const right = validInput("task-b", "repository-b", apiContract("v2"));

  const result = evaluateSemanticImpact(left, right);

  assert.equal(result.decision, CONFLICT_SEMANTIC_CODE);
  assert.equal(result.conflicts.length, 1);
  assert.equal(result.conflicts[0]?.relation, "INCOMPATIBLE_CONTRACT");
});

test("compares data models, features, and use cases by explicit identity", () => {
  const left = validInput("task-a", "repository-a", {
    dataModel: { identity: "Order", state: { fields: ["id", "total"] } },
    feature: { identity: "checkout", state: { enabled: true } },
    useCase: { identity: "place-order", state: { version: 1 } },
  });
  const right = validInput("task-b", "repository-b", {
    dataModel: { identity: "Order", state: { fields: ["id"] } },
    feature: { identity: "checkout", state: { enabled: true } },
    useCase: { identity: "place-order", state: { version: 1 } },
  });

  const result = evaluateSemanticImpact(left, right);

  assert.equal(result.decision, CONFLICT_SEMANTIC_CODE);
  assert.deepEqual(result.conflicts.map(({ kind, semanticId }) => ({ kind, semanticId })), [
    { kind: "DATA", semanticId: "Order" },
  ]);
  assert.equal(result.evidence.length, 3);
});

test("keeps independent semantic targets executable even when repositories differ", () => {
  const left = validInput("task-a", "repository-a", {
    api: { identity: "orders.v1", state: { response: "orders" } },
  });
  const right = validInput("task-b", "repository-b", {
    api: { identity: "payments.v1", state: { response: "payments" } },
  });

  const result = evaluateSemanticImpact(left, right);

  assert.equal(result.decision, NO_CONFLICT_SEMANTIC_CODE);
  assert.deepEqual(result.evidence, []);
  assert.equal(result.unknown, false);
});

test("routes absent or malformed semantic relationships for review", () => {
  const missing = validInput("task-a", "repository-a", {
    api: { identity: "orders.v1", state: { response: "orders" } },
  });
  const ordinary = validInput("task-b", "repository-b");
  const malformed = validInput("task-c", "repository-c", {
    api: { state: { response: "orders" } },
  });

  const missingResult = evaluateSemanticImpact(missing, ordinary);
  const malformedResult = evaluateSemanticImpact(missing, malformed);

  assert.equal(missingResult.decision, NEEDS_SEMANTIC_REVIEW_CODE);
  assert.equal(missingResult.unknown, true);
  assert.equal(malformedResult.decision, NEEDS_SEMANTIC_REVIEW_CODE);
  assert.equal(malformedResult.unknown, true);
});

test("treats a semantic read/write pair as a conflict and freezes deterministic evidence", () => {
  const read = validInput("task-a", "repository-a", apiContract("stable"), "READ");
  const write = validInput("task-b", "repository-b", apiContract("stable"), "WRITE");

  const first = evaluateSemanticImpact(read, write);
  const second = evaluateSemanticImpact(read, write);

  assert.equal(first.decision, CONFLICT_SEMANTIC_CODE);
  assert.equal(first.conflicts[0]?.relation, "INCOMPATIBLE_CONTRACT");
  assert.equal(first.unknown, false);
  assert.deepEqual(first, second);
  assert.equal(Object.isFrozen(first), true);
  assert.equal(Object.isFrozen(first.evidence), true);
});
