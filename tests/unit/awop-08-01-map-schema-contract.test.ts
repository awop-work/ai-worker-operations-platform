import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

function findRepositoryRoot(startDirectory: string): string {
  let candidate = resolve(startDirectory);
  while (true) {
    if (
      existsSync(join(candidate, "package.json")) &&
      existsSync(join(candidate, "requirements"))
    ) {
      return candidate;
    }

    const parent = dirname(candidate);
    if (parent === candidate) break;
    candidate = parent;
  }

  throw new Error("unable to determine the repository root");
}

function modelBlock(schema: string, modelName: string): string {
  const start = schema.indexOf(`model ${modelName} {`);
  assert.notEqual(start, -1, `missing Prisma model ${modelName}`);
  const end = schema.indexOf("\n}\n", start);
  assert.notEqual(end, -1, `unterminated Prisma model ${modelName}`);
  return schema.slice(start, end + 2);
}

function readPrismaSources(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true })
    .sort((left, right) => (left.name < right.name ? -1 : left.name > right.name ? 1 : 0))
    .flatMap((entry) => {
      const entryPath = join(directory, entry.name);
      if (entry.isDirectory()) {
        return readPrismaSources(entryPath);
      }
      return entry.isFile() && entry.name.endsWith(".prisma")
        ? [readFileSync(entryPath, "utf8")]
        : [];
    });
}

const testDirectory = dirname(fileURLToPath(import.meta.url));
const projectRoot = findRepositoryRoot(testDirectory);
const schema = readPrismaSources(join(projectRoot, "prisma")).join("\n");
const migration = readFileSync(
  join(
    projectRoot,
    "prisma",
    "migrations",
    "00000000000003_awop_08_01_map_schema",
    "migration.sql",
  ),
  "utf8",
);
const identityMigration = readFileSync(
  join(
    projectRoot,
    "prisma",
    "migrations",
    "00000000000019_awop_08_04_map_node_identity_integrity",
    "migration.sql",
  ),
  "utf8",
);

test("Map Version 0 is a Project-owned root and MapVersion stays Repository-bound", () => {
  const root = modelBlock(schema, "MapRoot");
  const mapVersion = modelBlock(schema, "MapVersion");

  assert.match(root, /projectId\s+String\s+@map\("project_id"\)/);
  assert.match(root, /versionNumber\s+Int\s+@default\(0\)\s+@map\("version_number"\)/);
  assert.match(root, /status\s+String\s+@default\("CURRENT"\)/);
  assert.match(root, /project\s+Project\s+@relation\("ProjectMapRoots"/);
  assert.match(root, /@@unique\(\[projectId\]\)/);
  assert.doesNotMatch(root, /repositoryId|baseCommitSha|sourceDigest/);

  assert.match(mapVersion, /repositoryId\s+String\s+@map\("repository_id"\)/);
  assert.match(mapVersion, /baseCommitSha\s+String\s+@map\("base_commit_sha"\)/);
  assert.match(mapVersion, /sourceDigest\s+String\s+@map\("source_digest"\)/);
  assert.match(
    mapVersion,
    /repository\s+Repository\s+@relation\("RepositoryMapVersions",\s+fields:\s+\[projectId, repositoryId\]/s,
  );
  assert.doesNotMatch(mapVersion, /repositoryId\s+String\?/);
  assert.doesNotMatch(mapVersion, /baseCommitSha\s+String\?/);
  assert.doesNotMatch(mapVersion, /sourceDigest\s+String\?/);
});

test("Map records preserve canonical Node identity, version membership, and Task many-to-many links", () => {
  const project = modelBlock(schema, "Project");
  const repository = modelBlock(schema, "Repository");
  const task = modelBlock(schema, "Task");
  const node = modelBlock(schema, "MapNode");
  const versionNode = modelBlock(schema, "MapVersionNode");
  const changeSet = modelBlock(schema, "MapChangeSet");
  const impact = modelBlock(schema, "TaskImpact");

  assert.match(project, /mapNodes\s+MapNode\[\]/);
  assert.match(project, /mapVersionNodes\s+MapVersionNode\[\]/);
  assert.match(task, /mapChangeSets\s+MapChangeSet\[\]/);
  assert.match(task, /taskImpacts\s+TaskImpact\[\]/);

  for (const field of ["projectId", "repositoryId", "mapKind", "nodeKind", "identityKey"]) {
    assert.match(node, new RegExp(`${field}\\s+`), `MapNode must retain ${field}`);
  }
  assert.match(
    node,
    /repository\s+Repository\?\s+@relation\("RepositoryMapNodes",\s+fields:\s+\[projectId, repositoryId\],\s+references:\s+\[projectId, repositoryId\]/s,
  );
  assert.match(repository, /mapNodes\s+MapNode\[\]\s+@relation\("RepositoryMapNodes"\)/);
  assert.match(node, /@@unique\(\[projectId, repositoryId, mapKind, identityKey\]\)/);
  assert.match(node, /versionSnapshots\s+MapVersionNode\[\]/);

  for (const field of ["mapVersionId", "mapNodeId", "status", "parentNodeId", "mergeTargetNodeId"]) {
    assert.match(versionNode, new RegExp(`${field}\\s+`), `MapVersionNode must retain ${field}`);
  }
  assert.match(versionNode, /@@unique\(\[projectId, mapVersionId, mapNodeId\]\)/);
  assert.match(
    versionNode,
    /parent\s+MapVersionNode\?\s+@relation\("MapVersionNodeParent",\s+fields:\s+\[projectId, mapVersionId, parentNodeId\]/s,
  );
  assert.match(
    versionNode,
    /mergeTarget\s+MapVersionNode\?\s+@relation\("MapVersionNodeMergeTarget",\s+fields:\s+\[projectId, mapVersionId, mergeTargetNodeId\]/s,
  );

  assert.match(changeSet, /baseMapVersionId\s+String/);
  assert.match(changeSet, /taskId\s+String/);
  assert.match(changeSet, /proposal\s+Json/);
  assert.match(changeSet, /baseMapVersion\s+MapVersion\s+@relation\("MapChangeSets",\s+fields:\s+\[projectId, baseMapVersionId\]/s);
  assert.match(changeSet, /task\s+Task\s+@relation\("TaskMapChangeSets",\s+fields:\s+\[projectId, taskId\]/s);

  assert.match(impact, /taskId\s+String/);
  assert.match(impact, /mapNodeId\s+String/);
  assert.match(impact, /accessMode\s+String/);
  assert.match(impact, /phase\s+String/);
  assert.match(impact, /versionNode\s+MapVersionNode\s+@relation\("TaskImpactVersionNode",\s+fields:\s+\[projectId, mapVersionId, mapNodeId\]/s);
});

test("MapNode identity migration backfills safely and enforces Repository/Impact boundaries", () => {
  assert.match(
    identityMigration,
    /map_nodes_project_id_repository_id_map_kind_identity_key_key[\s\S]*?WHERE "repository_id" IS NOT NULL/,
  );
  assert.match(
    identityMigration,
    /CREATE UNIQUE INDEX "map_nodes_project_id_map_kind_identity_key_null_repository_key"[\s\S]*?WHERE "repository_id" IS NULL/,
  );
  assert.match(
    identityMigration,
    /ADD CONSTRAINT "map_nodes_project_id_repository_id_fkey"[\s\S]*?FOREIGN KEY \("project_id", "repository_id"\)[\s\S]*?REFERENCES "repositories"\("project_id", "repository_id"\)/,
  );
  assert.match(
    identityMigration,
    /ADD CONSTRAINT "map_nodes_repository_scope_check"[\s\S]*?REPOSITORY_CODE_GRAPH[\s\S]*?IMPACT/,
  );
  assert.match(identityMigration, /unreferenced_code_graph/);
  assert.match(identityMigration, /ambiguous_code_graph/);
  assert.match(identityMigration, /No legacy rows were backfilled/);
  assert.match(identityMigration, /resolved_code_graph/);
});

test("Map references are relational, Project-scoped, and non-cascading", () => {
  const edge = modelBlock(schema, "MapEdge");
  const impact = modelBlock(schema, "TaskImpact");
  const evidence = modelBlock(schema, "Evidence");

  assert.match(
    edge,
    /evidence\s+Evidence\?\s+@relation\("MapEdgeEvidence",\s+fields:\s+\[projectId, evidenceId\],\s+references:\s+\[projectId, evidenceId\]/s,
  );
  assert.match(
    impact,
    /evidence\s+Evidence\?\s+@relation\("TaskImpactEvidence",\s+fields:\s+\[projectId, evidenceId\],\s+references:\s+\[projectId, evidenceId\]/s,
  );
  assert.match(evidence, /mapEdges\s+MapEdge\[\]/);
  assert.match(evidence, /taskImpacts\s+TaskImpact\[\]/);
  assert.doesNotMatch(edge, /evidenceIds|evidenceRefs/);
  assert.doesNotMatch(impact, /evidenceIds|evidenceRefs/);

  assert.match(
    migration,
    /ALTER TABLE "map_edges" ADD CONSTRAINT "map_edges_project_id_evidence_id_fkey" FOREIGN KEY \("project_id", "evidence_id"\)/,
  );
  assert.match(
    migration,
    /ALTER TABLE "task_impacts" ADD CONSTRAINT "task_impacts_project_id_evidence_id_fkey" FOREIGN KEY \("project_id", "evidence_id"\)/,
  );
  assert.match(
    migration,
    /ALTER TABLE "map_edges" ADD CONSTRAINT "map_edges_project_id_map_version_id_source_node_id_fkey" FOREIGN KEY \("project_id", "map_version_id", "source_node_id"\)/,
  );
  assert.match(
    migration,
    /ALTER TABLE "map_edges" ADD CONSTRAINT "map_edges_project_id_map_version_id_target_node_id_fkey" FOREIGN KEY \("project_id", "map_version_id", "target_node_id"\)/,
  );
  assert.match(
    migration,
    /ALTER TABLE "task_impacts" ADD CONSTRAINT "task_impacts_project_id_map_version_id_map_node_id_fkey" FOREIGN KEY \("project_id", "map_version_id", "map_node_id"\)/,
  );
  assert.doesNotMatch(migration, /ON DELETE CASCADE/);
});

test("Map state and Version 0 invariants are database-enforced", () => {
  assert.match(migration, /CREATE TABLE "map_roots"/);
  assert.match(migration, /CREATE TABLE "map_nodes"/);
  assert.match(migration, /CREATE TABLE "map_version_nodes"/);
  assert.match(migration, /CREATE TABLE "map_edges"/);
  assert.match(migration, /CREATE TABLE "map_change_sets"/);
  assert.match(migration, /CREATE TABLE "task_impacts"/);

  assert.match(migration, /CONSTRAINT "map_roots_version_zero" CHECK \("version_number" = 0\)/);
  assert.match(migration, /CONSTRAINT "map_roots_status_check" CHECK \("status" = 'CURRENT'\)/);
  assert.match(migration, /CONSTRAINT "map_version_nodes_status_check" CHECK \("status" IN \('PROPOSED', 'ACTIVE', 'RETIRED', 'MERGED'\)\)/);
  assert.match(migration, /CONSTRAINT "map_version_nodes_merged_target_required" CHECK \("status" <> 'MERGED' OR "merge_target_node_id" IS NOT NULL\)/);
  assert.match(migration, /CONSTRAINT "task_impacts_access_mode_check" CHECK \("access_mode" IN \('READ', 'WRITE'\)\)/);
  assert.match(migration, /CONSTRAINT "task_impacts_phase_check" CHECK \("phase" IN \('PLANNED', 'VERIFIED', 'BASELINE'\)\)/);
});
