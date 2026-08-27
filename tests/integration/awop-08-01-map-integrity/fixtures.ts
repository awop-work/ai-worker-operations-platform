import assert from "node:assert/strict";

import {
  type DatabaseClient,
  execute,
  json,
  query,
  safeCommitSha,
} from "./database.js";

export type Fixtures = {
  prefix: string;
  ownerUserId: string;
  projectA: string;
  projectB: string;
  repositoryA: string;
  requestA: string;
  requestB: string;
  contractRootA: string;
  contractRootB: string;
  contractVersionA: string;
  contractVersionB: string;
  taskPlanA: string;
  taskPlanB: string;
  taskGroupA: string;
  taskGroupB: string;
  taskA: string;
  taskB: string;
  foreignTask: string;
  mapRootA: string;
  mapRootB: string;
  mapVersionA: string;
  staleMapVersionA: string;
  mapNodeA: string;
  mapNodeB: string;
  foreignMapNode: string;
  mergedMapNodeA: string;
  missingMergeMapNodeA: string;
  mapVersionNodeA: string;
  mapVersionNodeB: string;
  evidenceA: string;
  evidenceB: string;
  foreignEvidence: string;
  mapEdgeA: string;
  mapChangeSetA: string;
  taskImpactA: string;
  taskImpactB: string;
};

export function createFixtures(): Fixtures {
  const prefix = `map-integrity-${process.pid}-${Date.now()}`;
  const id = (kind: string): string => `${prefix}-${kind}`;
  return {
    prefix,
    ownerUserId: id("owner"),
    projectA: id("project-a"),
    projectB: id("project-b"),
    repositoryA: id("repository-a"),
    requestA: id("request-a"),
    requestB: id("request-b"),
    contractRootA: id("contract-root-a"),
    contractRootB: id("contract-root-b"),
    contractVersionA: id("contract-version-a"),
    contractVersionB: id("contract-version-b"),
    taskPlanA: id("task-plan-a"),
    taskPlanB: id("task-plan-b"),
    taskGroupA: id("task-group-a"),
    taskGroupB: id("task-group-b"),
    taskA: id("task-a"),
    taskB: id("task-b"),
    foreignTask: id("foreign-task"),
    mapRootA: id("map-root-a"),
    mapRootB: id("map-root-b"),
    mapVersionA: id("map-version-a"),
    staleMapVersionA: id("map-version-stale"),
    mapNodeA: id("map-node-a"),
    mapNodeB: id("map-node-b"),
    foreignMapNode: id("foreign-map-node"),
    mergedMapNodeA: id("merged-map-node-a"),
    missingMergeMapNodeA: id("missing-merge-map-node-a"),
    mapVersionNodeA: id("map-version-node-a"),
    mapVersionNodeB: id("map-version-node-b"),
    evidenceA: id("evidence-a"),
    evidenceB: id("evidence-b"),
    foreignEvidence: id("foreign-evidence"),
    mapEdgeA: id("map-edge-a"),
    mapChangeSetA: id("map-change-set-a"),
    taskImpactA: id("task-impact-a"),
    taskImpactB: id("task-impact-b"),
  };
}

function nextGithubId(): bigint {
  return BigInt(Date.now()) * 1000n + BigInt(process.pid % 1000);
}

export async function insertBaseFixtures(
  client: DatabaseClient,
  fixtures: Fixtures,
): Promise<void> {
  await execute(
    client,
    `
      INSERT INTO users (user_id, github_numeric_id, github_account_name, updated_at)
      VALUES ($1, $2, $3, CURRENT_TIMESTAMP)
    `,
    fixtures.ownerUserId,
    nextGithubId(),
    fixtures.ownerUserId,
  );

  for (const [projectId, requestId, contractRootId, contractVersionId, taskPlanId, taskGroupId] of [
    [
      fixtures.projectA,
      fixtures.requestA,
      fixtures.contractRootA,
      fixtures.contractVersionA,
      fixtures.taskPlanA,
      fixtures.taskGroupA,
    ],
    [
      fixtures.projectB,
      fixtures.requestB,
      fixtures.contractRootB,
      fixtures.contractVersionB,
      fixtures.taskPlanB,
      fixtures.taskGroupB,
    ],
  ] as const) {
    await execute(
      client,
      `
        INSERT INTO projects (project_id, name, created_by_user_id, updated_at)
        VALUES ($1, $2, $3, CURRENT_TIMESTAMP)
      `,
      projectId,
      projectId,
      fixtures.ownerUserId,
    );
    await execute(
      client,
      `
        INSERT INTO requests (request_id, project_id, requester_user_id, status, updated_at)
        VALUES ($1, $2, $3, 'APPROVED', CURRENT_TIMESTAMP)
      `,
      requestId,
      projectId,
      fixtures.ownerUserId,
    );
    await execute(
      client,
      `
        INSERT INTO contract_roots (
          contract_root_id, project_id, request_id, requester_user_id
        ) VALUES ($1, $2, $3, $4)
      `,
      contractRootId,
      projectId,
      requestId,
      fixtures.ownerUserId,
    );
    await execute(
      client,
      `
        INSERT INTO contract_versions (
          contract_version_id, project_id, contract_root_id, version_number,
          goal, acceptance_criteria, scope, forbidden_scope, constraints,
          non_goals, validation_requirements, known_risks,
          human_gate_conditions, evidence_refs, content_digest, created_by_user_id
        ) VALUES (
          $1, $2, $3, 1, $4, $5::jsonb, $6::jsonb, $7::jsonb, $8::jsonb,
          $9::jsonb, $10::jsonb, $11::jsonb, $12::jsonb, $13::jsonb, $14, $15
        )
      `,
      contractVersionId,
      projectId,
      contractRootId,
      "AWOP-08-01 map integrity fixture",
      json(["map integrity"]),
      json(["dedicated test database"]),
      json(["production data"]),
      json(["loopback database only"]),
      json(["external services"]),
      json(["map integration assertions"]),
      json(["fixture setup failure"]),
      json([]),
      json([]),
      `sha256:${contractVersionId}`,
      fixtures.ownerUserId,
    );
    await execute(
      client,
      `
        INSERT INTO task_plans (
          task_plan_id, project_id, request_id, approved_contract_version_id,
          revision_number, status, scope, created_by_user_id, updated_at
        ) VALUES ($1, $2, $3, $4, 1, 'READY', $5::jsonb, $6, CURRENT_TIMESTAMP)
      `,
      taskPlanId,
      projectId,
      requestId,
      contractVersionId,
      json(["map integrity"]),
      fixtures.ownerUserId,
    );
    await execute(
      client,
      `
        INSERT INTO task_groups (
          task_group_id, project_id, task_plan_id, contract_version_id,
          status, updated_at
        ) VALUES ($1, $2, $3, $4, 'READY', CURRENT_TIMESTAMP)
      `,
      taskGroupId,
      projectId,
      taskPlanId,
      contractVersionId,
    );
  }

  await execute(
    client,
    `
      INSERT INTO repositories (
        repository_id, project_id, normalized_identifier, base_branch,
        status, created_by_user_id, updated_at
      ) VALUES ($1, $2, $3, 'main', 'ACTIVE', $4, CURRENT_TIMESTAMP)
    `,
    fixtures.repositoryA,
    fixtures.projectA,
    fixtures.repositoryA,
    fixtures.ownerUserId,
  );

  for (const [taskId, projectId, taskPlanId, taskGroupId] of [
    [fixtures.taskA, fixtures.projectA, fixtures.taskPlanA, fixtures.taskGroupA],
    [fixtures.taskB, fixtures.projectA, fixtures.taskPlanA, fixtures.taskGroupA],
    [fixtures.foreignTask, fixtures.projectB, fixtures.taskPlanB, fixtures.taskGroupB],
  ] as const) {
    await execute(
      client,
      `
        INSERT INTO tasks (
          task_id, project_id, task_plan_id, task_group_id, title,
          task_kind, display_state, scope, created_by_user_id, updated_at
        ) VALUES ($1, $2, $3, $4, $5, 'IMPLEMENT', 'READY', $6::jsonb, $7, CURRENT_TIMESTAMP)
      `,
      taskId,
      projectId,
      taskPlanId,
      taskGroupId,
      taskId,
      json(["map integrity"]),
      fixtures.ownerUserId,
    );
  }
}

export async function insertMapFixtures(
  client: DatabaseClient,
  fixtures: Fixtures,
): Promise<void> {
  await execute(
    client,
    `INSERT INTO map_roots (map_root_id, project_id) VALUES ($1, $2)`,
    fixtures.mapRootA,
    fixtures.projectA,
  );
  await execute(
    client,
    `INSERT INTO map_roots (map_root_id, project_id) VALUES ($1, $2)`,
    fixtures.mapRootB,
    fixtures.projectB,
  );
  await execute(
    client,
    `
      INSERT INTO map_versions (
        map_version_id, project_id, repository_id, version_number, map_kind,
        base_commit_sha, source_digest, status, restore_generation, updated_at
      ) VALUES ($1, $2, $3, 1, 'IMPACT', $4, $5, 'CURRENT', 0, CURRENT_TIMESTAMP)
    `,
    fixtures.mapVersionA,
    fixtures.projectA,
    fixtures.repositoryA,
    safeCommitSha,
    `sha256:${fixtures.mapVersionA}`,
  );
  await execute(
    client,
    `
      INSERT INTO map_versions (
        map_version_id, project_id, repository_id, version_number, map_kind,
        base_commit_sha, source_digest, status, restore_generation, updated_at
      ) VALUES ($1, $2, $3, 2, 'IMPACT', $4, $5, 'STALE', 0, CURRENT_TIMESTAMP)
    `,
    fixtures.staleMapVersionA,
    fixtures.projectA,
    fixtures.repositoryA,
    safeCommitSha,
    `sha256:${fixtures.staleMapVersionA}`,
  );

  for (const [mapNodeId, projectId, identityKey] of [
    [fixtures.mapNodeA, fixtures.projectA, "feature:checkout"],
    [fixtures.mapNodeB, fixtures.projectA, "feature:payments"],
    [fixtures.foreignMapNode, fixtures.projectB, "feature:foreign"],
    [fixtures.mergedMapNodeA, fixtures.projectA, "feature:merged"],
    [fixtures.missingMergeMapNodeA, fixtures.projectA, "feature:missing-merge"],
  ] as const) {
    await execute(
      client,
      `
        INSERT INTO map_nodes (map_node_id, project_id, map_kind, node_kind, identity_key)
        VALUES ($1, $2, 'IMPACT', 'FEATURE', $3)
      `,
      mapNodeId,
      projectId,
      identityKey,
    );
  }

  await execute(
    client,
    `
      INSERT INTO map_version_nodes (
        map_version_node_id, project_id, map_version_id, map_node_id,
        display_name, responsibility, status
      ) VALUES ($1, $2, $3, $4, $5, $6, 'ACTIVE')
    `,
    fixtures.mapVersionNodeA,
    fixtures.projectA,
    fixtures.mapVersionA,
    fixtures.mapNodeA,
    "Checkout feature",
    "Checkout ownership",
  );
  await execute(
    client,
    `
      INSERT INTO map_version_nodes (
        map_version_node_id, project_id, map_version_id, map_node_id,
        display_name, responsibility, status
      ) VALUES ($1, $2, $3, $4, $5, $6, 'ACTIVE')
    `,
    fixtures.mapVersionNodeB,
    fixtures.projectA,
    fixtures.mapVersionA,
    fixtures.mapNodeB,
    "Payments feature",
    "Payments ownership",
  );

  for (const [evidenceId, projectId, taskId, summary] of [
    [fixtures.evidenceA, fixtures.projectA, fixtures.taskA, "verified map edge"],
    [fixtures.evidenceB, fixtures.projectA, fixtures.taskB, "verified task impact"],
    [fixtures.foreignEvidence, fixtures.projectB, fixtures.foreignTask, "foreign evidence"],
  ] as const) {
    await execute(
      client,
      `
        INSERT INTO evidence (
          evidence_id, project_id, task_id, map_version_id, evidence_kind,
          source_kind, content_digest, safe_summary, status, restore_generation,
          created_by_user_id
        ) VALUES ($1, $2, $3, $4, 'VALIDATION', 'SERVER', $5, $6::jsonb,
          'CONFIRMED', 0, $7)
      `,
      evidenceId,
      projectId,
      taskId,
      projectId === fixtures.projectA ? fixtures.mapVersionA : null,
      `sha256:${evidenceId}`,
      json({ summary }),
      fixtures.ownerUserId,
    );
  }

  await execute(
    client,
    `
      INSERT INTO map_edges (
        map_edge_id, project_id, map_version_id, source_node_id,
        target_node_id, relation_kind, status, evidence_id
      ) VALUES ($1, $2, $3, $4, $5, 'IMPLEMENTS', 'ACTIVE', $6)
    `,
    fixtures.mapEdgeA,
    fixtures.projectA,
    fixtures.mapVersionA,
    fixtures.mapNodeA,
    fixtures.mapNodeB,
    fixtures.evidenceA,
  );
  await execute(
    client,
    `
      INSERT INTO map_change_sets (
        map_change_set_id, project_id, base_map_version_id, task_id,
        proposal, apply_status
      ) VALUES ($1, $2, $3, $4, $5::jsonb, 'PROPOSED')
    `,
    fixtures.mapChangeSetA,
    fixtures.projectA,
    fixtures.mapVersionA,
    fixtures.taskA,
    json({ changes: [{ kind: "RENAME" }] }),
  );
  for (const [taskImpactId, taskId, evidenceId, operation] of [
    [fixtures.taskImpactA, fixtures.taskA, fixtures.evidenceA, "inspect-checkout"],
    [fixtures.taskImpactB, fixtures.taskB, fixtures.evidenceB, "inspect-checkout"],
  ] as const) {
    await execute(
      client,
      `
        INSERT INTO task_impacts (
          task_impact_id, project_id, task_id, map_version_id, map_node_id,
          access_mode, operation, before_state, after_state, phase, evidence_id
        ) VALUES ($1, $2, $3, $4, $5, 'READ', $6, $7::jsonb, $8::jsonb, 'PLANNED', $9)
      `,
      taskImpactId,
      fixtures.projectA,
      taskId,
      fixtures.mapVersionA,
      fixtures.mapNodeA,
      operation,
      json({ status: "old" }),
      json({ status: "new" }),
      evidenceId,
    );
  }
}

export async function cleanupFixtures(client: DatabaseClient, prefix: string): Promise<void> {
  const pattern = `${prefix}-%`;
  for (const table of ["map_edges", "task_impacts", "map_change_sets", "map_version_nodes", "evidence", "map_versions", "map_nodes", "map_roots", "tasks", "task_groups", "task_plans", "contract_versions", "contract_roots", "requests", "repositories", "projects", "users"]) {
    const idColumn = {
      map_edges: "map_edge_id",
      task_impacts: "task_impact_id",
      map_change_sets: "map_change_set_id",
      map_version_nodes: "map_version_node_id",
      evidence: "evidence_id",
      map_versions: "map_version_id",
      map_nodes: "map_node_id",
      map_roots: "map_root_id",
      tasks: "task_id",
      task_groups: "task_group_id",
      task_plans: "task_plan_id",
      contract_versions: "contract_version_id",
      contract_roots: "contract_root_id",
      requests: "request_id",
      repositories: "repository_id",
      projects: "project_id",
      users: "user_id",
    }[table];
    await execute(client, `DELETE FROM "${table}" WHERE "${idColumn}" LIKE $1`, pattern);
  }

  const remaining = await query<{ table_name: string; row_count: number }>(
    client,
    `
      SELECT table_name, row_count
      FROM (
        SELECT 'map_edges' AS table_name, COUNT(*)::int AS row_count FROM map_edges WHERE map_edge_id LIKE $1
        UNION ALL SELECT 'task_impacts', COUNT(*)::int FROM task_impacts WHERE task_impact_id LIKE $1
        UNION ALL SELECT 'map_change_sets', COUNT(*)::int FROM map_change_sets WHERE map_change_set_id LIKE $1
        UNION ALL SELECT 'map_version_nodes', COUNT(*)::int FROM map_version_nodes WHERE map_version_node_id LIKE $1
        UNION ALL SELECT 'evidence', COUNT(*)::int FROM evidence WHERE evidence_id LIKE $1
        UNION ALL SELECT 'map_versions', COUNT(*)::int FROM map_versions WHERE map_version_id LIKE $1
        UNION ALL SELECT 'map_nodes', COUNT(*)::int FROM map_nodes WHERE map_node_id LIKE $1
        UNION ALL SELECT 'map_roots', COUNT(*)::int FROM map_roots WHERE map_root_id LIKE $1
        UNION ALL SELECT 'tasks', COUNT(*)::int FROM tasks WHERE task_id LIKE $1
        UNION ALL SELECT 'task_groups', COUNT(*)::int FROM task_groups WHERE task_group_id LIKE $1
        UNION ALL SELECT 'task_plans', COUNT(*)::int FROM task_plans WHERE task_plan_id LIKE $1
        UNION ALL SELECT 'contract_versions', COUNT(*)::int FROM contract_versions WHERE contract_version_id LIKE $1
        UNION ALL SELECT 'contract_roots', COUNT(*)::int FROM contract_roots WHERE contract_root_id LIKE $1
        UNION ALL SELECT 'requests', COUNT(*)::int FROM requests WHERE request_id LIKE $1
        UNION ALL SELECT 'repositories', COUNT(*)::int FROM repositories WHERE repository_id LIKE $1
        UNION ALL SELECT 'projects', COUNT(*)::int FROM projects WHERE project_id LIKE $1
        UNION ALL SELECT 'users', COUNT(*)::int FROM users WHERE user_id LIKE $1
      ) AS fixture_counts
      WHERE row_count <> 0
    `,
    pattern,
  );
  assert.deepEqual(remaining, []);
}
