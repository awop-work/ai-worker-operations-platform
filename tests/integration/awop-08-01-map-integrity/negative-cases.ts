import assert from "node:assert/strict";
import type { PrismaClient } from "@prisma/client";

import {
  MAP_EVIDENCE_NOT_AUTHORIZATION_CODE,
  MAP_VERSION_CONFLICT_CODE,
  assertMapVersionBase,
  validateMapChangeSet,
  validateMapEdge,
  validateMapNode,
  validateMapUpdateCause,
  validateMapVersionNode,
  validateMapVersionNodeGraph,
  validateTaskImpact,
  validateTaskImpactPhaseTransition,
} from "../../../src/control-server/persistence/map-constraints.js";
import { createProjectContext } from "../../../src/control-server/persistence/project-context.js";
import {
  database,
  execute,
  expectDatabaseRejection,
  json,
  query,
} from "./database.js";
import {
  expectMapError,
  mapVersionInput,
  type MapVersionRow,
} from "./assertions.js";
import type { Fixtures } from "./fixtures.js";

export async function assertNegativeCases(
  client: PrismaClient,
  fixtures: Fixtures,
): Promise<void> {
  const contextA = createProjectContext(fixtures.projectA);
  const contextB = createProjectContext(fixtures.projectB);
  const validVersion = {
    mapVersionId: fixtures.mapVersionA,
    projectId: fixtures.projectA,
    repositoryId: fixtures.repositoryA,
    versionNumber: 1,
    mapKind: "IMPACT",
    status: "CURRENT",
    version: 0,
    repository: { projectId: fixtures.projectA, repositoryId: fixtures.repositoryA },
  };
  const persistedStaleRows = await query<MapVersionRow>(
    client,
    `
      SELECT map_version_id, project_id, repository_id, version_number, version, map_kind, status
      FROM map_versions
      WHERE map_version_id = $1
    `,
    fixtures.staleMapVersionA,
  );
  assert.equal(persistedStaleRows.length, 1);
  const persistedStaleVersion = mapVersionInput(persistedStaleRows[0]);

  expectMapError(() => validateMapNode(contextA, {
    mapNodeId: fixtures.mapNodeA,
    projectId: fixtures.projectB,
    mapKind: "IMPACT",
    nodeKind: "FEATURE",
    identityKey: "feature:foreign",
  }));
  expectMapError(() => validateMapEdge(contextA, {
    mapEdgeId: "cross-project-edge",
    projectId: fixtures.projectA,
    mapVersionId: fixtures.mapVersionA,
    sourceNodeId: fixtures.mapNodeA,
    targetNodeId: fixtures.foreignMapNode,
    relationKind: "IMPLEMENTS",
    status: "ACTIVE",
    mapVersion: { projectId: fixtures.projectA, mapVersionId: fixtures.mapVersionA },
    sourceNode: {
      projectId: fixtures.projectA,
      mapVersionId: fixtures.mapVersionA,
      mapNodeId: fixtures.mapNodeA,
    },
    targetNode: {
      projectId: fixtures.projectB,
      mapVersionId: fixtures.mapVersionA,
      mapNodeId: fixtures.foreignMapNode,
    },
  }));
  expectMapError(() => validateTaskImpact(contextA, {
    taskImpactId: "cross-project-impact",
    projectId: fixtures.projectA,
    taskId: fixtures.taskA,
    mapVersionId: fixtures.mapVersionA,
    mapNodeId: fixtures.mapNodeA,
    accessMode: "READ",
    operation: "inspect",
    beforeState: { status: "old" },
    afterState: { status: "new" },
    phase: "PLANNED",
    task: { projectId: fixtures.projectA, taskId: fixtures.taskA },
    mapVersion: { projectId: fixtures.projectA, mapVersionId: fixtures.mapVersionA },
    mapNode: { projectId: fixtures.projectA, mapNodeId: fixtures.mapNodeA },
    versionNode: {
      projectId: fixtures.projectA,
      mapVersionId: fixtures.mapVersionA,
      mapNodeId: fixtures.mapNodeA,
    },
    evidence: { projectId: fixtures.projectB, evidenceId: fixtures.foreignEvidence },
  }));
  expectMapError(() => validateMapVersionNode(contextA, {
    mapVersionNodeId: "foreign-merge-target",
    projectId: fixtures.projectA,
    mapVersionId: fixtures.mapVersionA,
    mapNodeId: fixtures.mergedMapNodeA,
    status: "MERGED",
    mergeTargetNodeId: fixtures.foreignMapNode,
    mergeTarget: {
      projectId: fixtures.projectB,
      mapVersionId: fixtures.mapVersionA,
      mapNodeId: fixtures.foreignMapNode,
    },
  }));
  expectMapError(() => validateMapVersionNodeGraph(contextA, {
    nodes: [
      {
        mapVersionNodeId: "cycle-a",
        projectId: fixtures.projectA,
        mapVersionId: fixtures.mapVersionA,
        mapNodeId: fixtures.mapNodeA,
        status: "ACTIVE",
        parentNodeId: fixtures.mapNodeB,
        parent: {
          projectId: fixtures.projectA,
          mapVersionId: fixtures.mapVersionA,
          mapNodeId: fixtures.mapNodeB,
        },
      },
      {
        mapVersionNodeId: "cycle-b",
        projectId: fixtures.projectA,
        mapVersionId: fixtures.mapVersionA,
        mapNodeId: fixtures.mapNodeB,
        status: "ACTIVE",
        parentNodeId: fixtures.mapNodeA,
        parent: {
          projectId: fixtures.projectA,
          mapVersionId: fixtures.mapVersionA,
          mapNodeId: fixtures.mapNodeA,
        },
      },
    ],
  }));
  expectMapError(() => assertMapVersionBase(contextA, validVersion, persistedStaleVersion), MAP_VERSION_CONFLICT_CODE);
  expectMapError(() => validateMapChangeSet(contextA, {
    mapChangeSetId: "stale-change-set",
    projectId: fixtures.projectA,
    baseMapVersionId: fixtures.staleMapVersionA,
    taskId: fixtures.taskA,
    proposal: { changes: [] },
    applyStatus: "PROPOSED",
    baseMapVersion: persistedStaleVersion,
    currentMapVersion: validVersion,
    task: { projectId: fixtures.projectA, taskId: fixtures.taskA },
  }), MAP_VERSION_CONFLICT_CODE);
  expectMapError(() => validateMapUpdateCause({
    kind: "EVIDENCE",
    changeSetId: fixtures.mapChangeSetA,
  }), MAP_EVIDENCE_NOT_AUTHORIZATION_CODE);
  assert.deepEqual(validateMapUpdateCause({
    kind: "CHANGE_SET",
    changeSetId: fixtures.mapChangeSetA,
  }), { kind: "CHANGE_SET", changeSetId: fixtures.mapChangeSetA });
  expectMapError(() => validateTaskImpactPhaseTransition({ from: "PLANNED", to: "BASELINE" }), MAP_VERSION_CONFLICT_CODE);
  assert.deepEqual(validateTaskImpactPhaseTransition({ from: "PLANNED", to: "VERIFIED" }), {
    from: "PLANNED",
    to: "VERIFIED",
  });

  await expectDatabaseRejection(["POSTGRES_23503"], () => execute(
    client,
    `
      INSERT INTO map_edges (
        map_edge_id, project_id, map_version_id, source_node_id,
        target_node_id, relation_kind, status
      ) VALUES ($1, $2, $3, $4, $5, 'IMPLEMENTS', 'ACTIVE')
    `,
    "cross-project-edge-db",
    fixtures.projectA,
    fixtures.mapVersionA,
    fixtures.mapNodeA,
    fixtures.foreignMapNode,
  ));
  await expectDatabaseRejection(["POSTGRES_23503"], () => execute(
    client,
    `
      INSERT INTO map_edges (
        map_edge_id, project_id, map_version_id, source_node_id,
        target_node_id, relation_kind, status, evidence_id
      ) VALUES ($1, $2, $3, $4, $5, 'IMPLEMENTS', 'ACTIVE', $6)
    `,
    "cross-project-evidence-db",
    fixtures.projectA,
    fixtures.mapVersionA,
    fixtures.mapNodeB,
    fixtures.mapNodeA,
    fixtures.foreignEvidence,
  ));
  await expectDatabaseRejection(["POSTGRES_23503"], () => execute(
    client,
    `
      INSERT INTO task_impacts (
        task_impact_id, project_id, task_id, map_version_id, map_node_id,
        access_mode, operation, before_state, after_state, phase
      ) VALUES ($1, $2, $3, $4, $5, 'READ', 'inspect', $6::jsonb, $7::jsonb, 'PLANNED')
    `,
    "cross-project-task-db",
    fixtures.projectA,
    fixtures.foreignTask,
    fixtures.mapVersionA,
    fixtures.mapNodeA,
    json({ status: "old" }),
    json({ status: "new" }),
  ));
  await expectDatabaseRejection(["POSTGRES_23503"], () => execute(
    client,
    `
      INSERT INTO task_impacts (
        task_impact_id, project_id, task_id, map_version_id, map_node_id,
        access_mode, operation, before_state, after_state, phase, evidence_id
      ) VALUES ($1, $2, $3, $4, $5, 'READ', 'inspect', $6::jsonb, $7::jsonb, 'PLANNED', $8)
    `,
    "cross-project-impact-evidence-db",
    fixtures.projectA,
    fixtures.taskA,
    fixtures.mapVersionA,
    fixtures.mapNodeA,
    json({ status: "old" }),
    json({ status: "new" }),
    fixtures.foreignEvidence,
  ));
  await expectDatabaseRejection(["POSTGRES_23503"], () => execute(
    client,
    `
      INSERT INTO map_version_nodes (
        map_version_node_id, project_id, map_version_id, map_node_id,
        status, merge_target_node_id
      ) VALUES ($1, $2, $3, $4, 'MERGED', $5)
    `,
    "cross-project-merge-db",
    fixtures.projectA,
    fixtures.mapVersionA,
    fixtures.mergedMapNodeA,
    fixtures.foreignMapNode,
  ));
  await expectDatabaseRejection(["POSTGRES_23514"], () => execute(
    client,
    `
      INSERT INTO map_version_nodes (
        map_version_node_id, project_id, map_version_id, map_node_id,
        status
      ) VALUES ($1, $2, $3, $4, 'MERGED')
    `,
    "missing-merge-target-db",
    fixtures.projectA,
    fixtures.mapVersionA,
    fixtures.missingMergeMapNodeA,
  ));
  await expectDatabaseRejection(["POSTGRES_23503"], () => execute(
    client,
    `
      INSERT INTO map_edges (
        map_edge_id, project_id, map_version_id, source_node_id,
        target_node_id, relation_kind, status
      ) VALUES ($1, $2, $3, $4, $5, 'IMPLEMENTS', 'ACTIVE')
    `,
    "deleted-reference-edge-db",
    fixtures.projectA,
    fixtures.mapVersionA,
    fixtures.mapNodeA,
    "deleted-map-node",
  ));

  await expectDatabaseRejection(["POSTGRES_23503"], () => execute(
    client,
    `DELETE FROM evidence WHERE evidence_id = $1`,
    fixtures.evidenceA,
  ));
  await expectDatabaseRejection(["POSTGRES_23503"], () => execute(
    client,
    `DELETE FROM map_version_nodes WHERE map_version_node_id = $1`,
    fixtures.mapVersionNodeA,
  ));
  const preservedRows = await query<{ evidence_count: number; membership_count: number }>(
    client,
    `
      SELECT
        (SELECT COUNT(*)::int FROM evidence WHERE evidence_id = $1) AS evidence_count,
        (SELECT COUNT(*)::int FROM map_version_nodes WHERE map_version_node_id = $2) AS membership_count
    `,
    fixtures.evidenceA,
    fixtures.mapVersionNodeA,
  );
  assert.deepEqual(preservedRows, [{ evidence_count: 1, membership_count: 1 }]);

  const beforeEvidenceOnlyAttempt = await query<{ status: string; version: number }>(
    client,
    `SELECT status, version FROM map_versions WHERE map_version_id = $1`,
    fixtures.mapVersionA,
  );
  expectMapError(() => validateMapUpdateCause({
    kind: "EVIDENCE",
    changeSetId: fixtures.mapChangeSetA,
  }), MAP_EVIDENCE_NOT_AUTHORIZATION_CODE);
  const afterEvidenceOnlyAttempt = await query<{ status: string; version: number }>(
    client,
    `SELECT status, version FROM map_versions WHERE map_version_id = $1`,
    fixtures.mapVersionA,
  );
  assert.deepEqual(afterEvidenceOnlyAttempt, beforeEvidenceOnlyAttempt);

  const rollbackNodeId = `${fixtures.prefix}-rollback-node`;
  await assert.rejects(
    database().$transaction(async (transaction) => {
      await execute(
        transaction,
        `
          INSERT INTO map_nodes (map_node_id, project_id, map_kind, node_kind, identity_key)
          VALUES ($1, $2, 'IMPACT', 'FEATURE', 'feature:rollback')
        `,
        rollbackNodeId,
        fixtures.projectA,
      );
      throw new Error("rollback fixture");
    }),
    (error: unknown) => error instanceof Error && error.message === "rollback fixture",
  );
  const rollbackRows = await query<{ count: number }>(
    client,
    `SELECT COUNT(*)::int AS count FROM map_nodes WHERE map_node_id = $1`,
    rollbackNodeId,
  );
  assert.deepEqual(rollbackRows, [{ count: 0 }]);

  const foreignProjectVersion = await query<MapVersionRow>(
    client,
    `
      SELECT map_version_id, project_id, repository_id, version_number, version, map_kind, status
      FROM map_versions
      WHERE project_id = $1
    `,
    fixtures.projectA,
  );
  assert.equal(foreignProjectVersion.length, 2);
  assert.equal(contextB.projectId, fixtures.projectB);
}
