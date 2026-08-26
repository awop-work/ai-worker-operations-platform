import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { PrismaClient, type Prisma } from "@prisma/client";

import {
  MAP_CONSTRAINT_ERROR_CODE,
  MAP_EVIDENCE_NOT_AUTHORIZATION_CODE,
  MAP_VERSION_CONFLICT_CODE,
  assertMapVersionBase,
  validateMapChangeSet,
  validateMapEdge,
  validateMapNode,
  validateMapUpdateCause,
  validateMapVersion,
  validateMapVersionNode,
  validateMapVersionNodeGraph,
  validateTaskImpact,
  validateTaskImpactPhaseTransition,
  MapConstraintError,
} from "../../src/control-server/persistence/map-constraints.js";
import { createProjectContext } from "../../src/control-server/persistence/project-context.js";

type DatabaseClient = PrismaClient | Prisma.TransactionClient;
type QueryRow = Record<string, unknown>;

const integrationOptIn = process.env.RUN_DATABASE_INTEGRATION === "1";
const testDatabaseUrl = process.env.TEST_DATABASE_URL?.trim();
const localHosts = new Set(["localhost", "127.0.0.1", "::1"]);
const mapMigrationName = "00000000000003_awop_08_01_map_schema";
const safeCommitSha = "0123456789abcdef0123456789abcdef01234567";

const DATABASE_CONFIGURATION_ERROR_CODE =
  "AWOP_08_01_DATABASE_CONFIGURATION_INVALID" as const;
const DATABASE_CONFIGURATION_ERROR_MESSAGE =
  "C2 database configuration is invalid.";
const DATABASE_OPERATION_ERROR_MESSAGE = "C2 database operation failed.";

type DatabaseConstraintErrorCode =
  | "POSTGRES_23503"
  | "POSTGRES_23514"
  | "PRISMA_P2003"
  | "PRISMA_P2004"
  | "PRISMA_P2014";
type DatabaseErrorCode =
  | DatabaseConstraintErrorCode
  | "DATABASE_CONNECTION_FAILED"
  | "DATABASE_MIGRATION_MISSING"
  | "DATABASE_SQL_SYNTAX"
  | "DATABASE_UNEXPECTED"
  | "DATABASE_NOT_CONNECTED";

class SafeConfigurationError extends Error {
  readonly code = DATABASE_CONFIGURATION_ERROR_CODE;

  constructor() {
    super(DATABASE_CONFIGURATION_ERROR_MESSAGE);
    this.name = "SafeConfigurationError";
  }
}

class SafeDatabaseError extends Error {
  constructor(readonly code: DatabaseErrorCode) {
    super(DATABASE_OPERATION_ERROR_MESSAGE);
    this.name = "SafeDatabaseError";
  }
}

function isDedicatedTestDatabaseUrl(value: string | undefined): value is string {
  if (value === undefined) return false;

  try {
    const parsed = new URL(value);
    const hostname = parsed.hostname.replace(/^\[|\]$/gu, "");
    return (
      ["postgres:", "postgresql:"].includes(parsed.protocol) &&
      localHosts.has(hostname) &&
      decodeURIComponent(parsed.pathname.slice(1)) === "awop_test"
    );
  } catch {
    return false;
  }
}

function createConfigurationError(
  value: string | undefined,
): SafeConfigurationError | undefined {
  return isDedicatedTestDatabaseUrl(value) ? undefined : new SafeConfigurationError();
}

function readProperty(value: unknown, property: string): unknown {
  if (typeof value !== "object" || value === null) return undefined;

  try {
    return Reflect.get(value, property);
  } catch {
    return undefined;
  }
}

function readStringProperty(value: unknown, property: string): string | undefined {
  const candidate = readProperty(value, property);
  return typeof candidate === "string" ? candidate : undefined;
}

function classifyDatabaseError(error: unknown): DatabaseErrorCode {
  const prismaCode = readStringProperty(error, "code");
  const metaCode = readStringProperty(readProperty(error, "meta"), "code");

  if (metaCode === "23503") return "POSTGRES_23503";
  if (metaCode === "23514") return "POSTGRES_23514";
  if (metaCode === "42P01") return "DATABASE_MIGRATION_MISSING";
  if (metaCode === "42601") return "DATABASE_SQL_SYNTAX";
  if (prismaCode === "P2003") return "PRISMA_P2003";
  if (prismaCode === "P2004") return "PRISMA_P2004";
  if (prismaCode === "P2014") return "PRISMA_P2014";
  if (["P1001", "P1002", "P1017"].includes(prismaCode ?? "")) {
    return "DATABASE_CONNECTION_FAILED";
  }
  return "DATABASE_UNEXPECTED";
}

const configurationError = integrationOptIn
  ? createConfigurationError(testDatabaseUrl)
  : undefined;
const databaseIntegrationAvailable =
  integrationOptIn && configurationError === undefined;

let prisma: PrismaClient | undefined;

function database(): PrismaClient {
  if (prisma === undefined) {
    throw new SafeDatabaseError("DATABASE_NOT_CONNECTED");
  }
  return prisma;
}

function json(value: unknown): string {
  const serialized = JSON.stringify(value);
  if (serialized === undefined) {
    throw new Error("synthetic JSON value is not serializable");
  }
  return serialized;
}

async function execute(
  client: DatabaseClient,
  statement: string,
  ...values: unknown[]
): Promise<number> {
  try {
    return await client.$executeRawUnsafe(statement, ...values);
  } catch (error: unknown) {
    throw new SafeDatabaseError(classifyDatabaseError(error));
  }
}

async function query<T extends QueryRow = QueryRow>(
  client: DatabaseClient,
  statement: string,
  ...values: unknown[]
): Promise<T[]> {
  try {
    return await client.$queryRawUnsafe<T[]>(statement, ...values);
  } catch (error: unknown) {
    throw new SafeDatabaseError(classifyDatabaseError(error));
  }
}

async function expectDatabaseRejection(
  expectedCodes: readonly DatabaseConstraintErrorCode[],
  operation: () => Promise<unknown>,
): Promise<void> {
  try {
    await operation();
  } catch (error: unknown) {
    assert.ok(error instanceof SafeDatabaseError);
    assert.ok(
      expectedCodes.includes(error.code as DatabaseConstraintErrorCode),
      `unexpected database error code: ${error.code}`,
    );
    return;
  }
  assert.fail("expected a database constraint rejection");
}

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

type Fixtures = {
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

function createFixtures(): Fixtures {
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

async function insertBaseFixtures(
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

async function insertMapFixtures(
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

type MapVersionRow = {
  map_version_id: string;
  project_id: string;
  repository_id: string;
  version_number: number;
  map_kind: string;
  status: string;
};

function mapVersionInput(row: MapVersionRow): Record<string, unknown> {
  return {
    mapVersionId: row.map_version_id,
    projectId: row.project_id,
    repositoryId: row.repository_id,
    versionNumber: row.version_number,
    mapKind: row.map_kind,
    status: row.status,
    repository: {
      projectId: row.project_id,
      repositoryId: row.repository_id,
    },
  };
}

function assertDomainInputsBeforePersistence(fixtures: Fixtures): void {
  const context = createProjectContext(fixtures.projectA);
  const version = {
    mapVersionId: fixtures.mapVersionA,
    projectId: fixtures.projectA,
    repositoryId: fixtures.repositoryA,
    versionNumber: 1,
    mapKind: "IMPACT",
    status: "CURRENT",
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

async function assertMigrationAndVersionZero(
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
      SELECT map_version_id, project_id, repository_id, version_number, map_kind, status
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
  assert.equal(storedVersion.status, "CURRENT");
  assert.equal(validateMapVersion(createProjectContext(fixtures.projectA), mapVersionInput(storedVersion)).mapVersionId, fixtures.mapVersionA);
}

async function assertPersistedMapGraph(
  client: PrismaClient,
  fixtures: Fixtures,
): Promise<void> {
  const context = createProjectContext(fixtures.projectA);
  const versionRows = await query<MapVersionRow>(
    client,
    `
      SELECT map_version_id, project_id, repository_id, version_number, map_kind, status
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

async function assertNegativeCases(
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
    repository: { projectId: fixtures.projectA, repositoryId: fixtures.repositoryA },
  };
  const persistedStaleRows = await query<MapVersionRow>(
    client,
    `
      SELECT map_version_id, project_id, repository_id, version_number, map_kind, status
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
      SELECT map_version_id, project_id, repository_id, version_number, map_kind, status
      FROM map_versions
      WHERE project_id = $1
    `,
    fixtures.projectA,
  );
  assert.equal(foreignProjectVersion.length, 2);
  assert.equal(contextB.projectId, fixtures.projectB);
}

async function cleanupFixtures(client: PrismaClient, prefix: string): Promise<void> {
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

test("database rejection normalization is fail-closed and safe", () => {
  assert.equal(
    classifyDatabaseError({ code: "P2010", meta: { code: "23503", message: "sensitive" } }),
    "POSTGRES_23503",
  );
  assert.equal(
    classifyDatabaseError({ code: "P2010", meta: { code: "23514", message: "sensitive" } }),
    "POSTGRES_23514",
  );
  assert.equal(
    classifyDatabaseError({ code: "P2010", meta: { code: "42P01", message: "sensitive" } }),
    "DATABASE_MIGRATION_MISSING",
  );
  assert.equal(
    classifyDatabaseError({ code: "P2010", meta: { code: "42601", message: "sensitive" } }),
    "DATABASE_SQL_SYNTAX",
  );
  assert.equal(
    classifyDatabaseError({ code: "P2010", meta: { code: "23505", message: "sensitive" } }),
    "DATABASE_UNEXPECTED",
  );
  assert.equal(classifyDatabaseError({ code: "P1001" }), "DATABASE_CONNECTION_FAILED");
  assert.equal(classifyDatabaseError({ code: "P2003" }), "PRISMA_P2003");
  assert.equal(classifyDatabaseError({ code: "P2004" }), "PRISMA_P2004");
  assert.equal(classifyDatabaseError({ code: "P2014" }), "PRISMA_P2014");
  assert.equal(classifyDatabaseError(new Error("sensitive")), "DATABASE_UNEXPECTED");

  const safeError = new SafeDatabaseError("POSTGRES_23503");
  assert.equal(safeError.message, DATABASE_OPERATION_ERROR_MESSAGE);
  assert.equal(safeError.message.includes("sensitive"), false);
});

test("unsafe opt-in database targets produce a fixed configuration error", () => {
  const invalidValues: readonly (string | undefined)[] = [
    undefined,
    "not-a-url",
    "mysql://127.0.0.1/awop_test",
    "postgresql://example.invalid/awop_test",
    "postgresql://127.0.0.1/other",
  ];

  for (const value of invalidValues) {
    const error = createConfigurationError(value);
    assert.ok(error instanceof SafeConfigurationError);
    assert.equal(error.code, DATABASE_CONFIGURATION_ERROR_CODE);
    assert.equal(error.message, DATABASE_CONFIGURATION_ERROR_MESSAGE);
  }

  assert.equal(createConfigurationError("postgresql://127.0.0.1/awop_test"), undefined);
});

before(async () => {
  if (configurationError !== undefined) {
    throw configurationError;
  }
  if (!databaseIntegrationAvailable || testDatabaseUrl === undefined) return;
  prisma = new PrismaClient({
    datasources: { db: { url: testDatabaseUrl } },
  });
  try {
    await prisma.$connect();
  } catch {
    throw new SafeDatabaseError("DATABASE_CONNECTION_FAILED");
  }
});

after(async () => {
  try {
    await prisma?.$disconnect();
  } catch {
    throw new SafeDatabaseError("DATABASE_CONNECTION_FAILED");
  }
});

test(
  "C0 migration and C1 validators enforce Project-scoped Map integrity",
  { skip: !integrationOptIn },
  async () => {
    const fixtures = createFixtures();
    try {
      await insertBaseFixtures(database(), fixtures);
      assertDomainInputsBeforePersistence(fixtures);
      await insertMapFixtures(database(), fixtures);
      await assertMigrationAndVersionZero(database(), fixtures);
      await assertPersistedMapGraph(database(), fixtures);
      await assertNegativeCases(database(), fixtures);
    } finally {
      await cleanupFixtures(database(), fixtures.prefix);
    }
  },
);
