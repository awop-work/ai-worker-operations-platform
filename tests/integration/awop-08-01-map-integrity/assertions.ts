import assert from "node:assert/strict";
import type { PrismaClient } from "@prisma/client";

import {
  MAP_CONSTRAINT_ERROR_CODE,
  assertMapVersionBase,
  validateMapChangeSet,
  validateMapEdge,
  validateMapNode,
  validateMapUpdateCause,
  validateMapVersion,
  validateMapVersionNodeGraph,
  validateTaskImpact,
  validateTaskImpactPhaseTransition,
  MapConstraintError,
} from "../../../src/control-server/persistence/map-constraints.js";
import { createProjectContext } from "../../../src/control-server/persistence/project-context.js";
import { mapMigrationName, query } from "./database.js";
import type { Fixtures } from "./fixtures.js";

export function expectMapError(
  operation: () => unknown,
  code: string = MAP_CONSTRAINT_ERROR_CODE,
): void {
  assert.throws(operation, (error: unknown) => {
    assert.ok(error instanceof MapConstraintError);
    assert.equal(error.code, code);
    return true;
  });
}

export type MapVersionRow = {
  map_version_id: string;
  project_id: string;
  repository_id: string;
  version_number: number;
  version: number;
  map_kind: string;
  status: string;
};

export function mapVersionInput(row: MapVersionRow): Record<string, unknown> {
  return {
    mapVersionId: row.map_version_id,
    projectId: row.project_id,
    repositoryId: row.repository_id,
    versionNumber: row.version_number,
    version: row.version,
    mapKind: row.map_kind,
    status: row.status,
    repository: {
      projectId: row.project_id,
      repositoryId: row.repository_id,
    },
  };
}

export function assertDomainInputsBeforePersistence(fixtures: Fixtures): void {
  const context = createProjectContext(fixtures.projectA);
  const version = {
    mapVersionId: fixtures.mapVersionA,
    projectId: fixtures.projectA,
    repositoryId: fixtures.repositoryA,
    versionNumber: 1,
    mapKind: "IMPACT",
    status: "CURRENT",
    version: 0,
    repository: {
      projectId: fixtures.projectA,
      repositoryId: fixtures.repositoryA,
    },
  };
  const sourceNode = {
    mapVersionNodeId: fixtures.mapVersionNodeA,
    projectId: fixtures.projectA,
    mapVersionId: fixtures.mapVersionA,
    mapNodeId: fixtures.mapNodeA,
    displayName: "Checkout feature",
    responsibility: "Checkout ownership",
    status: "ACTIVE",
  };
  const targetNode = {
    mapVersionNodeId: fixtures.mapVersionNodeB,
    projectId: fixtures.projectA,
    mapVersionId: fixtures.mapVersionA,
    mapNodeId: fixtures.mapNodeB,
    displayName: "Payments feature",
    responsibility: "Payments ownership",
    status: "ACTIVE",
  };

  assert.equal(validateMapVersion(context, version).mapVersionId, fixtures.mapVersionA);
  assert.equal(validateMapNode(context, {
    mapNodeId: fixtures.mapNodeA,
    projectId: fixtures.projectA,
    mapKind: "IMPACT",
    nodeKind: "FEATURE",
    identityKey: "feature:checkout",
  }).mapNodeId, fixtures.mapNodeA);
  assert.equal(validateMapVersionNodeGraph(context, {
    nodes: [sourceNode, targetNode],
  }).length, 2);
  assert.equal(validateMapEdge(context, {
    mapEdgeId: fixtures.mapEdgeA,
    projectId: fixtures.projectA,
    mapVersionId: fixtures.mapVersionA,
    sourceNodeId: fixtures.mapNodeA,
    targetNodeId: fixtures.mapNodeB,
    relationKind: "IMPLEMENTS",
    status: "ACTIVE",
    mapVersion: {
      projectId: fixtures.projectA,
      mapVersionId: fixtures.mapVersionA,
    },
    sourceNode: {
      projectId: fixtures.projectA,
      mapVersionId: fixtures.mapVersionA,
      mapNodeId: fixtures.mapNodeA,
    },
    targetNode: {
      projectId: fixtures.projectA,
      mapVersionId: fixtures.mapVersionA,
      mapNodeId: fixtures.mapNodeB,
    },
    evidence: {
      projectId: fixtures.projectA,
      evidenceId: fixtures.evidenceA,
    },
  }).targetNodeId, fixtures.mapNodeB);
  assert.equal(validateTaskImpact(context, {
    taskImpactId: fixtures.taskImpactA,
    projectId: fixtures.projectA,
    taskId: fixtures.taskA,
    mapVersionId: fixtures.mapVersionA,
    mapNodeId: fixtures.mapNodeA,
    accessMode: "READ",
    operation: "inspect-checkout",
    beforeState: { status: "old" },
    afterState: { status: "new" },
    phase: "PLANNED",
    task: { projectId: fixtures.projectA, taskId: fixtures.taskA },
    mapVersion: {
      projectId: fixtures.projectA,
      mapVersionId: fixtures.mapVersionA,
    },
    mapNode: { projectId: fixtures.projectA, mapNodeId: fixtures.mapNodeA },
    versionNode: {
      projectId: fixtures.projectA,
      mapVersionId: fixtures.mapVersionA,
      mapNodeId: fixtures.mapNodeA,
    },
    evidence: { projectId: fixtures.projectA, evidenceId: fixtures.evidenceA },
  }).taskId, fixtures.taskA);
  assert.equal(validateMapChangeSet(context, {
    mapChangeSetId: fixtures.mapChangeSetA,
    projectId: fixtures.projectA,
    baseMapVersionId: fixtures.mapVersionA,
    taskId: fixtures.taskA,
    proposal: { changes: [{ kind: "RENAME" }] },
    applyStatus: "PROPOSED",
    baseMapVersion: version,
    currentMapVersion: version,
    task: { projectId: fixtures.projectA, taskId: fixtures.taskA },
  }).baseMapVersionId, fixtures.mapVersionA);
  assertMapVersionBase(context, version, version);
  assert.deepEqual(validateMapUpdateCause({
    kind: "CHANGE_SET",
    changeSetId: fixtures.mapChangeSetA,
  }), { kind: "CHANGE_SET", changeSetId: fixtures.mapChangeSetA });
  assert.deepEqual(validateTaskImpactPhaseTransition({
    from: "PLANNED",
    to: "VERIFIED",
  }), { from: "PLANNED", to: "VERIFIED" });
}

export async function assertMigrationAndVersionZero(
  client: PrismaClient,
  fixtures: Fixtures,
): Promise<void> {
  const migrationRows = await query<{ migration_name: string }>(
    client,
    `
      SELECT migration_name
      FROM "_prisma_migrations"
      WHERE migration_name = $1
        AND finished_at IS NOT NULL
        AND rolled_back_at IS NULL
    `,
    mapMigrationName,
  );
  assert.deepEqual(migrationRows.map(({ migration_name }) => migration_name), [mapMigrationName]);

  const generationRows = await query<{ generation: string }>(
    client,
    `
      SELECT generation::text AS generation
      FROM restore_generations
      WHERE is_current = TRUE
    `,
  );
  assert.deepEqual(generationRows.map(({ generation }) => generation), ["0"]);

  const roots = await query<{
    map_root_id: string;
    project_id: string;
    version_number: number;
    status: string;
  }>(
    client,
    `
      SELECT map_root_id, project_id, version_number, status
      FROM map_roots
      WHERE map_root_id IN ($1, $2)
      ORDER BY map_root_id
    `,
    fixtures.mapRootA,
    fixtures.mapRootB,
  );
  assert.equal(roots.length, 2);
  assert.ok(roots.every((root) => root.version_number === 0 && root.status === "CURRENT"));

  const projectBRepositories = await query<{ repository_id: string }>(
    client,
    `SELECT repository_id FROM repositories WHERE project_id = $1`,
    fixtures.projectB,
  );
  assert.deepEqual(projectBRepositories, []);

  const versionRows = await query<MapVersionRow>(
    client,
    `
      SELECT map_version_id, project_id, repository_id, version_number, version, map_kind, status
      FROM map_versions
      WHERE map_version_id = $1
    `,
    fixtures.mapVersionA,
  );
  assert.equal(versionRows.length, 1);
  const storedVersion = versionRows[0];
  assert.equal(storedVersion.project_id, fixtures.projectA);
  assert.equal(storedVersion.repository_id, fixtures.repositoryA);
  assert.equal(storedVersion.version_number, 1);
  assert.equal(storedVersion.version, 0);
  assert.equal(storedVersion.status, "CURRENT");
  assert.equal(validateMapVersion(createProjectContext(fixtures.projectA), mapVersionInput(storedVersion)).mapVersionId, fixtures.mapVersionA);
}

export async function assertPersistedMapGraph(
  client: PrismaClient,
  fixtures: Fixtures,
): Promise<void> {
  const context = createProjectContext(fixtures.projectA);
  const versionRows = await query<MapVersionRow>(
    client,
    `
      SELECT map_version_id, project_id, repository_id, version_number, version, map_kind, status
      FROM map_versions
      WHERE map_version_id = $1
    `,
    fixtures.mapVersionA,
  );
  assert.equal(versionRows.length, 1);
  const version = mapVersionInput(versionRows[0]);
  assert.equal(validateMapVersion(context, version).status, "CURRENT");

  const nodeRows = await query<{
    map_node_id: string;
    project_id: string;
    map_kind: string;
    node_kind: string;
    identity_key: string;
  }>(
    client,
    `
      SELECT map_node_id, project_id, map_kind, node_kind, identity_key
      FROM map_nodes
      WHERE project_id = $1 AND map_node_id IN ($2, $3)
      ORDER BY map_node_id
    `,
    fixtures.projectA,
    fixtures.mapNodeA,
    fixtures.mapNodeB,
  );
  assert.equal(nodeRows.length, 2);
  for (const row of nodeRows) {
    assert.equal(validateMapNode(context, {
      mapNodeId: row.map_node_id,
      projectId: row.project_id,
      mapKind: row.map_kind,
      nodeKind: row.node_kind,
      identityKey: row.identity_key,
    }).projectId, fixtures.projectA);
  }

  const membershipRows = await query<{
    map_version_node_id: string;
    project_id: string;
    map_version_id: string;
    map_node_id: string;
    display_name: string | null;
    responsibility: string | null;
    status: string;
  }>(
    client,
    `
      SELECT map_version_node_id, project_id, map_version_id, map_node_id,
        display_name, responsibility, status
      FROM map_version_nodes
      WHERE project_id = $1 AND map_version_id = $2
      ORDER BY map_version_node_id
    `,
    fixtures.projectA,
    fixtures.mapVersionA,
  );
  assert.equal(membershipRows.length, 2);
  const membershipInputs = membershipRows.map((row) => ({
    mapVersionNodeId: row.map_version_node_id,
    projectId: row.project_id,
    mapVersionId: row.map_version_id,
    mapNodeId: row.map_node_id,
    ...(row.display_name === null ? {} : { displayName: row.display_name }),
    ...(row.responsibility === null ? {} : { responsibility: row.responsibility }),
    status: row.status,
  }));
  assert.equal(validateMapVersionNodeGraph(context, { nodes: membershipInputs }).length, 2);

  const edgeRows = await query<{
    map_edge_id: string;
    project_id: string;
    map_version_id: string;
    source_node_id: string;
    target_node_id: string;
    relation_kind: string;
    status: string;
    evidence_id: string | null;
  }>(
    client,
    `
      SELECT map_edge_id, project_id, map_version_id, source_node_id,
        target_node_id, relation_kind, status, evidence_id
      FROM map_edges
      WHERE map_edge_id = $1
    `,
    fixtures.mapEdgeA,
  );
  assert.equal(edgeRows.length, 1);
  const edge = edgeRows[0];
  assert.equal(validateMapEdge(context, {
    mapEdgeId: edge.map_edge_id,
    projectId: edge.project_id,
    mapVersionId: edge.map_version_id,
    sourceNodeId: edge.source_node_id,
    targetNodeId: edge.target_node_id,
    relationKind: edge.relation_kind,
    status: edge.status,
    mapVersion: {
      projectId: edge.project_id,
      mapVersionId: edge.map_version_id,
    },
    sourceNode: {
      projectId: edge.project_id,
      mapVersionId: edge.map_version_id,
      mapNodeId: edge.source_node_id,
    },
    targetNode: {
      projectId: edge.project_id,
      mapVersionId: edge.map_version_id,
      mapNodeId: edge.target_node_id,
    },
    ...(edge.evidence_id === null
      ? {}
      : { evidence: { projectId: edge.project_id, evidenceId: edge.evidence_id } }),
  }).targetNodeId, fixtures.mapNodeB);

  const evidenceRows = await query<{
    evidence_id: string;
    project_id: string;
    task_id: string;
    map_version_id: string | null;
    evidence_kind: string;
    source_kind: string;
    status: string;
  }>(
    client,
    `
      SELECT evidence_id, project_id, task_id, map_version_id,
        evidence_kind, source_kind, status
      FROM evidence
      WHERE project_id = $1 AND evidence_id IN ($2, $3)
      ORDER BY evidence_id
    `,
    fixtures.projectA,
    fixtures.evidenceA,
    fixtures.evidenceB,
  );
  assert.equal(evidenceRows.length, 2);
  assert.ok(evidenceRows.every((row) => (
    row.project_id === fixtures.projectA &&
    row.map_version_id === fixtures.mapVersionA &&
    row.evidence_kind === "VALIDATION" &&
    row.source_kind === "SERVER" &&
    row.status === "CONFIRMED"
  )));

  const changeSetRows = await query<{
    map_change_set_id: string;
    project_id: string;
    base_map_version_id: string;
    task_id: string;
    proposal: unknown;
    apply_status: string;
  }>(
    client,
    `
      SELECT map_change_set_id, project_id, base_map_version_id, task_id,
        proposal, apply_status
      FROM map_change_sets
      WHERE map_change_set_id = $1
    `,
    fixtures.mapChangeSetA,
  );
  assert.equal(changeSetRows.length, 1);
  const changeSet = changeSetRows[0];
  assert.equal(validateMapChangeSet(context, {
    mapChangeSetId: changeSet.map_change_set_id,
    projectId: changeSet.project_id,
    baseMapVersionId: changeSet.base_map_version_id,
    taskId: changeSet.task_id,
    proposal: changeSet.proposal,
    applyStatus: changeSet.apply_status,
    baseMapVersion: version,
    currentMapVersion: version,
    task: { projectId: changeSet.project_id, taskId: changeSet.task_id },
  }).baseMapVersionId, fixtures.mapVersionA);

  const impactRows = await query<{
    task_impact_id: string;
    project_id: string;
    task_id: string;
    map_version_id: string;
    map_node_id: string;
    access_mode: string;
    operation: string;
    before_state: unknown;
    after_state: unknown;
    phase: string;
    evidence_id: string | null;
  }>(
    client,
    `
      SELECT task_impact_id, project_id, task_id, map_version_id, map_node_id,
        access_mode, operation, before_state, after_state, phase, evidence_id
      FROM task_impacts
      WHERE project_id = $1 AND map_node_id = $2
      ORDER BY task_impact_id
    `,
    fixtures.projectA,
    fixtures.mapNodeA,
  );
  assert.equal(impactRows.length, 2);
  assert.deepEqual(new Set(impactRows.map((row) => row.task_id)), new Set([fixtures.taskA, fixtures.taskB]));
  for (const impact of impactRows) {
    assert.equal(validateTaskImpact(context, {
      taskImpactId: impact.task_impact_id,
      projectId: impact.project_id,
      taskId: impact.task_id,
      mapVersionId: impact.map_version_id,
      mapNodeId: impact.map_node_id,
      accessMode: impact.access_mode,
      operation: impact.operation,
      beforeState: impact.before_state,
      afterState: impact.after_state,
      phase: impact.phase,
      task: { projectId: impact.project_id, taskId: impact.task_id },
      mapVersion: { projectId: impact.project_id, mapVersionId: impact.map_version_id },
      mapNode: { projectId: impact.project_id, mapNodeId: impact.map_node_id },
      versionNode: {
        projectId: impact.project_id,
        mapVersionId: impact.map_version_id,
        mapNodeId: impact.map_node_id,
      },
      ...(impact.evidence_id === null
        ? {}
        : { evidence: { projectId: impact.project_id, evidenceId: impact.evidence_id } }),
    }).mapNodeId, fixtures.mapNodeA);
  }
}
