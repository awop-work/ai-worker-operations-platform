import assert from "node:assert/strict";
import { test, before, after } from "node:test";
import { PrismaClient, type Prisma } from "@prisma/client";

type DatabaseClient = PrismaClient | Prisma.TransactionClient;
type QueryRow = Record<string, unknown>;

const integrationEnabled = process.env.RUN_DATABASE_INTEGRATION === "1";
const testDatabaseUrl = process.env.TEST_DATABASE_URL?.trim();
const localHosts = new Set(["localhost", "127.0.0.1", "::1"]);

let prisma!: PrismaClient;
let runNumber = 0;

function nextId(kind: string): string {
  runNumber += 1;
  return `schema-evidence-${process.pid}-${runNumber}-${kind}`;
}

function nextGithubId(): bigint {
  runNumber += 1;
  return BigInt(Date.now()) * 1000n + BigInt(process.pid % 1000) + BigInt(runNumber);
}

async function execute(
  client: DatabaseClient,
  statement: string,
  ...values: unknown[]
): Promise<number> {
  return client.$executeRawUnsafe(statement, ...values);
}

async function query<T extends QueryRow = QueryRow>(
  client: DatabaseClient,
  statement: string,
  ...values: unknown[]
): Promise<T[]> {
  return client.$queryRawUnsafe<T[]>(statement, ...values);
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

  await execute(
    client,
    `
      INSERT INTO project_roles (project_id, role_key, created_at, updated_at)
      VALUES
        ($1, 'PROJECT_ADMIN', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
        ($1, 'MEMBER', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
        ($1, 'VIEWER', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
    `,
    projectId,
  );
}

async function insertRepository(
  client: DatabaseClient,
  repositoryId: string,
  projectId: string,
  createdByUserId: string,
  identifier: string,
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
    identifier,
    createdByUserId,
  );
}

async function insertMembership(
  client: DatabaseClient,
  projectId: string,
  userId: string,
): Promise<void> {
  await execute(
    client,
    `
      INSERT INTO memberships (project_id, user_id, role_key, status, joined_at, updated_at)
      VALUES ($1, $2, 'MEMBER', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
    `,
    projectId,
    userId,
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
      INSERT INTO runners (runner_id, owner_user_id, display_name, platform, status, updated_at)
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

async function withRollback(
  work: (client: Prisma.TransactionClient) => Promise<void>,
): Promise<void> {
  class RollbackFixture extends Error {}

  let rollbackError: RollbackFixture | undefined;
  await assert.rejects(
    prisma.$transaction(async (transaction) => {
      await work(transaction);
      rollbackError = new RollbackFixture();
      throw rollbackError;
    }),
    (error) => error === rollbackError,
  );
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
  "the dedicated test database has the forward migration and expected table set",
  { skip: !integrationEnabled },
  async () => {
    const [connection] = await query<{ database_name: string }>(
      prisma,
      `
        SELECT current_database() AS database_name
      `,
    );
    assert.equal(connection.database_name, "awop_test");

    const migrations = await query<{ migration_name: string }>(
      prisma,
      `
        SELECT migration_name
        FROM "_prisma_migrations"
        WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL
        ORDER BY started_at
      `,
    );
    assert.deepEqual(
      migrations.map(({ migration_name: migrationName }) => migrationName),
      [
        "00000000000000_baseline",
        "00000000000001_awop_table_definitions",
        "00000000000002_auth_session_boundaries",
        "00000000000003_awop_08_01_map_schema",
        "00000000000004_awop_02_03_role_permissions",
        "00000000000005_awop_05_02_pairing",
        "00000000000006_awop_05_02_atomic_registration",
        "00000000000007_awop_02_05_invite_persistence",
        "00000000000008_awop_02_04_work_area_capability_contract",
        "00000000000009_remove_work_area_capability",
        "00000000000010_awop_09_10_audit_append_only",
        "00000000000011_awop_02_06_confirmation_code",
        "00000000000012_awop_08_04_baseline_draft",
        "00000000000013_awop_07_03_conflict_decision",
        "00000000000013_awop_08_04_review_corrections",
        "00000000000014_awop_08_04_analysis_binding",
        "00000000000016_awop_08_04_multi_repository_version",
        "00000000000017_awop_08_04_analysis_task_evidence",
        "00000000000018_awop_08_04_repository_scoped_map_nodes",
        "00000000000019_awop_08_04_map_node_identity_integrity",
        "00000000000020_awop_06_02_claim_reservation_transaction",
        "00000000000020_awop_09_08_artifact_lifecycle",
        "00000000000021_awop_09_08_artifact_cleanup_recovery",
        "00000000000022_awop_09_08_artifact_staging_ownership",
        "00000000000023_awop_06_04_task_assignee",
        "00000000000024_awop_06_03_operation_replay_snapshot",
      ],
    );

    const expectedTables = [
      "application_sessions",
      "users",
      "projects",
      "memberships",
      "repositories",
      "restore_generations",
      "runners",
      "runner_bindings",
      "repository_runner_bindings",
      "runner_sessions",
      "requests",
      "conversation_messages",
      "contract_roots",
      "contract_versions",
      "contract_repositories",
      "approvals",
      "task_plans",
      "task_groups",
      "tasks",
      "task_repositories",
      "task_dependencies",
      "task_queue_entries",
      "claims",
      "leases",
      "executions",
      "change_reservations",
      "human_gates",
      "human_gate_decisions",
      "blockers",
      "cancel_reviews",
      "command_outbox",
      "operation_results",
      "execution_events",
      "checkpoint_metadata",
      "map_versions",
      "artifact_metadata",
      "artifact_cleanup_recovery",
      "evidence",
      "audit_events",
      "oauth_states",
    ];
    const tableRows = await query<{ table_name: string }>(
      prisma,
      `
        SELECT table_name
        FROM information_schema.tables
        WHERE table_schema = 'public'
          AND table_type = 'BASE TABLE'
      `,
    );
    const actualTables = new Set(tableRows.map(({ table_name: tableName }) => tableName));
    assert.equal(actualTables.has("task_group_assignments"), false);
    assert.deepEqual(
      expectedTables.filter((tableName) => !actualTables.has(tableName)),
      [],
    );

    const [assigneeColumn] = await query<{
      is_nullable: string;
      data_type: string;
    }>(
      prisma,
      `
        SELECT is_nullable, data_type
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'tasks'
          AND column_name = 'assignee_user_id'
      `,
    );
    assert.deepEqual(assigneeColumn, { is_nullable: "YES", data_type: "text" });

    const taskForeignKeys = await query<{ constraint_name: string }>(
      prisma,
      `
        SELECT constraint_name
        FROM information_schema.table_constraints
        WHERE table_schema = 'public'
          AND table_name = 'tasks'
          AND constraint_type = 'FOREIGN KEY'
      `,
    );
    const taskForeignKeyNames = new Set(
      taskForeignKeys.map(({ constraint_name: constraintName }) => constraintName),
    );
    assert.equal(taskForeignKeyNames.has("tasks_assignee_user_id_fkey"), true);
    assert.equal(
      taskForeignKeyNames.has("tasks_project_id_assignee_user_id_fkey"),
      true,
    );

    const replaySnapshotColumns = await query<{
      column_name: string;
      is_nullable: string;
      data_type: string;
    }>(
      prisma,
      `
        SELECT column_name, is_nullable, data_type
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'command_outbox'
          AND column_name IN (
            'expected_task_version',
            'expected_queue_version',
            'result_task_version',
            'result_queue_version',
            'result_lease_expires_at'
          )
        ORDER BY column_name
      `,
    );
    assert.deepEqual(replaySnapshotColumns, [
      { column_name: "expected_queue_version", is_nullable: "YES", data_type: "integer" },
      { column_name: "expected_task_version", is_nullable: "YES", data_type: "integer" },
      { column_name: "result_lease_expires_at", is_nullable: "YES", data_type: "timestamp with time zone" },
      { column_name: "result_queue_version", is_nullable: "YES", data_type: "integer" },
      { column_name: "result_task_version", is_nullable: "YES", data_type: "integer" },
    ]);

    const [partialIndexCount] = await query<{ count: number }>(
      prisma,
      `
        SELECT COUNT(*)::int AS count
        FROM pg_indexes
        WHERE schemaname = 'public' AND indexdef LIKE '% WHERE %'
      `,
    );
    assert.equal(Number(partialIndexCount.count), 17);

    const currentGenerations = await query<{ generation: string }>(
      prisma,
      `
        SELECT generation::text AS generation
        FROM restore_generations
        WHERE is_current = TRUE
        ORDER BY generation
      `,
    );
    assert.deepEqual(currentGenerations.map(({ generation }) => generation), ["0"]);
  },
);

test(
  "composite project references reject a cross-project repository runner binding",
  { skip: !integrationEnabled },
  async () => {
    const userA = nextId("user-a");
    const userB = nextId("user-b");
    const projectA = nextId("project-a");
    const projectB = nextId("project-b");
    const repository = nextId("repository");
    const runner = nextId("runner");

    await expectDatabaseRejection(
      async (transaction) => {
        await insertUser(transaction, userA);
        await insertUser(transaction, userB);
        await insertProject(transaction, projectA, userA);
        await insertProject(transaction, projectB, userB);
        await insertRepository(transaction, repository, projectA, userA, nextId("identifier"));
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

test(
  "membership and repository identifiers remain unique within a project",
  { skip: !integrationEnabled },
  async () => {
    const userId = nextId("user");
    const projectId = nextId("project");

    await expectDatabaseRejection(
      async (transaction) => {
        await insertUser(transaction, userId);
        await insertProject(transaction, projectId, userId);
        await insertMembership(transaction, projectId, userId);
      },
      (transaction) => insertMembership(transaction, projectId, userId),
    );

    const repositoryProject = nextId("repository-project");
    const repositoryUser = nextId("repository-user");
    await expectDatabaseRejection(
      async (transaction) => {
        await insertUser(transaction, repositoryUser);
        await insertProject(transaction, repositoryProject, repositoryUser);
        await insertRepository(
          transaction,
          nextId("repository-a"),
          repositoryProject,
          repositoryUser,
          "same/identifier",
        );
      },
      (transaction) =>
        insertRepository(
          transaction,
          nextId("repository-b"),
          repositoryProject,
          repositoryUser,
          "same/identifier",
        ),
    );
  },
);

test(
  "required values and generation checks reject invalid records",
  { skip: !integrationEnabled },
  async () => {
    await expectDatabaseRejection(
      async () => {},
      (transaction) =>
        execute(
          transaction,
          `
            INSERT INTO users (user_id, github_numeric_id)
            VALUES ($1, $2)
          `,
          nextId("missing-account-name"),
          nextGithubId(),
        ),
    );

    await expectDatabaseRejection(
      async () => {},
      (transaction) =>
        execute(
          transaction,
          `
            INSERT INTO restore_generations (
              generation,
              is_current,
              activated_at,
              reason_code
            )
            VALUES (-1, FALSE, CURRENT_TIMESTAMP, 'invalid-test-fixture')
          `,
        ),
    );
  },
);

test(
  "an optimistic update does not accept a stale project version",
  { skip: !integrationEnabled },
  async () => {
    const userId = nextId("version-user");
    const projectId = nextId("version-project");

    await withRollback(async (transaction) => {
      await insertUser(transaction, userId);
      await insertProject(transaction, projectId, userId);

      const firstUpdate = await execute(
        transaction,
        `
          UPDATE projects
          SET version = version + 1
          WHERE project_id = $1 AND version = $2
        `,
        projectId,
        0,
      );
      const staleUpdate = await execute(
        transaction,
        `
          UPDATE projects
          SET version = version + 1
          WHERE project_id = $1 AND version = $2
        `,
        projectId,
        0,
      );
      const [project] = await query(
        transaction,
        "SELECT version FROM projects WHERE project_id = $1",
        projectId,
      );

      assert.equal(firstUpdate, 1);
      assert.equal(staleUpdate, 0);
      assert.equal(project.version, 1);
    });
  },
);

test(
  "a restored generation cannot create a new runner session through the current-generation gate",
  { skip: !integrationEnabled },
  async () => {
    const userId = nextId("generation-user");
    const runnerId = nextId("generation-runner");
    const oldSessionId = nextId("old-generation-session");

    await withRollback(async (transaction) => {
      await insertUser(transaction, userId);
      await insertRunner(transaction, runnerId, userId);

      await execute(
        transaction,
        `
          UPDATE restore_generations
          SET is_current = FALSE
          WHERE generation = 0 AND is_current = TRUE
        `,
      );
      await execute(
        transaction,
        `
          INSERT INTO restore_generations (
            generation,
            is_current,
            activated_at,
            reason_code
          )
          VALUES (1, TRUE, CURRENT_TIMESTAMP, 'integration-test-restore')
        `,
      );

      const inserted = await execute(
        transaction,
        `
          INSERT INTO runner_sessions (
            runner_session_id,
            runner_id,
            restore_generation,
            status,
            connected_at,
            last_heartbeat_at
          )
          SELECT $1, $2, $3, 'CONNECTED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
          FROM restore_generations
          WHERE generation = $3 AND is_current = TRUE
        `,
        oldSessionId,
        runnerId,
        0n,
      );
      const oldSession = await query(
        transaction,
        "SELECT runner_session_id FROM runner_sessions WHERE runner_session_id = $1",
        oldSessionId,
      );

      assert.equal(inserted, 0);
      assert.deepEqual(oldSession, []);
    });
  },
);
