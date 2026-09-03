import assert from "node:assert/strict";
import { test } from "node:test";

import {
  CONFLICT_PHYSICAL_OVERLAP_CODE,
  NEEDS_PHYSICAL_REVIEW_CODE,
  evaluatePhysicalOverlap,
} from "@/src/control-server/conflict/conflict-physical-overlap.js";
import { validateConflictInput } from "@/src/control-server/conflict/conflict-input.js";

const PROJECT_ID = "project-a";

function scoped(fields: Record<string, unknown> = {}): Record<string, unknown> {
  return { projectId: PROJECT_ID, ...fields };
}

function fileImpact(
  taskId: string,
  repositoryId: string,
  taskImpactId: string,
  path: string,
  accessMode: "READ" | "WRITE",
): Record<string, unknown> {
  return scoped({
    taskImpactId,
    taskId,
    repositoryId,
    mapNodeId: `node-${taskImpactId}`,
    mapKind: "REPOSITORY_CODE_GRAPH",
    nodeKind: "FILE",
    identityKey: `file:${path}`,
    accessMode,
    operation: "MODIFY",
    beforeState: {},
    afterState: {},
  });
}

function nodeImpact(
  taskId: string,
  repositoryId: string,
  taskImpactId: string,
  mapNodeId: string,
  accessMode: "READ" | "WRITE",
): Record<string, unknown> {
  return scoped({
    taskImpactId,
    taskId,
    repositoryId,
    mapNodeId,
    mapKind: "IMPACT",
    nodeKind: "FEATURE",
    identityKey: `feature:${mapNodeId}`,
    accessMode,
    operation: "MODIFY",
    beforeState: {},
    afterState: {},
  });
}

function scope(
  repositoryId: string,
  paths: readonly string[],
): Record<string, unknown> {
  return scoped({
    repositoryId,
    mode: "INCREMENTAL",
    kind: "CHANGED_PATHS",
    paths,
  });
}

function inputFor(options: {
  taskId?: string;
  repositories?: readonly string[];
  impacts: readonly Record<string, unknown>[];
  scopes: readonly Record<string, unknown>[];
  relatedTaskIds?: readonly string[];
}): ReturnType<typeof validateConflictInput> {
  const taskId = options.taskId ?? "task-a";
  const repositories = options.repositories ?? ["repository-a"];
  const relatedTaskIds = options.relatedTaskIds ?? [];
  return validateConflictInput({
    schemaVersion: 1,
    projectId: PROJECT_ID,
    repositories: repositories.map((repositoryId) => scoped({
      repositoryId,
      baseCommitSha: `commit-${repositoryId}`,
    })),
    taskContractVersion: scoped({
      taskId,
      contractVersionId: `contract-${taskId}`,
      versionNumber: 1,
    }),
    taskImpacts: options.impacts,
    mapVersions: repositories.map((repositoryId) => scoped({
      mapVersionId: `map-${repositoryId}`,
      repositoryId,
      versionNumber: 1,
    })),
    analysisScopes: options.scopes,
    evidenceRefs: [],
    relatedTasks: relatedTaskIds.map((relatedTaskId) => scoped({
      taskId: relatedTaskId,
      contractVersionId: `contract-${relatedTaskId}`,
      versionNumber: 1,
      revision: 1,
    })),
    dependencies: [],
    queue: scoped({ revision: 1 }),
    claims: [],
    reservations: [],
  });
}

test("keeps a related Task's Node target identity and access mode separate", () => {
  const left = inputFor({
    impacts: [
      fileImpact("task-a", "repository-a", "impact-a", "src/a.ts", "READ"),
      {
        ...nodeImpact("task-c", "repository-a", "impact-c", "node-shared", "WRITE"),
        mapNodeId: "node-shared",
      },
    ],
    scopes: [scope("repository-a", ["src/a.ts"])],
    relatedTaskIds: ["task-c"],
  });
  const right = inputFor({
    taskId: "task-b",
    impacts: [
      fileImpact("task-b", "repository-a", "impact-file-b", "src/b.ts", "READ"),
      {
        ...nodeImpact("task-b", "repository-a", "impact-b", "node-shared", "READ"),
        mapNodeId: "node-shared",
      },
    ],
    scopes: [scope("repository-a", ["src/b.ts"])],
  });

  const result = evaluatePhysicalOverlap(left, right);

  assert.equal(result.decision, CONFLICT_PHYSICAL_OVERLAP_CODE);
  assert.deepEqual(result.conflicts, [{
    leftTaskId: "task-b",
    rightTaskId: "task-c",
    repositoryId: "repository-a",
    targetKind: "NODE",
    targetId: "node-shared",
    leftAccessMode: "READ",
    rightAccessMode: "WRITE",
    leftOperation: "MODIFY",
    rightOperation: "MODIFY",
  }]);
});

test("does not promote a READ File because of an unrelated WRITE Node", () => {
  const left = inputFor({
    impacts: [
      fileImpact("task-a", "repository-a", "impact-file", "src/a.ts", "READ"),
      nodeImpact("task-a", "repository-a", "impact-feature", "feature-checkout", "WRITE"),
    ],
    scopes: [scope("repository-a", ["src/a.ts"])],
  });
  const right = inputFor({
    taskId: "task-b",
    impacts: [fileImpact("task-b", "repository-a", "impact-file-b", "src/a.ts", "READ")],
    scopes: [scope("repository-a", ["src/a.ts"])],
  });

  const result = evaluatePhysicalOverlap(left, right);

  assert.equal(result.decision, "NO_CONFLICT");
  assert.equal(result.unknown, false);
  assert.deepEqual(result.conflicts, []);
});

test("routes a repository scope without a corresponding Task impact to review", () => {
  const left = inputFor({
    repositories: ["repository-a", "repository-b"],
    impacts: [fileImpact("task-a", "repository-a", "impact-a", "src/a.ts", "READ")],
    scopes: [
      scope("repository-a", ["src/a.ts"]),
      scope("repository-b", ["src/b.ts"]),
    ],
  });
  const right = inputFor({
    taskId: "task-b",
    impacts: [fileImpact("task-b", "repository-a", "impact-b", "src/z.ts", "READ")],
    scopes: [scope("repository-a", ["src/z.ts"])],
  });

  const result = evaluatePhysicalOverlap(left, right);

  assert.equal(result.decision, NEEDS_PHYSICAL_REVIEW_CODE);
  assert.equal(result.unknown, true);
  assert.ok(result.evidence.some((item) =>
    item.taskId === "task-a" &&
    item.repositoryId === "repository-b" &&
    item.targetId === "src/b.ts" &&
    item.reason === "NO_IMPACT_FOR_SCOPE",
  ));
});

test("routes a path whose File access mode cannot be determined to review", () => {
  const left = inputFor({
    impacts: [nodeImpact("task-a", "repository-a", "impact-feature", "feature-checkout", "WRITE")],
    scopes: [scope("repository-a", ["src/a.ts"])],
  });
  const right = inputFor({
    taskId: "task-b",
    impacts: [fileImpact("task-b", "repository-a", "impact-b", "src/a.ts", "READ")],
    scopes: [scope("repository-a", ["src/a.ts"])],
  });

  const result = evaluatePhysicalOverlap(left, right);

  assert.equal(result.decision, NEEDS_PHYSICAL_REVIEW_CODE);
  assert.equal(result.unknown, true);
  assert.deepEqual(result.evidence, [{
    taskId: "task-a",
    repositoryId: "repository-a",
    targetKind: "FILE",
    targetId: "src/a.ts",
    reason: "FILE_ACCESS_MODE_UNKNOWN",
  }]);
});

test("routes a parent scope with only partial File impact coverage to review", () => {
  const left = inputFor({
    impacts: [fileImpact("task-a", "repository-a", "impact-a", "src/a.ts", "READ")],
    scopes: [scope("repository-a", ["src"])],
  });
  const right = inputFor({
    taskId: "task-b",
    impacts: [fileImpact("task-b", "repository-a", "impact-b", "src/b.ts", "WRITE")],
    scopes: [scope("repository-a", ["src/b.ts"])],
  });

  const result = evaluatePhysicalOverlap(left, right);

  assert.equal(result.decision, NEEDS_PHYSICAL_REVIEW_CODE);
  assert.equal(result.unknown, true);
  assert.deepEqual(result.conflicts, []);
  assert.deepEqual(result.evidence, [{
    taskId: "task-a",
    repositoryId: "repository-a",
    targetKind: "FILE",
    targetId: "src",
    reason: "FILE_ACCESS_MODE_UNKNOWN",
  }]);
});

test("routes an impact with no canonical target to review", () => {
  const left = inputFor({
    impacts: [scoped({
      taskImpactId: "impact-unknown",
      taskId: "task-a",
      repositoryId: "repository-a",
      mapNodeId: "node-unknown",
      accessMode: "READ",
      operation: "MODIFY",
      beforeState: {},
      afterState: {},
    })],
    scopes: [scope("repository-a", ["src/a.ts"])],
  });
  const right = inputFor({
    taskId: "task-b",
    impacts: [fileImpact("task-b", "repository-a", "impact-b", "src/z.ts", "READ")],
    scopes: [scope("repository-a", ["src/z.ts"])],
  });

  const result = evaluatePhysicalOverlap(left, right);

  assert.equal(result.decision, NEEDS_PHYSICAL_REVIEW_CODE);
  assert.equal(result.unknown, true);
  assert.ok(result.evidence.some((item) =>
    item.targetKind === "NODE" &&
    item.targetId === "node-unknown" &&
    item.reason === "CANONICAL_TARGET_UNKNOWN",
  ));
});

test("keeps physical decision and evidence deterministic across input order", () => {
  const leftImpacts = [
    fileImpact("task-a", "repository-a", "impact-a", "src/a.ts", "READ"),
    fileImpact("task-a", "repository-b", "impact-b", "src/b.ts", "READ"),
    nodeImpact("task-a", "repository-a", "impact-feature", "feature-checkout", "WRITE"),
  ];
  const rightImpacts = [
    fileImpact("task-b", "repository-b", "impact-b", "src/b.ts", "WRITE"),
    fileImpact("task-b", "repository-a", "impact-a-b", "src/a.ts", "READ"),
  ];
  const baseline = evaluatePhysicalOverlap(
    inputFor({
      repositories: ["repository-a", "repository-b"],
      impacts: leftImpacts,
      scopes: [scope("repository-a", ["src/a.ts"]), scope("repository-b", ["src/b.ts"])],
    }),
    inputFor({
      taskId: "task-b",
      repositories: ["repository-a", "repository-b"],
      impacts: rightImpacts,
      scopes: [scope("repository-a", ["src/a.ts"]), scope("repository-b", ["src/b.ts"])],
    }),
  );

  const reordered = evaluatePhysicalOverlap(
    inputFor({
      repositories: ["repository-b", "repository-a"],
      impacts: [...leftImpacts].reverse(),
      scopes: [scope("repository-b", ["src/b.ts"]), scope("repository-a", ["src/a.ts"])],
    }),
    inputFor({
      taskId: "task-b",
      repositories: ["repository-b", "repository-a"],
      impacts: [...rightImpacts].reverse(),
      scopes: [scope("repository-b", ["src/b.ts"]), scope("repository-a", ["src/a.ts"])],
    }),
  );

  assert.deepEqual(reordered, baseline);
  assert.equal(reordered.decision, CONFLICT_PHYSICAL_OVERLAP_CODE);
});
