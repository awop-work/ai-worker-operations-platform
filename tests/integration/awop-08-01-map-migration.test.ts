import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { PrismaClient, type Prisma } from "@prisma/client";

type DatabaseClient = PrismaClient | Prisma.TransactionClient;
type QueryRow = Record<string, unknown>;

const integrationOptIn = process.env.RUN_DATABASE_INTEGRATION === "1";
const testDatabaseUrl = process.env.TEST_DATABASE_URL?.trim();
const localHosts = new Set(["localhost", "127.0.0.1", "::1"]);
const mapMigrationName = "00000000000003_awop_08_01_map_schema";
const DATABASE_CONFIGURATION_ERROR_CODE =
  "AWOP_08_01_C0_DATABASE_CONFIGURATION_INVALID" as const;
const DATABASE_CONFIGURATION_ERROR_MESSAGE =
  "C0 database configuration is invalid.";
const DATABASE_OPERATION_ERROR_MESSAGE = "C0 database operation failed.";

type DatabaseConstraintErrorCode =
  | "POSTGRES_23503"
  | "POSTGRES_23505"
  | "POSTGRES_23514"
  | "PRISMA_P2002"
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

function isDedicatedTestDatabaseUrl(
  value: string | undefined,
): value is string {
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

function createConfigurationError(
  value: string | undefined,
): SafeConfigurationError | undefined {
  return isDedicatedTestDatabaseUrl(value) ? undefined : new SafeConfigurationError();
}

const configurationError = integrationOptIn
  ? createConfigurationError(testDatabaseUrl)
  : undefined;
const databaseIntegrationAvailable =
  integrationOptIn && configurationError === undefined;

function readProperty(value: unknown, property: string): unknown {
  if (typeof value !== "object" || value === null) return undefined;

  try {
    return Reflect.get(value, property);
  } catch {
    return undefined;
  }
}

function readStringProperty(
  value: unknown,
  property: string,
): string | undefined {
  const propertyValue = readProperty(value, property);
  return typeof propertyValue === "string" ? propertyValue : undefined;
}

function classifyDatabaseError(error: unknown): DatabaseErrorCode {
  const prismaCode = readStringProperty(error, "code");
  const metaCode = readStringProperty(readProperty(error, "meta"), "code");
  const postgresCode = metaCode ?? prismaCode;

  switch (postgresCode) {
    case "23503":
      return "POSTGRES_23503";
    case "23505":
      return "POSTGRES_23505";
    case "23514":
      return "POSTGRES_23514";
    case "42P01":
      return "DATABASE_MIGRATION_MISSING";
    case "42601":
      return "DATABASE_SQL_SYNTAX";
    default:
      break;
  }

  switch (prismaCode) {
    case "P2002":
      return "PRISMA_P2002";
    case "P2003":
      return "PRISMA_P2003";
    case "P2004":
      return "PRISMA_P2004";
    case "P2014":
      return "PRISMA_P2014";
    case "P1001":
    case "P1002":
    case "P1017":
      return "DATABASE_CONNECTION_FAILED";
    default:
      return "DATABASE_UNEXPECTED";
  }
}

function toSafeDatabaseError(error: unknown): SafeDatabaseError {
  return error instanceof SafeDatabaseError
    ? error
    : new SafeDatabaseError(classifyDatabaseError(error));
}

let prisma: PrismaClient | undefined;
let fixtureSequence = 0;

function database(): PrismaClient {
  if (prisma === undefined) {
    throw new SafeDatabaseError("DATABASE_NOT_CONNECTED");
  }
  return prisma;
}

function nextId(kind: string): string {
  fixtureSequence += 1;
  return `map-schema-${process.pid}-${fixtureSequence}-${kind}`;
}

function nextGithubId(): bigint {
  fixtureSequence += 1;
  return BigInt(Date.now()) * 1000n + BigInt(process.pid % 1000) + BigInt(fixtureSequence);
}

async function execute(
  client: DatabaseClient,
  statement: string,
  ...values: unknown[]
): Promise<number> {
  try {
    return await client.$executeRawUnsafe(statement, ...values);
  } catch (error: unknown) {
    throw toSafeDatabaseError(error);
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
    throw toSafeDatabaseError(error);
  }
}

async function insertUser(
  client: DatabaseClient,
  userId: string,
): Promise<void> {
  await execute(
    client,
    `
      INSERT INTO users (user_id, github_numeric_id, github_account_name, updated_at)
      VALUES ($1, $2, $3, CURRENT_TIMESTAMP)
    `,
    userId,
    nextGithubId(),
    userId,
  );
}

async function insertProject(
  client: DatabaseClient,
  projectId: string,
  createdByUserId: string,
): Promise<void> {
  await execute(
    client,
    `
      INSERT INTO projects (project_id, name, created_by_user_id, updated_at)
      VALUES ($1, $2, $3, CURRENT_TIMESTAMP)
    `,
    projectId,
    projectId,
    createdByUserId,
  );
}

async function insertRepository(
  client: DatabaseClient,
  repositoryId: string,
  projectId: string,
  createdByUserId: string,
): Promise<void> {
  await execute(
    client,
    `
      INSERT INTO repositories (
        repository_id,
        project_id,
        normalized_identifier,
        base_branch,
        status,
        created_by_user_id,
        updated_at
      )
      VALUES ($1, $2, $3, 'main', 'ACTIVE', $4, CURRENT_TIMESTAMP)
    `,
    repositoryId,
    projectId,
    `map/${repositoryId}`,
    createdByUserId,
  );
}

async function insertMapVersion(
  client: DatabaseClient,
  mapVersionId: string,
  projectId: string,
  repositoryId: string,
): Promise<void> {
  await execute(
    client,
    `
      INSERT INTO map_versions (
        map_version_id,
        project_id,
        repository_id,
        version_number,
        map_kind,
        base_commit_sha,
        source_digest,
        status,
        restore_generation,
        updated_at
      )
      VALUES ($1, $2, $3, 1, 'REPOSITORY_CODE_GRAPH', $4, $5, 'DRAFT', 0, CURRENT_TIMESTAMP)
    `,
    mapVersionId,
    projectId,
    repositoryId,
    "0123456789abcdef0123456789abcdef01234567",
    `sha256:${mapVersionId}`,
  );
}

async function insertMapRoot(
  client: DatabaseClient,
  mapRootId: string,
  projectId: string,
): Promise<void> {
  await execute(
    client,
    `
      INSERT INTO map_roots (map_root_id, project_id)
      VALUES ($1, $2)
    `,
    mapRootId,
    projectId,
  );
}

async function insertMapNode(
  client: DatabaseClient,
  mapNodeId: string,
  projectId: string,
): Promise<void> {
  await execute(
    client,
    `
      INSERT INTO map_nodes (map_node_id, project_id, map_kind, node_kind, identity_key)
      VALUES ($1, $2, 'REPOSITORY_CODE_GRAPH', 'FILE', $3)
    `,
    mapNodeId,
    projectId,
    `src/${mapNodeId}.ts`,
  );
}

async function insertVersionNode(
  client: DatabaseClient,
  mapVersionNodeId: string,
  projectId: string,
  mapVersionId: string,
  mapNodeId: string,
): Promise<void> {
  await execute(
    client,
    `
      INSERT INTO map_version_nodes (
        map_version_node_id,
        project_id,
        map_version_id,
        map_node_id,
        display_name,
        status
      )
      VALUES ($1, $2, $3, $4, $5, 'ACTIVE')
    `,
    mapVersionNodeId,
    projectId,
    mapVersionId,
    mapNodeId,
    mapNodeId,
  );
}

async function expectDatabaseRejection(
  expectedCodes: readonly DatabaseConstraintErrorCode[],
  setup: (client: Prisma.TransactionClient) => Promise<void>,
  violatingStatement: (client: Prisma.TransactionClient) => Promise<unknown>,
): Promise<void> {
  let transactionRejected = false;
  let caughtError: unknown;

  try {
    await database().$transaction(async (transaction) => {
      await setup(transaction);
      await violatingStatement(transaction);
    });
  } catch (error: unknown) {
    transactionRejected = true;
    caughtError = error;
  }

  assert.equal(
    transactionRejected,
    true,
    "expected the database constraint to reject the fixture",
  );
  const safeError = toSafeDatabaseError(caughtError);
  assert.ok(safeError instanceof SafeDatabaseError);
  assert.ok(
    expectedCodes.includes(safeError.code as DatabaseConstraintErrorCode),
    `unexpected database error code: ${safeError.code}`,
  );
}

async function withRollback(
  work: (client: Prisma.TransactionClient) => Promise<void>,
): Promise<void> {
  class RollbackFixture extends Error {}

  let rollbackError: RollbackFixture | undefined;
  await assert.rejects(
    database().$transaction(async (transaction) => {
      await work(transaction);
      rollbackError = new RollbackFixture();
      throw rollbackError;
    }),
    (error) => error === rollbackError,
  );
}

before(async () => {
  if (configurationError !== undefined) throw configurationError;
  if (!databaseIntegrationAvailable || testDatabaseUrl === undefined) return;

  try {
    prisma = new PrismaClient({
      datasources: { db: { url: testDatabaseUrl } },
    });
    await prisma.$connect();
  } catch (error: unknown) {
    throw toSafeDatabaseError(error);
  }
});

after(async () => {
  try {
    await prisma?.$disconnect();
  } catch (error: unknown) {
    throw toSafeDatabaseError(error);
  }
});

test(
  "the map migration is applied and keeps Version 0 separate from MapVersion metadata",
  { skip: !integrationOptIn },
  async () => {
    const migrationRows = await query<{ migration_name: string }>(
      database(),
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

    const tableRows = await query<{ table_name: string }>(
      database(),
      `
        SELECT table_name
        FROM information_schema.tables
        WHERE table_schema = 'public'
          AND table_type = 'BASE TABLE'
          AND table_name IN (
            'map_roots',
            'map_nodes',
            'map_version_nodes',
            'map_edges',
            'map_change_sets',
            'task_impacts'
          )
      `,
    );
    assert.deepEqual(
      tableRows.map(({ table_name }) => table_name).sort(),
      ["map_change_sets", "map_edges", "map_nodes", "map_roots", "map_version_nodes", "task_impacts"],
    );

    const mapVersionColumns = await query<{
      column_name: string;
      is_nullable: string;
    }>(
      database(),
      `
        SELECT column_name, is_nullable
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'map_versions'
          AND column_name IN ('repository_id', 'base_commit_sha', 'source_digest')
      `,
    );
    assert.deepEqual(
      mapVersionColumns
        .map(({ column_name, is_nullable }) => [column_name, is_nullable])
        .sort(([left], [right]) => left.localeCompare(right)),
      [
        ["base_commit_sha", "NO"],
        ["repository_id", "NO"],
        ["source_digest", "NO"],
      ],
    );

    const rootColumns = await query<{
      column_name: string;
      column_default: string | null;
      is_nullable: string;
    }>(
      database(),
      `
        SELECT column_name, column_default, is_nullable
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'map_roots'
          AND column_name IN ('project_id', 'version_number', 'status')
      `,
    );
    const rootColumnMap = new Map(rootColumns.map((column) => [column.column_name, column]));
    assert.equal(rootColumnMap.get("project_id")?.is_nullable, "NO");
    assert.equal(rootColumnMap.get("version_number")?.is_nullable, "NO");
    assert.match(rootColumnMap.get("version_number")?.column_default ?? "", /0/);
    assert.equal(rootColumnMap.get("status")?.is_nullable, "NO");
    assert.match(rootColumnMap.get("status")?.column_default ?? "", /CURRENT/);

    const foreignKeyRules = await query<{
      constraint_name: string;
      delete_rule: string;
    }>(
      database(),
      `
        SELECT tc.constraint_name, rc.delete_rule
        FROM information_schema.table_constraints AS tc
        JOIN information_schema.referential_constraints AS rc
          ON rc.constraint_catalog = tc.constraint_catalog
         AND rc.constraint_schema = tc.constraint_schema
         AND rc.constraint_name = tc.constraint_name
        WHERE tc.table_schema = 'public'
          AND tc.constraint_type = 'FOREIGN KEY'
          AND tc.table_name IN (
            'map_roots',
            'map_nodes',
            'map_version_nodes',
            'map_edges',
            'map_change_sets',
            'task_impacts'
          )
      `,
    );
    assert.ok(foreignKeyRules.length > 0);
    assert.equal(foreignKeyRules.some(({ delete_rule }) => delete_rule === "CASCADE"), false);
    assert.ok(
      foreignKeyRules
        .filter(({ constraint_name }) => constraint_name.startsWith("map_edges_"))
        .every(({ delete_rule }) => delete_rule === "RESTRICT"),
    );
  },
);

test(
  "a Project root is unique and cross-project Map Edge endpoints are rejected",
  { skip: !integrationOptIn },
  async () => {
    const rootUser = nextId("root-user");
    const rootProject = nextId("root-project");
    await expectDatabaseRejection(
      ["POSTGRES_23505", "PRISMA_P2002"],
      async (transaction) => {
        await insertUser(transaction, rootUser);
        await insertProject(transaction, rootProject, rootUser);
        await insertMapRoot(transaction, nextId("root-a"), rootProject);
      },
      (transaction) => insertMapRoot(transaction, nextId("root-b"), rootProject),
    );

    const userA = nextId("user-a");
    const userB = nextId("user-b");
    const projectA = nextId("project-a");
    const projectB = nextId("project-b");
    const repositoryA = nextId("repository-a");
    const mapVersionA = nextId("map-version-a");
    const mapNodeA = nextId("map-node-a");
    const mapNodeB = nextId("map-node-b");
    const mapVersionNodeA = nextId("map-version-node-a");

    await expectDatabaseRejection(
      ["POSTGRES_23503", "PRISMA_P2003", "PRISMA_P2014"],
      async (transaction) => {
        await insertUser(transaction, userA);
        await insertUser(transaction, userB);
        await insertProject(transaction, projectA, userA);
        await insertProject(transaction, projectB, userB);
        await insertRepository(transaction, repositoryA, projectA, userA);
        await insertMapVersion(transaction, mapVersionA, projectA, repositoryA);
        await insertMapNode(transaction, mapNodeA, projectA);
        await insertMapNode(transaction, mapNodeB, projectB);
        await insertVersionNode(
          transaction,
          mapVersionNodeA,
          projectA,
          mapVersionA,
          mapNodeA,
        );
      },
      (transaction) =>
        execute(
          transaction,
          `
            INSERT INTO map_edges (
              map_edge_id,
              project_id,
              map_version_id,
              source_node_id,
              target_node_id,
              relation_kind,
              status
            )
            VALUES ($1, $2, $3, $4, $5, 'IMPORTS', 'ACTIVE')
          `,
          nextId("cross-project-edge"),
          projectA,
          mapVersionA,
          mapNodeA,
          mapNodeB,
        ),
    );
  },
);

test(
  "Map Version membership and Edge rows can be stored and rolled back together",
  { skip: !integrationOptIn },
  async () => {
    const userId = nextId("user");
    const projectId = nextId("project");
    const repositoryId = nextId("repository");
    const mapVersionId = nextId("map-version");
    const sourceNodeId = nextId("source-node");
    const targetNodeId = nextId("target-node");
    const sourceVersionNodeId = nextId("source-version-node");
    const targetVersionNodeId = nextId("target-version-node");

    await withRollback(async (transaction) => {
      await insertUser(transaction, userId);
      await insertProject(transaction, projectId, userId);
      await insertRepository(transaction, repositoryId, projectId, userId);
      await insertMapVersion(transaction, mapVersionId, projectId, repositoryId);
      await insertMapNode(transaction, sourceNodeId, projectId);
      await insertMapNode(transaction, targetNodeId, projectId);
      await insertVersionNode(
        transaction,
        sourceVersionNodeId,
        projectId,
        mapVersionId,
        sourceNodeId,
      );
      await insertVersionNode(
        transaction,
        targetVersionNodeId,
        projectId,
        mapVersionId,
        targetNodeId,
      );
      await execute(
        transaction,
        `
          INSERT INTO map_edges (
            map_edge_id,
            project_id,
            map_version_id,
            source_node_id,
            target_node_id,
            relation_kind,
            status
          )
          VALUES ($1, $2, $3, $4, $5, 'IMPORTS', 'ACTIVE')
        `,
        nextId("edge"),
        projectId,
        mapVersionId,
        sourceNodeId,
        targetNodeId,
      );

      const rows = await query<{ edge_count: number }>(
        transaction,
        `
          SELECT COUNT(*)::int AS edge_count
          FROM map_edges
          WHERE project_id = $1 AND map_version_id = $2
        `,
        projectId,
        mapVersionId,
      );
      assert.equal(rows[0]?.edge_count, 1);
    });
  },
);

test(
  "MERGED Map Version nodes require an explicit merge target",
  { skip: !integrationOptIn },
  async () => {
    const userId = nextId("user");
    const projectId = nextId("project");
    const repositoryId = nextId("repository");
    const mapVersionId = nextId("map-version");
    const mapNodeId = nextId("map-node");

    await expectDatabaseRejection(
      ["POSTGRES_23514", "PRISMA_P2004"],
      async (transaction) => {
        await insertUser(transaction, userId);
        await insertProject(transaction, projectId, userId);
        await insertRepository(transaction, repositoryId, projectId, userId);
        await insertMapVersion(transaction, mapVersionId, projectId, repositoryId);
        await insertMapNode(transaction, mapNodeId, projectId);
      },
      (transaction) =>
        execute(
          transaction,
          `
            INSERT INTO map_version_nodes (
              map_version_node_id,
              project_id,
              map_version_id,
              map_node_id,
              status
            )
            VALUES ($1, $2, $3, $4, 'MERGED')
          `,
          nextId("invalid-merged-node"),
          projectId,
          mapVersionId,
          mapNodeId,
        ),
    );
  },
);

test("database errors are normalized without exposing raw details", () => {
  assert.equal(
    classifyDatabaseError({ code: "P2010", meta: { code: "23503", message: "private" } }),
    "POSTGRES_23503",
  );
  assert.equal(
    classifyDatabaseError({ code: "P2010", meta: { code: "23505" } }),
    "POSTGRES_23505",
  );
  assert.equal(
    classifyDatabaseError({ code: "P2010", meta: { code: "23514" } }),
    "POSTGRES_23514",
  );
  assert.equal(
    classifyDatabaseError({ code: "P2002", meta: { target: "private" } }),
    "PRISMA_P2002",
  );
  assert.equal(classifyDatabaseError({ code: "P2003" }), "PRISMA_P2003");
  assert.equal(classifyDatabaseError({ code: "P2004" }), "PRISMA_P2004");
  assert.equal(classifyDatabaseError({ code: "P2014" }), "PRISMA_P2014");
  assert.equal(
    classifyDatabaseError({ code: "P2010", meta: { code: "42P01" } }),
    "DATABASE_MIGRATION_MISSING",
  );
  assert.equal(
    classifyDatabaseError({ code: "P2010", meta: { code: "42601" } }),
    "DATABASE_SQL_SYNTAX",
  );
  assert.equal(classifyDatabaseError({ code: "P1001" }), "DATABASE_CONNECTION_FAILED");
  assert.equal(classifyDatabaseError({ code: "23505", detail: "private" }), "POSTGRES_23505");
  assert.equal(classifyDatabaseError(new Error("private")), "DATABASE_UNEXPECTED");

  const safeError = new SafeDatabaseError("POSTGRES_23503");
  assert.equal(safeError.message, DATABASE_OPERATION_ERROR_MESSAGE);
  assert.equal(safeError.message.includes("private"), false);
});

test("unsafe database targets produce a fixed configuration error", () => {
  const invalidValues: Array<string | undefined> = [
    undefined,
    "",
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

  assert.equal(
    createConfigurationError("postgresql://127.0.0.1/awop_test"),
    undefined,
  );
});
