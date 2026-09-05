import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
} from "node:fs";
import { dirname, join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { before, test } from "node:test";
import { PrismaClient } from "@prisma/client";

const mapMigration18Name =
  "00000000000018_awop_08_04_repository_scoped_map_nodes";
const mapMigration19Name =
  "00000000000019_awop_08_04_map_node_identity_integrity";
const oldIdentityIndexName =
  "map_nodes_project_id_repository_id_map_kind_identity_key_key";
const repositoryIndependentIndexName =
  "map_nodes_project_id_map_kind_identity_key_null_repository_key";
const integrationOptIn = process.env.RUN_DATABASE_INTEGRATION === "1";
const testDatabaseUrl = process.env.TEST_DATABASE_URL?.trim();
const localHosts = new Set(["localhost", "127.0.0.1", "::1"]);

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

const projectRoot = findRepositoryRoot(dirname(fileURLToPath(import.meta.url)));
const migrationsRoot = join(projectRoot, "prisma", "migrations");
const migration19Path = join(migrationsRoot, mapMigration19Name);

function isDedicatedTestDatabaseUrl(value: string | undefined): value is string {
  if (value === undefined || value.length === 0) return false;

  try {
    const parsed = new URL(value);
    const hostname = parsed.hostname.replace(/^\[|\]$/gu, "");
    const databaseName = decodeURIComponent(parsed.pathname.slice(1));
    return (
      ["postgres:", "postgresql:"].includes(parsed.protocol) &&
      localHosts.has(hostname) &&
      databaseName === "awop_test"
    );
  } catch {
    return false;
  }
}

const configurationError =
  integrationOptIn && !isDedicatedTestDatabaseUrl(testDatabaseUrl)
    ? new Error("TEST_DATABASE_URL must target local awop_test PostgreSQL.")
    : undefined;

function prismaCommand(): string {
  return join(
    projectRoot,
    "node_modules",
    ".bin",
    process.platform === "win32" ? "prisma.cmd" : "prisma",
  );
}

function databaseUrlForSchema(schema: string): string {
  assert.ok(testDatabaseUrl);
  const url = new URL(testDatabaseUrl);
  url.searchParams.set("schema", schema);
  return url.toString();
}

function publicDatabaseUrl(): string {
  assert.ok(testDatabaseUrl);
  const url = new URL(testDatabaseUrl);
  url.searchParams.set("schema", "public");
  return url.toString();
}

function quoteSchema(schema: string): string {
  assert.match(schema, /^[a-z][a-z0-9_]{0,62}$/u);
  return `"${schema}"`;
}

let sequence = 0;

function nextId(kind: string): string {
  sequence += 1;
  return `awop-08-04-r24-${process.pid}-${sequence}-${kind}`;
}

function nextSchemaName(): string {
  sequence += 1;
  return `awop_08_04_r24_${process.pid}_${sequence}`;
}

function nextGithubId(): bigint {
  sequence += 1;
  return BigInt(Date.now()) * 1_000_000n + BigInt(process.pid) * 1_000n + BigInt(sequence);
}

function runMigrations(prismaRoot: string, databaseUrl: string): void {
  execFileSync(
    prismaCommand(),
    ["migrate", "deploy", `--schema=${prismaRoot}`],
    {
      cwd: projectRoot,
      env: { ...process.env, DATABASE_URL: databaseUrl },
      stdio: "ignore",
    },
  );
}

function copyPrismaProject(includeMigration19: boolean): {
  temporaryRoot: string;
  prismaRoot: string;
} {
  const temporaryRoot = mkdtempSync(join(tmpdir(), "awop-08-04-r24-"));
  const prismaRoot = join(temporaryRoot, "prisma");
  const migrationTarget = join(prismaRoot, "migrations");
  mkdirSync(prismaRoot, { recursive: true });
  mkdirSync(migrationTarget, { recursive: true });
  cpSync(
    join(projectRoot, "prisma", "schema.prisma"),
    join(prismaRoot, "schema.prisma"),
  );
  cpSync(
    join(projectRoot, "prisma", "models"),
    join(prismaRoot, "models"),
    { recursive: true },
  );
  cpSync(
    join(migrationsRoot, "migration_lock.toml"),
    join(migrationTarget, "migration_lock.toml"),
  );

  for (const entry of readdirSync(migrationsRoot, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    if (!includeMigration19 && entry.name === mapMigration19Name) continue;
    cpSync(
      join(migrationsRoot, entry.name),
      join(migrationTarget, entry.name),
      { recursive: true },
    );
  }

  return { temporaryRoot, prismaRoot };
}

type DatabaseRow = Record<string, unknown>;

async function execute(
  client: PrismaClient,
  statement: string,
  ...values: unknown[]
): Promise<number> {
  return client.$executeRawUnsafe(statement, ...values);
}

async function query<T extends DatabaseRow = DatabaseRow>(
  client: PrismaClient,
  statement: string,
  ...values: unknown[]
): Promise<T[]> {
  return client.$queryRawUnsafe<T[]>(statement, ...values);
}

function databaseErrorCode(error: unknown): string | undefined {
  if (typeof error !== "object" || error === null) return undefined;
  const value = error as {
    code?: unknown;
    meta?: { code?: unknown };
  };
  if (typeof value.meta?.code === "string") return value.meta.code;
  return typeof value.code === "string" ? value.code : undefined;
}

async function expectDatabaseRejection(
  expectedCodes: readonly string[],
  operation: () => Promise<unknown>,
): Promise<void> {
  try {
    await operation();
  } catch (error: unknown) {
    const code = databaseErrorCode(error);
    assert.ok(code !== undefined, "database rejection must expose a safe code");
    assert.ok(
      expectedCodes.includes(code),
      `unexpected database rejection code: ${code}`,
    );
    return;
  }

  assert.fail("expected a database constraint rejection");
}

type SchemaFixture = Readonly<{
  schema: string;
  client: PrismaClient;
  prismaRoot: string;
  temporaryRoot: string;
}>;

async function createSchemaFixture(
  includeMigration19: boolean,
): Promise<SchemaFixture> {
  const schema = nextSchemaName();
  const { temporaryRoot, prismaRoot } = copyPrismaProject(includeMigration19);
  const admin = new PrismaClient({
    datasources: { db: { url: publicDatabaseUrl() } },
  });
  try {
    await admin.$connect();
    await execute(admin, `CREATE SCHEMA ${quoteSchema(schema)}`);
    await admin.$disconnect();
    runMigrations(prismaRoot, databaseUrlForSchema(schema));

    const client = new PrismaClient({
      datasources: { db: { url: databaseUrlForSchema(schema) } },
    });
    await client.$connect();
    return { schema, client, prismaRoot, temporaryRoot };
  } catch (error: unknown) {
    try {
      await admin.$disconnect();
    } catch {
      // Preserve the setup failure; cleanup is retried by the integration gate.
    }
    const cleanupClient = new PrismaClient({
      datasources: { db: { url: publicDatabaseUrl() } },
    });
    try {
      await cleanupClient.$connect();
      await execute(cleanupClient, `DROP SCHEMA IF EXISTS ${quoteSchema(schema)} CASCADE`);
    } catch {
      // Preserve the setup failure; the dedicated database can be reset by the gate.
    } finally {
      await cleanupClient.$disconnect().catch(() => undefined);
    }
    rmSync(temporaryRoot, { recursive: true, force: true });
    throw error;
  }
}

async function dropSchemaFixture(fixture: SchemaFixture): Promise<void> {
  await fixture.client.$disconnect();
  const admin = new PrismaClient({
    datasources: { db: { url: publicDatabaseUrl() } },
  });
  try {
    await admin.$connect();
    await execute(admin, `DROP SCHEMA ${quoteSchema(fixture.schema)} CASCADE`);
  } finally {
    await admin.$disconnect();
    rmSync(fixture.temporaryRoot, { recursive: true, force: true });
  }
}

async function insertUserAndProject(
  client: PrismaClient,
): Promise<{ userId: string; projectId: string }> {
  const userId = nextId("user");
  const projectId = nextId("project");
  await execute(
    client,
    `
      INSERT INTO "users" ("user_id", "github_numeric_id", "github_account_name", "updated_at")
      VALUES ($1, $2, $3, CURRENT_TIMESTAMP)
    `,
    userId,
    nextGithubId(),
    userId,
  );
  await execute(
    client,
    `
      INSERT INTO "projects" ("project_id", "name", "created_by_user_id", "updated_at")
      VALUES ($1, $2, $3, CURRENT_TIMESTAMP)
    `,
    projectId,
    projectId,
    userId,
  );
  return { userId, projectId };
}

async function insertRepository(
  client: PrismaClient,
  repositoryId: string,
  projectId: string,
  userId: string,
): Promise<void> {
  await execute(
    client,
    `
      INSERT INTO "repositories" (
        "repository_id",
        "project_id",
        "normalized_identifier",
        "base_branch",
        "status",
        "created_by_user_id",
        "updated_at"
      )
      VALUES ($1, $2, $3, 'main', 'ACTIVE', $4, CURRENT_TIMESTAMP)
    `,
    repositoryId,
    projectId,
    `r24/${repositoryId}`,
    userId,
  );
}

async function insertMapVersion(
  client: PrismaClient,
  mapVersionId: string,
  projectId: string,
  repositoryId: string,
  versionNumber: number,
): Promise<void> {
  await execute(
    client,
    `
      INSERT INTO "map_versions" (
        "map_version_id",
        "project_id",
        "repository_id",
        "version_number",
        "map_kind",
        "base_commit_sha",
        "source_digest",
        "status",
        "restore_generation",
        "updated_at"
      )
      VALUES ($1, $2, $3, $4, 'REPOSITORY_CODE_GRAPH', $5, $6, 'CURRENT', 0, CURRENT_TIMESTAMP)
    `,
    mapVersionId,
    projectId,
    repositoryId,
    versionNumber,
    `commit-${repositoryId}`,
    `sha256:${mapVersionId}`,
  );
}

async function insertMapNode(
  client: PrismaClient,
  mapNodeId: string,
  projectId: string,
  repositoryId: string | null,
  mapKind: "REPOSITORY_CODE_GRAPH" | "IMPACT",
  identityKey: string,
): Promise<void> {
  await execute(
    client,
    `
      INSERT INTO "map_nodes" (
        "map_node_id",
        "project_id",
        "repository_id",
        "map_kind",
        "node_kind",
        "identity_key"
      )
      VALUES ($1, $2, $3, $4, 'FILE', $5)
    `,
    mapNodeId,
    projectId,
    repositoryId,
    mapKind,
    identityKey,
  );
}

async function insertMapVersionNode(
  client: PrismaClient,
  mapVersionNodeId: string,
  projectId: string,
  mapVersionId: string,
  mapNodeId: string,
): Promise<void> {
  await execute(
    client,
    `
      INSERT INTO "map_version_nodes" (
        "map_version_node_id",
        "project_id",
        "map_version_id",
        "map_node_id",
        "status"
      )
      VALUES ($1, $2, $3, $4, 'ACTIVE')
    `,
    mapVersionNodeId,
    projectId,
    mapVersionId,
    mapNodeId,
  );
}

type LegacyFixture = Readonly<{
  projectId: string;
  repositoryAId: string;
  repositoryBId: string;
  mapVersionAId: string;
  mapVersionBId: string;
  resolvableAId: string;
  resolvableBId: string;
  impactId: string;
}>;

async function seedResolvableLegacyRows(client: PrismaClient): Promise<LegacyFixture> {
  const { userId, projectId } = await insertUserAndProject(client);
  const repositoryAId = nextId("repository-a");
  const repositoryBId = nextId("repository-b");
  await insertRepository(client, repositoryAId, projectId, userId);
  await insertRepository(client, repositoryBId, projectId, userId);

  const mapVersionAId = nextId("map-version-a");
  const mapVersionBId = nextId("map-version-b");
  await insertMapVersion(client, mapVersionAId, projectId, repositoryAId, 1);
  await insertMapVersion(client, mapVersionBId, projectId, repositoryBId, 1);

  const resolvableAId = nextId("map-node-a");
  const resolvableBId = nextId("map-node-b");
  const impactId = nextId("impact-node");
  await insertMapNode(client, resolvableAId, projectId, null, "REPOSITORY_CODE_GRAPH", "file:src/index.ts");
  await insertMapNode(client, resolvableBId, projectId, null, "REPOSITORY_CODE_GRAPH", "file:src/index.ts");
  await insertMapNode(client, impactId, projectId, null, "IMPACT", "feature:checkout");
  await insertMapVersionNode(client, nextId("map-version-node-a"), projectId, mapVersionAId, resolvableAId);
  await insertMapVersionNode(client, nextId("map-version-node-b"), projectId, mapVersionBId, resolvableBId);

  return {
    projectId,
    repositoryAId,
    repositoryBId,
    mapVersionAId,
    mapVersionBId,
    resolvableAId,
    resolvableBId,
    impactId,
  };
}

type FailureFixture = LegacyFixture & Readonly<{
  ambiguousId: string;
  unreferencedId: string;
}>;

async function seedUnresolvableLegacyRows(client: PrismaClient): Promise<FailureFixture> {
  const fixture = await seedResolvableLegacyRows(client);
  const ambiguousId = nextId("ambiguous-node");
  const unreferencedId = nextId("unreferenced-node");
  await insertMapNode(client, ambiguousId, fixture.projectId, null, "REPOSITORY_CODE_GRAPH", "file:src/ambiguous.ts");
  await insertMapNode(client, unreferencedId, fixture.projectId, null, "REPOSITORY_CODE_GRAPH", "file:src/unreferenced.ts");
  await insertMapVersionNode(client, nextId("ambiguous-version-node-a"), fixture.projectId, fixture.mapVersionAId, ambiguousId);
  await insertMapVersionNode(client, nextId("ambiguous-version-node-b"), fixture.projectId, fixture.mapVersionBId, ambiguousId);
  return { ...fixture, ambiguousId, unreferencedId };
}

async function addMigration19(prismaRoot: string): Promise<void> {
  cpSync(migration19Path, join(prismaRoot, "migrations", mapMigration19Name), {
    recursive: true,
  });
}

async function assertMigrationApplied(
  client: PrismaClient,
  migrationName: string,
): Promise<void> {
  const rows = await query<{ migration_name: string }>(
    client,
    `
      SELECT migration_name
      FROM "_prisma_migrations"
      WHERE migration_name = $1
        AND finished_at IS NOT NULL
        AND rolled_back_at IS NULL
    `,
    migrationName,
  );
  assert.deepEqual(rows.map((row) => row.migration_name), [migrationName]);
}

before(async () => {
  if (configurationError !== undefined) {
    throw configurationError;
  }
});

test("Migration 18 remains unchanged while R24 is forward-only", () => {
  const migration18 = readFileSync(
    join(migrationsRoot, mapMigration18Name, "migration.sql"),
    "utf8",
  );
  const migration19 = readFileSync(join(migration19Path, "migration.sql"), "utf8");
  assert.match(migration18, /ADD COLUMN "repository_id" TEXT/);
  assert.doesNotMatch(migration18, /map_nodes_repository_scope_check/);
  assert.match(migration19, /AWOP-08-04-R24/);
  assert.match(
    migration19,
    new RegExp(`DROP INDEX "${oldIdentityIndexName}"`, "u"),
  );
});

test(
  "R24 backfills uniquely resolvable legacy Code Graph nodes",
  { skip: !integrationOptIn },
  async () => {
    const fixture = await createSchemaFixture(false);
    try {
      const legacy = await seedResolvableLegacyRows(fixture.client);
      await addMigration19(fixture.prismaRoot);
      runMigrations(fixture.prismaRoot, databaseUrlForSchema(fixture.schema));
      await assertMigrationApplied(fixture.client, mapMigration19Name);

      const rows = await query<{
        map_node_id: string;
        repository_id: string | null;
        map_kind: string;
      }>(
        fixture.client,
        `
          SELECT map_node_id, repository_id, map_kind
          FROM "map_nodes"
          WHERE project_id = $1
          ORDER BY map_node_id
        `,
        legacy.projectId,
      );
      const rowsById = new Map(rows.map((row) => [row.map_node_id, row]));
      assert.equal(rowsById.get(legacy.impactId)?.repository_id, null);
      assert.equal(rowsById.get(legacy.impactId)?.map_kind, "IMPACT");
      assert.equal(rowsById.get(legacy.resolvableAId)?.repository_id, legacy.repositoryAId);
      assert.equal(rowsById.get(legacy.resolvableAId)?.map_kind, "REPOSITORY_CODE_GRAPH");
      assert.equal(rowsById.get(legacy.resolvableBId)?.repository_id, legacy.repositoryBId);
      assert.equal(rowsById.get(legacy.resolvableBId)?.map_kind, "REPOSITORY_CODE_GRAPH");
    } finally {
      await dropSchemaFixture(fixture);
    }
  },
);

test(
  "R24 rejects ambiguous or unreferenced legacy rows without partial backfill",
  { skip: !integrationOptIn },
  async () => {
    const fixture = await createSchemaFixture(false);
    try {
      const legacy = await seedUnresolvableLegacyRows(fixture.client);
      await addMigration19(fixture.prismaRoot);
      assert.throws(() => {
        runMigrations(fixture.prismaRoot, databaseUrlForSchema(fixture.schema));
      });

      const rows = await query<{
        map_node_id: string;
        repository_id: string | null;
      }>(
        fixture.client,
        `
          SELECT map_node_id, repository_id
          FROM "map_nodes"
          WHERE project_id = $1
          ORDER BY map_node_id
        `,
        legacy.projectId,
      );
      assert.ok(rows.every((row) => row.repository_id === null));
      assert.deepEqual(
        rows.map((row) => row.map_node_id),
        [legacy.ambiguousId, legacy.impactId, legacy.resolvableAId, legacy.resolvableBId, legacy.unreferencedId].sort(),
      );

      const oldIndexRows = await query<{ indexname: string }>(
        fixture.client,
        `
          SELECT indexname
          FROM pg_indexes
          WHERE schemaname = current_schema()
            AND tablename = 'map_nodes'
            AND indexname = $1
        `,
        oldIdentityIndexName,
      );
      assert.deepEqual(oldIndexRows.map((row) => row.indexname), [oldIdentityIndexName]);
      const appliedRows = await query<{ migration_name: string }>(
        fixture.client,
        `
          SELECT migration_name
          FROM "_prisma_migrations"
          WHERE migration_name = $1
            AND finished_at IS NOT NULL
        `,
        mapMigration19Name,
      );
      assert.deepEqual(appliedRows, []);
    } finally {
      await dropSchemaFixture(fixture);
    }
  },
);

test(
  "R24 enforces MapNode foreign keys, MapKind scope, and NULL identity uniqueness",
  { skip: !integrationOptIn },
  async () => {
    const fixture = await createSchemaFixture(true);
    try {
      await assertMigrationApplied(fixture.client, mapMigration19Name);
      const { userId, projectId } = await insertUserAndProject(fixture.client);
      const foreignProjectId = nextId("foreign-project");
      await execute(
        fixture.client,
        `
          INSERT INTO "projects" ("project_id", "name", "created_by_user_id", "updated_at")
          VALUES ($1, $2, $3, CURRENT_TIMESTAMP)
        `,
        foreignProjectId,
        foreignProjectId,
        userId,
      );
      const repositoryAId = nextId("repository-a");
      const repositoryBId = nextId("repository-b");
      await insertRepository(fixture.client, repositoryAId, projectId, userId);
      await insertRepository(fixture.client, repositoryBId, foreignProjectId, userId);

      await insertMapNode(
        fixture.client,
        nextId("valid-rcg-a"),
        projectId,
        repositoryAId,
        "REPOSITORY_CODE_GRAPH",
        "file:src/index.ts",
      );
      await insertMapNode(
        fixture.client,
        nextId("valid-rcg-b"),
        projectId,
        null,
        "IMPACT",
        "feature:checkout",
      );

      await expectDatabaseRejection(["23505", "P2010"], () =>
        insertMapNode(
          fixture.client,
          nextId("duplicate-rcg"),
          projectId,
          repositoryAId,
          "REPOSITORY_CODE_GRAPH",
          "file:src/index.ts",
        ),
      );
      await expectDatabaseRejection(["23505", "P2010"], () =>
        insertMapNode(
          fixture.client,
          nextId("duplicate-impact"),
          projectId,
          null,
          "IMPACT",
          "feature:checkout",
        ),
      );
      await expectDatabaseRejection(["23514", "P2010"], () =>
        insertMapNode(
          fixture.client,
          nextId("null-rcg"),
          projectId,
          null,
          "REPOSITORY_CODE_GRAPH",
          "file:src/null.ts",
        ),
      );
      await expectDatabaseRejection(["23514", "P2010"], () =>
        insertMapNode(
          fixture.client,
          nextId("repository-impact"),
          projectId,
          repositoryAId,
          "IMPACT",
          "feature:repository",
        ),
      );
      await expectDatabaseRejection(["23503", "P2010"], () =>
        insertMapNode(
          fixture.client,
          nextId("foreign-repository"),
          projectId,
          repositoryBId,
          "REPOSITORY_CODE_GRAPH",
          "file:src/foreign.ts",
        ),
      );
      await expectDatabaseRejection(["23514", "P2010"], () =>
        execute(
          fixture.client,
          `
            INSERT INTO "map_nodes" (
              "map_node_id", "project_id", "map_kind", "node_kind", "identity_key"
            ) VALUES ($1, $2, 'UNKNOWN', 'FILE', 'file:src/unknown.ts')
          `,
          nextId("unknown-kind"),
          projectId,
        ),
      );

      const indexes = await query<{ indexname: string; indexdef: string }>(
        fixture.client,
        `
          SELECT indexname, indexdef
          FROM pg_indexes
          WHERE schemaname = current_schema()
            AND tablename = 'map_nodes'
            AND indexname IN ($1, $2)
          ORDER BY indexname
        `,
        oldIdentityIndexName,
        repositoryIndependentIndexName,
      );
      assert.equal(indexes.length, 2);
      assert.match(
        indexes.find((row) => row.indexname === oldIdentityIndexName)?.indexdef ?? "",
        /repository_id IS NOT NULL/u,
      );
      assert.match(
        indexes.find((row) => row.indexname === repositoryIndependentIndexName)?.indexdef ?? "",
        /repository_id IS NULL/u,
      );

      const constraints = await query<{ conname: string }>(
        fixture.client,
        `
          SELECT conname
          FROM pg_constraint
          WHERE conrelid = to_regclass(current_schema() || '.map_nodes')
            AND conname IN ('map_nodes_project_id_repository_id_fkey', 'map_nodes_repository_scope_check', 'map_nodes_kind_check')
          ORDER BY conname
        `,
      );
      assert.deepEqual(constraints.map((row) => row.conname), [
        "map_nodes_kind_check",
        "map_nodes_project_id_repository_id_fkey",
        "map_nodes_repository_scope_check",
      ]);
    } finally {
      await dropSchemaFixture(fixture);
    }
  },
);
