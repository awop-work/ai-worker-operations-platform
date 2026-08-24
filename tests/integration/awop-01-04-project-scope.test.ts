import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { PrismaClient, type Prisma } from "@prisma/client";

import {
  PROJECT_SCOPE_ERROR_CODE,
  ProjectScopeError,
  assertProjectRelation,
  createProjectContext,
  projectScopeWhere,
  withProjectScope,
} from "../../src/control-server/persistence/project-context.js";

type DatabaseClient = PrismaClient | Prisma.TransactionClient;

const integrationEnabled = process.env.RUN_DATABASE_INTEGRATION === "1";
const testDatabaseUrl = process.env.TEST_DATABASE_URL?.trim();
const localHosts = new Set(["localhost", "127.0.0.1", "::1"]);

let prisma: PrismaClient | undefined;
let runNumber = 0;

function nextId(kind: string): string {
  runNumber += 1;
  return `project-scope-${process.pid}-${runNumber}-${kind}`;
}

async function execute(
  client: DatabaseClient,
  statement: string,
  ...values: unknown[]
): Promise<number> {
  return client.$executeRawUnsafe(statement, ...values);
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
    BigInt(Date.now()) * 1000n + BigInt(runNumber),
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
    `scope/${repositoryId}`,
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
  setup: (client: Prisma.TransactionClient) => Promise<void>,
  violatingStatement: (client: Prisma.TransactionClient) => Promise<unknown>,
): Promise<void> {
  assert.ok(prisma, "Database integration is disabled.");
  let statementRejected = false;

  await assert.rejects(
    prisma.$transaction(async (transaction) => {
      await setup(transaction);
      try {
        await violatingStatement(transaction);
      } catch (error) {
        statementRejected = true;
        throw error;
      }
      throw new Error("Expected the database constraint to reject the fixture.");
    }),
    () => {
      assert.equal(statementRejected, true);
      return true;
    },
  );
}

function isProjectScopeError(error: unknown): boolean {
  assert.ok(error instanceof ProjectScopeError);
  assert.equal(error.code, PROJECT_SCOPE_ERROR_CODE);
  assert.equal(error.message, "Project scope is unavailable.");
  return true;
}

before(async () => {
  if (!integrationEnabled) {
    return;
  }

  assert.ok(testDatabaseUrl, "TEST_DATABASE_URL is required for database integration tests.");
  const parsedUrl = new URL(testDatabaseUrl);
  assert.ok(
    ["postgres:", "postgresql:"].includes(parsedUrl.protocol),
    "TEST_DATABASE_URL must use PostgreSQL.",
  );
  assert.ok(localHosts.has(parsedUrl.hostname), "TEST_DATABASE_URL must use a loopback host.");
  assert.equal(
    parsedUrl.pathname.slice(1),
    "awop_test",
    "database integration tests must use the dedicated awop_test database.",
  );

  prisma = new PrismaClient({
    datasources: {
      db: { url: testDatabaseUrl },
    },
  });
  await prisma.$connect();
});

after(async () => {
  await prisma?.$disconnect();
});

test(
  "Project Context rejects a cross-project Repository/Binding relation before persistence",
  { skip: !integrationEnabled },
  async () => {
    const projectA = nextId("project-a");
    const projectB = nextId("project-b");
    const userA = nextId("user-a");
    const userB = nextId("user-b");
    const repository = nextId("repository-a");
    const runner = nextId("runner-a");
    const context = createProjectContext(projectB);

    assert.deepEqual(projectScopeWhere(context), { projectId: projectB });
    assert.throws(
      () =>
        withProjectScope(context, (scope) => {
          assert.equal(scope.projectId, projectB);
          assertProjectRelation(
            context,
            { projectId: scope.projectId, repositoryRunnerBindingId: "binding" },
            { projectId: projectA, repositoryId: repository },
          );
        }),
      isProjectScopeError,
    );

    await expectDatabaseRejection(
      async (transaction) => {
        await insertUser(transaction, userA);
        await insertUser(transaction, userB);
        await insertProject(transaction, projectA, userA);
        await insertProject(transaction, projectB, userB);
        await insertRepository(transaction, repository, projectA, userA);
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
              authorized_at
            )
            VALUES ($1, $2, $3, $4, 'ALLOWED', $5, CURRENT_TIMESTAMP)
          `,
          nextId("cross-project-binding"),
          projectB,
          repository,
          runner,
          userB,
        ),
    );
  },
);
