import assert from "node:assert/strict";
import { test } from "node:test";

import {
  CONFLICT_PHYSICAL_NO_OVERLAP_CODE,
  CONFLICT_PHYSICAL_OVERLAP_CODE,
  evaluatePhysicalOverlap,
} from "@/src/control-server/conflict/conflict-physical-overlap.js";
import { validateConflictInput } from "@/src/control-server/conflict/conflict-input.js";

const PROJECT_ID = "project-a";

function scoped(fields: Record<string, unknown> = {}): Record<string, unknown> {
  return { projectId: PROJECT_ID, ...fields };
}

function validInput(
  overrides: Record<string, unknown> = {},
): ReturnType<typeof validateConflictInput> {
  return validateConflictInput({
    schemaVersion: 1,
    projectId: PROJECT_ID,
    repositories: [scoped({ repositoryId: "repository-a", baseCommitSha: "commit-a", revision: 2 })],
    taskContractVersion: scoped({ taskId: "task-a", contractVersionId: "contract-a", versionNumber: 3 }),
    taskImpacts: [scoped({
      taskImpactId: "impact-a",
      taskId: "task-a",
      repositoryId: "repository-a",
      mapNodeId: "node-a",
      mapKind: "REPOSITORY_CODE_GRAPH",
      nodeKind: "FILE",
      identityKey: "file:src/a.ts",
      accessMode: "READ",
      operation: "MODIFY",
      beforeState: { enabled: false },
      afterState: { enabled: true },
    })],
    mapVersions: [scoped({ mapVersionId: "map-a", repositoryId: "repository-a", versionNumber: 7 })],
    analysisScopes: [scoped({ repositoryId: "repository-a", mode: "INCREMENTAL", kind: "CHANGED_PATHS", paths: ["src/a.ts"] })],
    evidenceRefs: [],
    relatedTasks: [],
    dependencies: [],
    queue: scoped({ revision: 8 }),
    claims: [],
    reservations: [],
    ...overrides,
  });
}

function withImpact(
  accessMode: "READ" | "WRITE",
  operation = "MODIFY",
  mapNodeId = "node-a",
) {
  return [scoped({
    taskImpactId: `impact-${accessMode}-${operation}-${mapNodeId}`,
    taskId: "task-a",
    repositoryId: "repository-a",
    mapNodeId,
    mapKind: "REPOSITORY_CODE_GRAPH",
    nodeKind: "FILE",
    identityKey: `file:src/${mapNodeId === "node-a" ? "a" : "b"}.ts`,
    accessMode,
    operation,
    beforeState: { exists: operation !== "ADD" },
    afterState: { exists: operation !== "DELETE" },
  })];
}

test("allows READ/READ on the same Node", () => {
  const left = validInput({ taskImpacts: withImpact("READ") });
  const right = validInput({ taskImpacts: withImpact("READ") });

  const result = evaluatePhysicalOverlap(left, right);

  assert.equal(result.decision, CONFLICT_PHYSICAL_NO_OVERLAP_CODE);
  assert.deepEqual(result.conflicts, []);
});

test("rejects READ/WRITE and WRITE/WRITE on the same Node", () => {
  const read = validInput({ taskImpacts: withImpact("READ") });
  const write = validInput({ taskImpacts: withImpact("WRITE", "MODIFY") });
  const add = validInput({ taskImpacts: withImpact("WRITE", "ADD") });
  const remove = validInput({ taskImpacts: withImpact("WRITE", "DELETE") });

  assert.equal(evaluatePhysicalOverlap(read, write).decision, CONFLICT_PHYSICAL_OVERLAP_CODE);
  assert.equal(evaluatePhysicalOverlap(write, read).decision, CONFLICT_PHYSICAL_OVERLAP_CODE);
  assert.equal(evaluatePhysicalOverlap(add, remove).decision, CONFLICT_PHYSICAL_OVERLAP_CODE);
  assert.equal(evaluatePhysicalOverlap(write, remove).decision, CONFLICT_PHYSICAL_OVERLAP_CODE);
});

test("compares overlapping File scopes while keeping disjoint files independent", () => {
  const left = validInput({
    taskImpacts: withImpact("WRITE", "MODIFY"),
    analysisScopes: [scoped({ repositoryId: "repository-a", mode: "INCREMENTAL", kind: "CHANGED_PATHS", paths: ["src/./a.ts"] })],
  });
  const sameFile = validInput({
    taskImpacts: withImpact("READ", "INSPECT"),
    analysisScopes: [scoped({ repositoryId: "repository-a", mode: "INCREMENTAL", kind: "CHANGED_PATHS", paths: ["src/a.ts"] })],
  });
  const otherFile = validInput({
    taskImpacts: withImpact("READ", "INSPECT", "node-b"),
    analysisScopes: [scoped({ repositoryId: "repository-a", mode: "INCREMENTAL", kind: "CHANGED_PATHS", paths: ["src/b.ts"] })],
  });

  assert.equal(evaluatePhysicalOverlap(left, sameFile).decision, CONFLICT_PHYSICAL_OVERLAP_CODE);
  assert.equal(evaluatePhysicalOverlap(left, otherFile).decision, CONFLICT_PHYSICAL_NO_OVERLAP_CODE);
});

test("keeps different repositories physically independent", () => {
  const left = validInput();
  const right = validInput({
    repositories: [scoped({ repositoryId: "repository-b", baseCommitSha: "commit-b", revision: 2 })],
    taskImpacts: [scoped({
      taskImpactId: "impact-b",
      taskId: "task-a",
      repositoryId: "repository-b",
      mapNodeId: "node-a",
      mapKind: "REPOSITORY_CODE_GRAPH",
      nodeKind: "FILE",
      identityKey: "file:src/a.ts",
      accessMode: "WRITE",
      operation: "MODIFY",
      beforeState: {},
      afterState: {},
    })],
    mapVersions: [scoped({ mapVersionId: "map-b", repositoryId: "repository-b", versionNumber: 7 })],
    analysisScopes: [scoped({ repositoryId: "repository-b", mode: "INCREMENTAL", kind: "CHANGED_PATHS", paths: ["src/a.ts"] })],
  });

  assert.equal(evaluatePhysicalOverlap(left, right).decision, CONFLICT_PHYSICAL_NO_OVERLAP_CODE);
});

test("returns deterministic evidence for the same inputs", () => {
  const left = validInput({ taskImpacts: withImpact("WRITE", "DELETE") });
  const right = validInput({ taskImpacts: withImpact("WRITE", "ADD") });

  const first = evaluatePhysicalOverlap(left, right);
  const second = evaluatePhysicalOverlap(left, right);
  assert.deepEqual(first, second);
  assert.equal(Object.isFrozen(first), true);
  assert.equal(Object.isFrozen(first.conflicts), true);
});
