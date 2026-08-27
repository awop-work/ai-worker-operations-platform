import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { PrismaClient, type Prisma } from "@prisma/client";

type DatabaseClient = PrismaClient | Prisma.TransactionClient;
type QueryRow = Record<string, unknown>;

const integrationOptIn = process.env.RUN_DATABASE_INTEGRATION === "1";
const testDatabaseUrl = process.env.TEST_DATABASE_URL?.trim();
const localHosts = new Set(["localhost", "127.0.0.1", "::1"]);
const DATABASE_CONFIGURATION_ERROR_CODE =
  "AWOP_02_02_DATABASE_CONFIGURATION_INVALID" as const;
const DATABASE_CONFIGURATION_ERROR_MESSAGE =
  "AWOP-02-02 database configuration is invalid.";
const DATABASE_OPERATION_ERROR_MESSAGE =
  "AWOP-02-02 database operation failed.";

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

const expectedMigrations = [
  "00000000000000_baseline",
  "00000000000001_awop_table_definitions",
  "00000000000002_auth_session_boundaries",
];

let prisma: PrismaClient | undefined;
let fixtureSequence = 0;

function database(): PrismaClient {
  assert.ok(prisma, "Database integration is disabled.");
  return prisma;
}

function nextId(kind: string): string {
  fixtureSequence += 1;
  return `awop-02-02-${process.pid}-${fixtureSequence}-${kind}`;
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
  githubNumericId: bigint = nextGithubId(),
): Promise<void> {
  await execute(
    client,
    `
      INSERT INTO users (user_id, github_numeric_id, github_account_name, updated_at)
      VALUES ($1, $2, $3, CURRENT_TIMESTAMP)
    `,
    userId,
    githubNumericId,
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

async function insertMembership(
  client: DatabaseClient,
  projectId: string,
  userId: string,
  roleKey = "MEMBER",
): Promise<void> {
  await execute(
    client,
    `
      INSERT INTO memberships (
        project_id,
        user_id,
        role_key,
        status,
        joined_at,
        updated_at
      )
      VALUES ($1, $2, $3, 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
    `,
    projectId,
    userId,
    roleKey,
  );
}

async function insertRepository(
  client: DatabaseClient,
  repositoryId: string,
  projectId: string,
  createdByUserId: string,
  normalizedIdentifier: string,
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
    normalizedIdentifier,
    createdByUserId,
  );
}

async function insertRunner(
  client: DatabaseClient,
  runnerId: string,
  ownerUserId: string,
): Promise<void> {
  await execute(
    client,
    `
      INSERT INTO runners (
        runner_id,
        owner_user_id,
        display_name,
        platform,
        status,
        updated_at
      )
      VALUES ($1, $2, $3, 'MACOS', 'AVAILABLE', CURRENT_TIMESTAMP)
    `,
    runnerId,
    ownerUserId,
    runnerId,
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
    (error: unknown) => error === rollbackError,
  );
}

before(async () => {
  if (configurationError !== undefined) throw configurationError;
  if (!databaseIntegrationAvailable || testDatabaseUrl === undefined) return;

  try {
    prisma = new PrismaClient({
      datasources: {
        db: { url: testDatabaseUrl },
      },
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
  "the dedicated database has the forward migrations and Project access tables",
  { skip: !integrationOptIn },
  async () => {
    const client = database();
    const [connection] = await query<{ database_name: string }>(
      client,
      "SELECT current_database() AS database_name",
    );
    assert.equal(connection?.database_name, "awop_test");

    const migrations = await query<{ migration_name: string }>(
      client,
      `
        SELECT migration_name
        FROM "_prisma_migrations"
        WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL
        ORDER BY started_at
      `,
    );
    assert.deepEqual(
      migrations.map(({ migration_name: migrationName }) => migrationName),
      expectedMigrations,
    );

    const tables = await query<{ table_name: string }>(
      client,
      `
        SELECT table_name
        FROM information_schema.tables
        WHERE table_schema = 'public'
          AND table_type = 'BASE TABLE'
          AND table_name IN ('projects', 'memberships', 'repositories')
        ORDER BY table_name
      `,
    );
    assert.deepEqual(
      tables.map(({ table_name: tableName }) => tableName),
      ["memberships", "projects", "repositories"],
    );

    const constraints = await query<{ constraint_name: string }>(
      client,
      `
        SELECT conname AS constraint_name
        FROM pg_constraint
        WHERE conrelid IN ('memberships'::regclass, 'repositories'::regclass)
          AND contype = 'p'
        ORDER BY conname
      `,
    );
    const constraintNames = new Set(
      constraints.map(({ constraint_name: constraintName }) => constraintName),
    );
    for (const requiredConstraint of ["memberships_pkey", "repositories_pkey"]) {
      assert.equal(constraintNames.has(requiredConstraint), true);
    }

    const uniqueIndexes = await query<{ index_name: string }>(
      client,
      `
        SELECT indexname AS index_name
        FROM pg_indexes
        WHERE schemaname = 'public'
          AND tablename = 'repositories'
          AND indexdef LIKE 'CREATE UNIQUE INDEX%'
        ORDER BY indexname
      `,
    );
    const uniqueIndexNames = new Set(
      uniqueIndexes.map(({ index_name: indexName }) => indexName),
    );
    for (const requiredIndex of [
      "repositories_project_id_repository_id_key",
      "repositories_project_id_normalized_identifier_key",
    ]) {
      assert.equal(uniqueIndexNames.has(requiredIndex), true);
    }
  },
);

test(
  "one user can hold independent memberships and repositories in two projects",
  { skip: !integrationOptIn },
  async () => {
    await withRollback(async (transaction) => {
      const userId = nextId("user");
      const projectA = nextId("project-a");
      const projectB = nextId("project-b");
      const repositoryA = nextId("repository-a");
      const repositoryB = nextId("repository-b");

      await insertUser(transaction, userId);
      await insertProject(transaction, projectA, userId);
      await insertProject(transaction, projectB, userId);
      await insertMembership(transaction, projectA, userId, "PROJECT_ADMIN");
      await insertMembership(transaction, projectB, userId, "VIEWER");
      await insertRepository(
        transaction,
        repositoryA,
        projectA,
        userId,
        `${projectA}-repository`,
      );
      await insertRepository(
        transaction,
        repositoryB,
        projectB,
        userId,
        `${projectB}-repository`,
      );

      const memberships = await query<{
        project_id: string;
        role_key: string;
        status: string;
      }>(
        transaction,
        `
          SELECT project_id, role_key, status
          FROM memberships
          WHERE user_id = $1
          ORDER BY project_id
        `,
        userId,
      );
      assert.deepEqual(memberships, [
        { project_id: projectA, role_key: "PROJECT_ADMIN", status: "ACTIVE" },
        { project_id: projectB, role_key: "VIEWER", status: "ACTIVE" },
      ].sort((left, right) => left.project_id.localeCompare(right.project_id)));

      const repositories = await query<{
        project_id: string;
        repository_id: string;
      }>(
        transaction,
        `
          SELECT project_id, repository_id
          FROM repositories
          WHERE created_by_user_id = $1
          ORDER BY project_id
        `,
        userId,
      );
      assert.deepEqual(repositories, [
        { project_id: projectA, repository_id: repositoryA },
        { project_id: projectB, repository_id: repositoryB },
      ].sort((left, right) => left.project_id.localeCompare(right.project_id)));
    });
  },
);

test(
  "Membership project FKs and composite identity reject invalid rows",
  { skip: !integrationOptIn },
  async () => {
    const duplicateUser = nextId("duplicate-user");
    const duplicateProject = nextId("duplicate-project");
    await expectDatabaseRejection(
      ["POSTGRES_23505", "PRISMA_P2002"],
      async (transaction) => {
        await insertUser(transaction, duplicateUser);
        await insertProject(transaction, duplicateProject, duplicateUser);
        await insertMembership(transaction, duplicateProject, duplicateUser);
      },
      (transaction) => insertMembership(transaction, duplicateProject, duplicateUser),
    );

    const missingProjectUser = nextId("missing-project-user");
    const missingProject = nextId("missing-project");
    await expectDatabaseRejection(
      ["POSTGRES_23503", "PRISMA_P2003", "PRISMA_P2014"],
      async (transaction) => insertUser(transaction, missingProjectUser),
      (transaction) => insertMembership(transaction, missingProject, missingProjectUser),
    );

    const remaining = await query<{ count: string }>(
      database(),
      `
        SELECT COUNT(*)::text AS count
        FROM memberships
        WHERE project_id IN ($1, $2) OR user_id IN ($3, $4)
      `,
      duplicateProject,
      missingProject,
      duplicateUser,
      missingProjectUser,
    );
    assert.equal(remaining[0]?.count, "0");
  },
);

test(
  "Repository composite references reject a cross-project binding",
  { skip: !integrationOptIn },
  async () => {
    const userA = nextId("user-a");
    const userB = nextId("user-b");
    const projectA = nextId("project-a");
    const projectB = nextId("project-b");
    const repository = nextId("repository-a");
    const runner = nextId("runner-a");
    const binding = nextId("cross-project-binding");

    await expectDatabaseRejection(
      ["POSTGRES_23503", "PRISMA_P2003", "PRISMA_P2014"],
      async (transaction) => {
        await insertUser(transaction, userA);
        await insertUser(transaction, userB);
        await insertProject(transaction, projectA, userA);
        await insertProject(transaction, projectB, userB);
        await insertRepository(
          transaction,
          repository,
          projectA,
          userA,
          `${projectA}-repository`,
        );
        await insertRunner(transaction, runner, userA);
      },
      (transaction) =>
        execute(
          transaction,
          `
            INSERT INTO repository_runner_bindings (
              repository_runner_binding_id,
              project_id,
              repository_id,
              runner_id,
              status,
              authorized_by_user_id,
              authorized_at,
              updated_at
            )
            VALUES ($1, $2, $3, $4, 'ALLOWED', $5, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
          `,
          binding,
          projectB,
          repository,
          runner,
          userB,
        ),
    );

    const remaining = await query<{ count: string }>(
      database(),
      "SELECT COUNT(*)::text AS count FROM repository_runner_bindings WHERE repository_runner_binding_id = $1",
      binding,
    );
    assert.equal(remaining[0]?.count, "0");
  },
);

test(
  "Repository project-local identifiers reject duplicates",
  { skip: !integrationOptIn },
  async () => {
    const userId = nextId("repository-user");
    const projectId = nextId("repository-project");
    const repositoryA = nextId("repository-a");
    const repositoryB = nextId("repository-b");
    const identifier = `${projectId}-same-identifier`;

    await expectDatabaseRejection(
      ["POSTGRES_23505", "PRISMA_P2002"],
      async (transaction) => {
        await insertUser(transaction, userId);
        await insertProject(transaction, projectId, userId);
        await insertRepository(transaction, repositoryA, projectId, userId, identifier);
      },
      (transaction) =>
        insertRepository(transaction, repositoryB, projectId, userId, identifier),
    );

    const remaining = await query<{ count: string }>(
      database(),
      "SELECT COUNT(*)::text AS count FROM repositories WHERE repository_id IN ($1, $2)",
      repositoryA,
      repositoryB,
    );
    assert.equal(remaining[0]?.count, "0");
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
