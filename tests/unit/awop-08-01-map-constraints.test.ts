import assert from "node:assert/strict";
import test from "node:test";

import {
  MAP_CONSTRAINT_ERROR_CODE,
  MAP_EVIDENCE_NOT_AUTHORIZATION_CODE,
  MAP_NODE_STATUSES,
  MAP_VERSION_CONFLICT_CODE,
  TASK_IMPACT_ACCESS_MODES,
  TASK_IMPACT_PHASES,
  MapConstraintError,
  assertMapVersionBase,
  assertMapVersionTransition,
  validateMapChangeSet,
  validateMapEdge,
  validateMapNode,
  validateMapUpdateCause,
  validateMapVersionNode,
  validateMapVersionNodeGraph,
  validateTaskImpact,
  validateTaskImpactPhaseTransition,
  validateMapVersion,
} from "../../src/control-server/persistence/map-constraints.js";
import { createProjectContext } from "../../src/control-server/persistence/project-context.js";

const context = createProjectContext("project-a");

function expectMapError(
  operation: () => unknown,
  code: string = MAP_CONSTRAINT_ERROR_CODE,
): void {
  assert.throws(operation, (error: unknown) => {
    assert.ok(error instanceof MapConstraintError);
    assert.equal(error.code, code);
    return true;
  });
}

function version(
  overrides: Record<string, unknown> = {},
): Record<string, unknown> {
  const projectId = overrides.projectId ?? "project-a";
  const repositoryId = overrides.repositoryId ?? "repository-a";
  return {
    mapVersionId: "map-version-a",
    projectId,
    repositoryId,
    versionNumber: 1,
    mapKind: "IMPACT",
    status: "CURRENT",
    version: 0,
    repository: { projectId, repositoryId },
    ...overrides,
  };
}

function versionNode(
  overrides: Record<string, unknown> = {},
): Record<string, unknown> {
  const projectId = overrides.projectId ?? "project-a";
  const mapVersionId = overrides.mapVersionId ?? "map-version-a";
  const mapNodeId = overrides.mapNodeId ?? "map-node-a";
  return {
    mapVersionNodeId: `membership-${String(mapNodeId)}`,
    projectId,
    mapVersionId,
    mapNodeId,
    status: "ACTIVE",
    ...overrides,
  };
}

function edge(
  overrides: Record<string, unknown> = {},
): Record<string, unknown> {
  const projectId = overrides.projectId ?? "project-a";
  const mapVersionId = overrides.mapVersionId ?? "map-version-a";
  const sourceNodeId = overrides.sourceNodeId ?? "map-node-a";
  const targetNodeId = overrides.targetNodeId ?? "map-node-b";
  return {
    mapEdgeId: "map-edge-a",
    projectId,
    mapVersionId,
    sourceNodeId,
    targetNodeId,
    relationKind: "DEPENDS_ON",
    status: "ACTIVE",
    mapVersion: { projectId, mapVersionId },
    sourceNode: { projectId, mapVersionId, mapNodeId: sourceNodeId },
    targetNode: { projectId, mapVersionId, mapNodeId: targetNodeId },
    ...overrides,
  };
}

function impact(
  overrides: Record<string, unknown> = {},
): Record<string, unknown> {
  const projectId = overrides.projectId ?? "project-a";
  const taskId = overrides.taskId ?? "task-a";
  const mapVersionId = overrides.mapVersionId ?? "map-version-a";
  const mapNodeId = overrides.mapNodeId ?? "map-node-a";
  return {
    taskImpactId: "task-impact-a",
    projectId,
    taskId,
    mapVersionId,
    mapNodeId,
    accessMode: "READ",
    operation: "inspect",
    beforeState: { status: "old" },
    afterState: { status: "new" },
    phase: "PLANNED",
    task: { projectId, taskId },
    mapVersion: { projectId, mapVersionId },
    mapNode: { projectId, mapNodeId },
    versionNode: { projectId, mapVersionId, mapNodeId },
    ...overrides,
  };
}

function changeSet(
  overrides: Record<string, unknown> = {},
): Record<string, unknown> {
  const baseMapVersion = overrides.baseMapVersion ?? version();
  const currentMapVersion = overrides.currentMapVersion ?? version();
  const projectId = overrides.projectId ?? "project-a";
  const taskId = overrides.taskId ?? "task-a";
  return {
    mapChangeSetId: "change-set-a",
    projectId,
    baseMapVersionId: "map-version-a",
    taskId,
    proposal: { changes: [{ kind: "RENAME" }] },
    applyStatus: "PROPOSED",
    baseMapVersion,
    currentMapVersion,
    task: { projectId, taskId },
    ...overrides,
  };
}

test("Canonical Nodes keep stable identity inside the trusted Project", () => {
  const parsed = validateMapNode(context, {
    mapNodeId: "map-node-a",
    projectId: "project-a",
    mapKind: "IMPACT",
    nodeKind: "FEATURE",
    identityKey: "feature:checkout",
  });
  assert.equal(parsed.identityKey, "feature:checkout");

  expectMapError(() =>
    validateMapNode(context, {
      mapNodeId: "map-node-a",
      projectId: "project-a",
      mapKind: "UNKNOWN",
      nodeKind: "FEATURE",
      identityKey: "feature:checkout",
    }),
  );
  expectMapError(() =>
    validateMapNode(context, {
      mapNodeId: "map-node-a",
      projectId: "project-a",
      mapKind: "IMPACT",
      nodeKind: "FEATURE",
      identityKey: "",
    }),
  );
});

test("Node lifecycle accepts every state and requires a non-self merge target", () => {
  for (const status of MAP_NODE_STATUSES) {
    const input =
      status === "MERGED"
        ? versionNode({
            status,
            mergeTargetNodeId: "map-node-b",
            mergeTarget: {
              projectId: "project-a",
              mapVersionId: "map-version-a",
              mapNodeId: "map-node-b",
            },
          })
        : versionNode({ status });
    const parsed = validateMapVersionNode(context, input);
    assert.equal(parsed.status, status);
  }

  expectMapError(() => validateMapVersionNode(context, versionNode({ status: "UNKNOWN" })));
  expectMapError(() => validateMapVersionNode(context, versionNode({ status: "MERGED" })));
  expectMapError(() =>
    validateMapVersionNode(
      context,
      versionNode({
        status: "MERGED",
        mergeTargetNodeId: "map-node-a",
        mergeTarget: {
          projectId: "project-a",
          mapVersionId: "map-version-a",
          mapNodeId: "map-node-a",
        },
      }),
    ),
  );
  expectMapError(() =>
    validateMapVersionNode(
      context,
      versionNode({
        status: "MERGED",
        mergeTargetNodeId: "map-node-b",
        mergeTarget: {
          projectId: "project-b",
          mapVersionId: "map-version-a",
          mapNodeId: "map-node-b",
        },
      }),
    ),
  );
});

test("a complete Version membership graph rejects missing references and cycles", () => {
  const valid = validateMapVersionNodeGraph(context, {
    nodes: [
      versionNode({ mapNodeId: "map-node-a", parentNodeId: "map-node-b", parent: {
        projectId: "project-a", mapVersionId: "map-version-a", mapNodeId: "map-node-b",
      } }),
      versionNode({ mapNodeId: "map-node-b" }),
    ],
  });
  assert.equal(valid.length, 2);

  expectMapError(() =>
    validateMapVersionNodeGraph(context, {
      nodes: [
        versionNode({
          mapNodeId: "map-node-a",
          status: "MERGED",
          mergeTargetNodeId: "map-node-b",
          mergeTarget: {
            projectId: "project-a",
            mapVersionId: "map-version-a",
            mapNodeId: "map-node-b",
          },
        }),
        versionNode({
          mapNodeId: "map-node-b",
          status: "MERGED",
          mergeTargetNodeId: "map-node-a",
          mergeTarget: {
            projectId: "project-a",
            mapVersionId: "map-version-a",
            mapNodeId: "map-node-a",
          },
        }),
      ],
    }),
  );

  expectMapError(() =>
    validateMapVersionNodeGraph(context, {
      nodes: [
        versionNode({
          parentNodeId: "missing-node",
          parent: {
            projectId: "project-a",
            mapVersionId: "map-version-a",
            mapNodeId: "missing-node",
          },
        }),
      ],
    }),
  );
});

test("Edge validation requires same Project and Version memberships", () => {
  assert.equal(validateMapEdge(context, edge()).sourceNodeId, "map-node-a");

  expectMapError(() =>
    validateMapEdge(context, edge({ targetNodeId: "map-node-a" })),
  );
  expectMapError(() =>
    validateMapEdge(
      context,
      edge({
        targetNode: {
          projectId: "project-b",
          mapVersionId: "map-version-a",
          mapNodeId: "map-node-b",
        },
      }),
    ),
  );
  expectMapError(() =>
    validateMapEdge(
      context,
      edge({
        sourceNode: {
          projectId: "project-a",
          mapVersionId: "map-version-b",
          mapNodeId: "map-node-a",
        },
      }),
    ),
  );

  const missingMembership = edge();
  delete missingMembership.sourceNode;
  expectMapError(() => validateMapEdge(context, missingMembership));

  expectMapError(() =>
    validateMapEdge(
      context,
      edge({ evidence: { projectId: "project-b", evidenceId: "evidence-b" } }),
    ),
  );
});

test("Task Impact validates independent phase/access state and every relational identity", () => {
  for (const accessMode of TASK_IMPACT_ACCESS_MODES) {
    for (const phase of TASK_IMPACT_PHASES) {
      const parsed = validateTaskImpact(context, impact({ accessMode, phase }));
      assert.equal(parsed.accessMode, accessMode);
      assert.equal(parsed.phase, phase);
    }
  }

  expectMapError(() => validateTaskImpact(context, impact({ accessMode: "EXECUTE" })));
  expectMapError(() => validateTaskImpact(context, impact({ phase: "DONE" })));
  expectMapError(() =>
    validateTaskImpact(
      context,
      impact({ task: { projectId: "project-a", taskId: "task-b" } }),
    ),
  );
  expectMapError(() =>
    validateTaskImpact(
      context,
      impact({
        versionNode: {
          projectId: "project-a",
          mapVersionId: "map-version-b",
          mapNodeId: "map-node-a",
        },
      }),
    ),
  );
  expectMapError(() =>
    validateTaskImpact(
      context,
      impact({ evidence: { projectId: "project-b", evidenceId: "evidence-b" } }),
    ),
  );
  expectMapError(() =>
    validateTaskImpact(
      context,
      impact({ taskStatus: "DONE" }),
    ),
  );
});

test("Map Version base and status transitions fail closed for stale or invalid histories", () => {
  assertMapVersionBase(context, version(), version());

  expectMapError(
    () => assertMapVersionBase(
      context,
      version({ version: 0 }),
      version({ version: 1 }),
    ),
    MAP_VERSION_CONFLICT_CODE,
  );
  expectMapError(
    () => assertMapVersionBase(
      context,
      version({ version: undefined }),
      version({ version: 0 }),
    ),
    MAP_VERSION_CONFLICT_CODE,
  );

  expectMapError(
    () =>
      assertMapVersionBase(
        context,
        version(),
        version({ mapVersionId: "map-version-b", versionNumber: 2 }),
      ),
    MAP_VERSION_CONFLICT_CODE,
  );
  expectMapError(
    () => assertMapVersionBase(context, version({ status: "STALE" }), version()),
    MAP_VERSION_CONFLICT_CODE,
  );

  const next = assertMapVersionTransition(context, {
    current: version({ version: 7 }),
    next: version({ mapVersionId: "map-version-b", versionNumber: 2, version: 0 }),
  });
  assert.equal(next.next.versionNumber, 2);
  assert.equal(next.next.version, 0);

  const optimisticUpdate = assertMapVersionTransition(context, {
    current: version({ version: 0 }),
    next: version({ version: 1 }),
  });
  assert.equal(optimisticUpdate.current.version, 0);
  assert.equal(optimisticUpdate.next.version, 1);
  expectMapError(
    () => assertMapVersionTransition(context, {
      current: version({ version: 1 }),
      next: version({ version: 1 }),
    }),
    MAP_VERSION_CONFLICT_CODE,
  );
  expectMapError(
    () => assertMapVersionTransition(context, {
      current: version({ version: 1 }),
      next: version({ version: undefined }),
    }),
    MAP_VERSION_CONFLICT_CODE,
  );

  expectMapError(
    () =>
      assertMapVersionTransition(context, {
        current: version({ status: "SUPERSEDED", version: 2 }),
        next: version({ status: "CURRENT", version: 3 }),
      }),
    MAP_VERSION_CONFLICT_CODE,
  );
  expectMapError(
    () =>
      assertMapVersionTransition(context, {
        current: version({ version: 0 }),
        next: version({ mapVersionId: "map-version-b", versionNumber: 4, version: 1 }),
      }),
    MAP_VERSION_CONFLICT_CODE,
  );
  expectMapError(
    () =>
      assertMapVersionTransition(context, {
        current: version({ version: 0 }),
        next: version({ repositoryId: "repository-b", repository: {
          projectId: "project-a", repositoryId: "repository-b",
        }, mapVersionId: "map-version-b", versionNumber: 2, version: 1 }),
      }),
    MAP_VERSION_CONFLICT_CODE,
  );
});

test("Change Sets require an exact current base and structured relational proposal", () => {
  const parsed = validateMapChangeSet(context, changeSet());
  assert.equal(parsed.baseMapVersion.status, "CURRENT");

  expectMapError(() =>
    validateMapChangeSet(
      context,
      changeSet({
        currentMapVersion: version({ mapVersionId: "map-version-b", versionNumber: 2 }),
      }),
    ),
    MAP_VERSION_CONFLICT_CODE,
  );
  expectMapError(
    () => validateMapChangeSet(
      context,
      changeSet({
        baseMapVersion: version({ version: undefined }),
        currentMapVersion: version({ version: 0 }),
      }),
    ),
    MAP_VERSION_CONFLICT_CODE,
  );
  expectMapError(() =>
    validateMapChangeSet(context, changeSet({ proposal: { nodeIds: ["map-node-a"] } })),
  );
});

test("Map progress cannot be authorized by Evidence or implicitly by Task state", () => {
  assert.deepEqual(validateMapUpdateCause({ kind: "CHANGE_SET", changeSetId: "change-set-a" }), {
    kind: "CHANGE_SET",
    changeSetId: "change-set-a",
  });
  expectMapError(
    () => validateMapUpdateCause({ kind: "EVIDENCE", changeSetId: "change-set-a" }),
    MAP_EVIDENCE_NOT_AUTHORIZATION_CODE,
  );
  expectMapError(
    () => validateMapUpdateCause({ kind: "CHANGE_SET", changeSetId: "change-set-a", taskStatus: "DONE" }),
  );

  assert.deepEqual(validateTaskImpactPhaseTransition({ from: "PLANNED", to: "VERIFIED" }), {
    from: "PLANNED",
    to: "VERIFIED",
  });
  assert.deepEqual(validateTaskImpactPhaseTransition({ from: "VERIFIED", to: "BASELINE" }), {
    from: "VERIFIED",
    to: "BASELINE",
  });
  expectMapError(
    () => validateTaskImpactPhaseTransition({ from: "PLANNED", to: "BASELINE" }),
    MAP_VERSION_CONFLICT_CODE,
  );
  expectMapError(
    () => validateTaskImpactPhaseTransition({ from: "BASELINE", to: "PLANNED" }),
    MAP_VERSION_CONFLICT_CODE,
  );
  expectMapError(() =>
    validateTaskImpactPhaseTransition({ from: "PLANNED", to: "VERIFIED", evidence: "evidence" }),
  );
});

test("invalid external values never appear in map errors", () => {
  const secret = "token=super-secret-value";
  const absolutePath = "/Users/example/private/credential.txt";
  assert.throws(
    () => validateMapVersion(context, {
      ...version(),
      [secret]: absolutePath,
    }),
    (error: unknown) => {
      assert.ok(error instanceof MapConstraintError);
      assert.equal(error.message.includes(secret), false);
      assert.equal(error.message.includes(absolutePath), false);
      assert.equal(JSON.stringify(error).includes(secret), false);
      assert.equal(JSON.stringify(error).includes(absolutePath), false);
      return true;
    },
  );
});
