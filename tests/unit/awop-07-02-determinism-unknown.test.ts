import assert from "node:assert/strict";
import { test } from "node:test";

import {
  CONFLICT_SEMANTIC_CODE,
  NEEDS_SEMANTIC_REVIEW_CODE,
  NO_CONFLICT_SEMANTIC_CODE,
  evaluateSemanticImpact,
} from "@/src/control-server/conflict/conflict-semantic-impact.js";
import { validateConflictInput } from "@/src/control-server/conflict/conflict-input.js";
import type { ConflictSnapshot } from "@/src/control-server/conflict/conflict-snapshot.js";

const PROJECT_ID = "project-a";

function scoped(fields: Record<string, unknown> = {}): Record<string, unknown> {
  return { projectId: PROJECT_ID, ...fields };
}

function input(
  taskId: string,
  repositoryId: string,
  impacts: readonly Record<string, unknown>[],
  paths = [`src/${taskId}.ts`],
) {
  return validateConflictInput({
    schemaVersion: 1,
    projectId: PROJECT_ID,
    repositories: [scoped({ repositoryId, baseCommitSha: `commit-${repositoryId}` })],
    taskContractVersion: scoped({ taskId, contractVersionId: `contract-${taskId}`, versionNumber: 1 }),
    taskImpacts: impacts,
    mapVersions: [scoped({ mapVersionId: `map-${taskId}`, repositoryId, versionNumber: 1 })],
    analysisScopes: [scoped({ repositoryId, mode: "INCREMENTAL", kind: "CHANGED_PATHS", paths })],
    evidenceRefs: [],
    relatedTasks: [],
    dependencies: [],
    queue: scoped({ revision: 1 }),
    claims: [],
    reservations: [],
  });
}

function impact(
  taskId: string,
  repositoryId: string,
  taskImpactId: string,
  state: unknown,
  overrides: Record<string, unknown> = {},
): Record<string, unknown> {
  return scoped({
    taskImpactId,
    taskId,
    repositoryId,
    mapNodeId: `node-${taskImpactId}`,
    mapKind: "REPOSITORY_CODE_GRAPH",
    nodeKind: "FILE",
    identityKey: `file:src/${taskId}.ts`,
    accessMode: "WRITE",
    operation: "MODIFY",
    beforeState: state,
    afterState: state,
    ...overrides,
  });
}

function apiState(version: string) {
  return { semantic: { api: { identity: "orders.v1", state: { version } } } };
}

test("routes an unknown Node without semantic metadata to review", () => {
  const unknownNode = input("task-a", "repository-a", [
    impact("task-a", "repository-a", "impact-unknown-node", { enabled: true }),
  ]);
  const known = input("task-b", "repository-b", [
    impact("task-b", "repository-b", "impact-known", apiState("stable")),
  ]);

  const result = evaluateSemanticImpact(unknownNode, known);

  assert.equal(result.decision, NEEDS_SEMANTIC_REVIEW_CODE);
  assert.equal(result.unknown, true);
  assert.notEqual(result.decision, NO_CONFLICT_SEMANTIC_CODE);
  assert.deepEqual(result, evaluateSemanticImpact(known, unknownNode));
});

test("routes a partially analyzed semantic transition to review", () => {
  const partial = input("task-a", "repository-a", [
    impact("task-a", "repository-a", "impact-partial", {
      semantic: { api: { identity: "orders.v1", state: { version: "stable" } } },
    }, { afterState: {} }),
  ], ["src/orders.ts"]);
  const complete = input("task-b", "repository-b", [
    impact("task-b", "repository-b", "impact-complete", apiState("stable")),
  ]);

  const result = evaluateSemanticImpact(partial, complete);

  assert.equal(result.decision, NEEDS_SEMANTIC_REVIEW_CODE);
  assert.equal(result.unknown, true);
  assert.notEqual(result.decision, NO_CONFLICT_SEMANTIC_CODE);
});

test("does not classify semantic deletion and addition as executable", () => {
  const deletion = input("task-a", "repository-a", [
    impact("task-a", "repository-a", "impact-delete", apiState("stable"), {
      operation: "DELETE",
      afterState: {},
    }),
  ]);
  const addition = input("task-b", "repository-b", [
    impact("task-b", "repository-b", "impact-add", apiState("stable"), {
      operation: "ADD",
      beforeState: {},
    }),
  ]);

  const result = evaluateSemanticImpact(deletion, addition);

  assert.equal(result.decision, CONFLICT_SEMANTIC_CODE);
  assert.equal(result.conflicts.length, 1);
  assert.equal(result.conflicts[0]?.relation, "INCOMPATIBLE_CONTRACT");
  assert.deepEqual(result, evaluateSemanticImpact(addition, deletion));
});

test("is invariant under task-impact and semantic-array permutations", () => {
  const leftFeatureState = {
    semantic: {
      feature: [
        { identity: "checkout", state: { enabled: true } },
        { identity: "catalog", state: { version: 2 } },
      ],
    },
  };
  const leftImpacts = [
    impact("task-a", "repository-a", "impact-z", leftFeatureState),
    impact("task-a", "repository-a", "impact-a", apiState("stable")),
  ];
  const leftApiImpact = leftImpacts[1];
  assert.ok(leftApiImpact);
  const rightImpacts = [
    impact("task-b", "repository-b", "impact-y", {
      semantic: { feature: { identity: "checkout", state: { enabled: false } } },
    }),
    impact("task-b", "repository-b", "impact-b", apiState("stable")),
  ];
  const baseline = evaluateSemanticImpact(
    input("task-a", "repository-a", leftImpacts),
    input("task-b", "repository-b", rightImpacts),
  );

  for (let iteration = 0; iteration < 12; iteration += 1) {
    const left = [
      impact("task-a", "repository-a", "impact-z", {
        semantic: { feature: [...leftFeatureState.semantic.feature].reverse() },
      }),
      leftApiImpact,
    ].reverse();
    const right = [...rightImpacts].reverse();
    assert.deepEqual(
      evaluateSemanticImpact(
        input("task-a", "repository-a", left),
        input("task-b", "repository-b", right),
      ),
      baseline,
    );
  }
});

test("returns the same frozen result for the same Snapshot", () => {
  const left = input("task-a", "repository-a", [
    impact("task-a", "repository-a", "impact-a", apiState("stable")),
  ]);
  const right = input("task-b", "repository-b", [
    impact("task-b", "repository-b", "impact-b", apiState("stable")),
  ]);

  // Snapshot identity fields are irrelevant to the pure evaluator; the cast
  // only supplies the already-validated branded boundary for this unit test.
  const leftSnapshot = {
    projectId: PROJECT_ID,
    input: left,
    inputHash: "sha256:left",
    decisionIdentity: { conflictDecisionId: "decision-left", inputHash: "sha256:left" },
    references: [],
  } as unknown as ConflictSnapshot;
  const rightSnapshot = {
    projectId: PROJECT_ID,
    input: right,
    inputHash: "sha256:right",
    decisionIdentity: { conflictDecisionId: "decision-right", inputHash: "sha256:right" },
    references: [],
  } as unknown as ConflictSnapshot;
  const first = evaluateSemanticImpact(leftSnapshot, rightSnapshot);
  const second = evaluateSemanticImpact(leftSnapshot, rightSnapshot);

  assert.deepEqual(first, second);
  assert.equal(Object.isFrozen(first), true);
  assert.equal(Object.isFrozen(first.evidence), true);
});
