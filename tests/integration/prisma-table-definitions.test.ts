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
        "00000000000023_awop_09_06_provider_permissions",
        "00000000000024_awop_06_03_operation_replay_snapshot",
        "00000000000024_awop_09_06_policy_version_revocation_audit",
        "00000000000025_awop_09_06_project_scoped_owner_permission_audit",
        "00000000000025_awop_10_03_backup_generation",
        "00000000000026_awop_10_03_backup_payloads",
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
      "backup_generations",
      "evidence",
      "audit_events",
      "oauth_states",
      "project_provider_permissions",
      "runner_provider_account_permissions",
      "execution_policy_snapshots",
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

    const backupPayloadColumns = await query<{
      column_name: string;
      is_nullable: string;
      data_type: string;
      column_default: string | null;
    }>(
      prisma,
      `
        SELECT column_name, is_nullable, data_type, column_default
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'backup_generations'
          AND column_name IN ('db_snapshot_payload', 'artifact_payloads')
        ORDER BY column_name
      `,
    );
    assert.deepEqual(backupPayloadColumns, [
      {
        column_name: "artifact_payloads",
        is_nullable: "NO",
        data_type: "jsonb",
        column_default: "'[]'::jsonb",
      },
      {
        column_name: "db_snapshot_payload",
        is_nullable: "YES",
        data_type: "bytea",
        column_default: null,
      },
    ]);

    const backupPayloadConstraints = await query<{
      constraint_name: string;
      definition: string;
    }>(
      prisma,
      `
        SELECT conname AS constraint_name, pg_get_constraintdef(oid) AS definition
        FROM pg_constraint
        WHERE contype = 'c'
          AND conrelid = 'backup_generations'::regclass
          AND conname IN (
            'backup_generations_payload_shape_check',
            'backup_generations_payload_checksum_binding_check'
          )
        ORDER BY conname
      `,
    );
    assert.deepEqual(
      backupPayloadConstraints.map(({ constraint_name: constraintName }) => constraintName),
      [
        "backup_generations_payload_checksum_binding_check",
        "backup_generations_payload_shape_check",
      ],
    );
    const backupPayloadConstraintsByName = new Map(
      backupPayloadConstraints.map(({ constraint_name: constraintName, definition }) => [
        constraintName,
        definition,
      ]),
    );
    const payloadShapeConstraint = backupPayloadConstraintsByName.get(
      "backup_generations_payload_shape_check",
    );
    assert.ok(payloadShapeConstraint);
    assert.match(
      payloadShapeConstraint,
      /jsonb_typeof\("?artifact_payloads"?\)\s*=\s*'array'/iu,
    );
    const payloadBindingConstraint = backupPayloadConstraintsByName.get(
      "backup_generations_payload_checksum_binding_check",
    );
    assert.ok(payloadBindingConstraint);
    assert.match(payloadBindingConstraint, /db_snapshot_payload/iu);
    assert.match(
      payloadBindingConstraint,
      /jsonb_array_length\("?artifact_payloads"?\)\s*=\s*jsonb_array_length\("?artifact_manifest"?\)/iu,
    );

    const backupIndexes = await query<{
      index_name: string;
      index_definition: string;
    }>(
      prisma,
      `
        SELECT indexname AS index_name, indexdef AS index_definition
        FROM pg_indexes
        WHERE schemaname = 'public'
          AND tablename = 'backup_generations'
      `,
    );
    const backupIndexesByName = new Map(
      backupIndexes.map(({ index_name: indexName, index_definition: indexDefinition }) => [
        indexName,
        indexDefinition,
      ]),
    );
    const expectedBackupIndexes = [
      [
        "backup_generations_project_id_status_captured_at_idx",
        /backup_generations.*\(project_id, status, captured_at\)/iu,
      ],
      [
        "backup_generations_project_id_consistency_point_idx",
        /backup_generations.*\(project_id, consistency_point\)/iu,
      ],
      [
        "backup_generations_restore_generation_status_idx",
        /backup_generations.*\(restore_generation, status\)/iu,
      ],
      [
        "backup_generations_project_id_backup_generation_id_key",
        /backup_generations.*\(project_id, backup_generation_id\)/iu,
      ],
    ] as const;
    for (const [indexName, definitionPattern] of expectedBackupIndexes) {
      const indexDefinition = backupIndexesByName.get(indexName);
      assert.ok(indexDefinition, `missing backup generation index: ${indexName}`);
      assert.match(indexDefinition, /CREATE (?:UNIQUE )?INDEX/iu);
      assert.match(indexDefinition, definitionPattern);
    }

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

    const providerPermissionColumns = await query<{
      table_name: string;
      column_name: string;
    }>(
      prisma,
      `
        SELECT table_name, column_name
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name IN (
            'project_provider_permissions',
            'runner_provider_account_permissions',
            'execution_policy_snapshots'
          )
        ORDER BY table_name, column_name
      `,
    );
    const expectedProviderPermissionColumns = [
      { table_name: "execution_policy_snapshots", column_name: "execution_policy_snapshot_id" },
      { table_name: "execution_policy_snapshots", column_name: "project_id" },
      { table_name: "execution_policy_snapshots", column_name: "execution_id" },
      { table_name: "execution_policy_snapshots", column_name: "runner_owner_user_id" },
      { table_name: "execution_policy_snapshots", column_name: "provider_id" },
      { table_name: "execution_policy_snapshots", column_name: "adapter_id" },
      { table_name: "execution_policy_snapshots", column_name: "account_id" },
      { table_name: "execution_policy_snapshots", column_name: "project_provider_permission_id" },
      { table_name: "execution_policy_snapshots", column_name: "runner_provider_account_permission_id" },
      { table_name: "execution_policy_snapshots", column_name: "policy_version" },
      { table_name: "execution_policy_snapshots", column_name: "project_permission_version" },
      { table_name: "execution_policy_snapshots", column_name: "runner_owner_permission_version" },
      { table_name: "execution_policy_snapshots", column_name: "created_at" },
      { table_name: "project_provider_permissions", column_name: "project_provider_permission_id" },
      { table_name: "project_provider_permissions", column_name: "project_id" },
      { table_name: "project_provider_permissions", column_name: "provider_id" },
      { table_name: "project_provider_permissions", column_name: "adapter_id" },
      { table_name: "project_provider_permissions", column_name: "status" },
      { table_name: "project_provider_permissions", column_name: "authorized_by_user_id" },
      { table_name: "project_provider_permissions", column_name: "authorized_at" },
      { table_name: "project_provider_permissions", column_name: "version" },
      { table_name: "project_provider_permissions", column_name: "created_at" },
      { table_name: "project_provider_permissions", column_name: "updated_at" },
      { table_name: "runner_provider_account_permissions", column_name: "runner_provider_account_permission_id" },
      { table_name: "runner_provider_account_permissions", column_name: "project_id" },
      { table_name: "runner_provider_account_permissions", column_name: "owner_user_id" },
      { table_name: "runner_provider_account_permissions", column_name: "provider_id" },
      { table_name: "runner_provider_account_permissions", column_name: "account_id" },
      { table_name: "runner_provider_account_permissions", column_name: "status" },
      { table_name: "runner_provider_account_permissions", column_name: "authorized_at" },
      { table_name: "runner_provider_account_permissions", column_name: "version" },
      { table_name: "runner_provider_account_permissions", column_name: "created_at" },
      { table_name: "runner_provider_account_permissions", column_name: "updated_at" },
    ];
    const sortColumns = (
      columns: Array<{ table_name: string; column_name: string }>,
    ): Array<{ table_name: string; column_name: string }> =>
      columns.sort((left, right) =>
        `${left.table_name}.${left.column_name}`.localeCompare(
          `${right.table_name}.${right.column_name}`,
        ),
      );
    assert.deepEqual(sortColumns(providerPermissionColumns), sortColumns(expectedProviderPermissionColumns));
    assert.equal(
      providerPermissionColumns.some(({ column_name: columnName }) =>
        /token|secret|credential|api[_-]?key/iu.test(columnName),
      ),
      false,
    );

    const providerPermissionIndexes = await query<{
      index_name: string;
      index_definition: string;
    }>(
      prisma,
      `
        SELECT indexname AS index_name, indexdef AS index_definition
        FROM pg_indexes
        WHERE schemaname = 'public'
          AND tablename IN (
            'project_provider_permissions',
            'runner_provider_account_permissions',
            'execution_policy_snapshots'
          )
      `,
    );
    const indexesByName = new Map(
      providerPermissionIndexes.map(({ index_name: indexName, index_definition: indexDefinition }) => [
        indexName,
        indexDefinition,
      ]),
    );
    const expectedProviderPermissionIndexes = [
      [
        "project_provider_permissions_project_id_provider_id_adapter_key",
        /project_provider_permissions.*\(project_id, provider_id, adapter_id\)/iu,
      ],
      [
        "runner_provider_account_permissions_project_id_owner_user_i_key",
        /runner_provider_account_permissions.*\(project_id, owner_user_id, provider_id, account_id\)/iu,
      ],
      [
        "execution_policy_snapshots_project_id_execution_id_key",
        /execution_policy_snapshots.*\(project_id, execution_id\)/iu,
      ],
      [
        "project_provider_permissions_project_id_project_provider_pe_key",
        /project_provider_permissions.*\(project_id, project_provider_permission_id\)/iu,
      ],
      [
        "runner_provider_account_permissions_project_id_runner_provi_key",
        /runner_provider_account_permissions.*\(project_id, runner_provider_account_permission_id\)/iu,
      ],
    ] as const;
    for (const [indexName, definitionPattern] of expectedProviderPermissionIndexes) {
      const indexDefinition = indexesByName.get(indexName);
      assert.ok(indexDefinition, `missing provider permission index: ${indexName}`);
      assert.match(indexDefinition, /CREATE UNIQUE INDEX/iu);
      assert.match(indexDefinition, definitionPattern);
    }

    const providerPermissionForeignKeys = await query<{
      constraint_name: string;
      definition: string;
    }>(
      prisma,
      `
        SELECT conname AS constraint_name, pg_get_constraintdef(oid) AS definition
        FROM pg_constraint
        WHERE contype = 'f'
          AND conrelid IN (
            'project_provider_permissions'::regclass,
            'runner_provider_account_permissions'::regclass,
            'execution_policy_snapshots'::regclass
          )
      `,
    );
    const foreignKeysByName = new Map(
      providerPermissionForeignKeys.map(({ constraint_name: constraintName, definition }) => [
        constraintName,
        definition,
      ]),
    );
    const expectedProviderPermissionForeignKeys = [
      [
        "project_provider_permissions_project_id_fkey",
        /FOREIGN KEY \(project_id\) REFERENCES projects\s*\(project_id\)/iu,
      ],
      [
        "project_provider_permissions_authorized_by_user_id_fkey",
        /FOREIGN KEY \(authorized_by_user_id\) REFERENCES users\s*\(user_id\)/iu,
      ],
      [
        "runner_provider_account_permissions_owner_user_id_fkey",
        /FOREIGN KEY \(owner_user_id\) REFERENCES users\s*\(user_id\)/iu,
      ],
      [
        "runner_provider_account_permissions_project_id_fkey",
        /FOREIGN KEY \(project_id\) REFERENCES projects\s*\(project_id\)/iu,
      ],
      [
        "execution_policy_snapshots_project_id_fkey",
        /FOREIGN KEY \(project_id\) REFERENCES projects\s*\(project_id\)/iu,
      ],
      [
        "execution_policy_snapshots_execution_fkey",
        /FOREIGN KEY \(project_id, execution_id\) REFERENCES executions\s*\(project_id, execution_id\)/iu,
      ],
      [
        "execution_policy_snapshots_owner_fkey",
        /FOREIGN KEY \(runner_owner_user_id\) REFERENCES users\s*\(user_id\)/iu,
      ],
      [
        "execution_policy_snapshots_project_permission_scope_fkey",
        /FOREIGN KEY \(project_id, project_provider_permission_id\) REFERENCES project_provider_permissions\s*\(project_id, project_provider_permission_id\)/iu,
      ],
      [
        "execution_policy_snapshots_owner_permission_scope_fkey",
        /FOREIGN KEY \(project_id, runner_provider_account_permission_id\) REFERENCES runner_provider_account_permissions\s*\(project_id, runner_provider_account_permission_id\)/iu,
      ],
    ] as const;
    for (const [constraintName, definitionPattern] of expectedProviderPermissionForeignKeys) {
      const definition = foreignKeysByName.get(constraintName);
      assert.ok(definition, `missing provider permission foreign key: ${constraintName}`);
      assert.match(definition, definitionPattern);
    }

    const providerPermissionChecks = await query<{ constraint_name: string }>(
      prisma,
      `
        SELECT conname AS constraint_name
        FROM pg_constraint
        WHERE contype = 'c'
          AND conrelid IN (
            'project_provider_permissions'::regclass,
            'runner_provider_account_permissions'::regclass,
            'execution_policy_snapshots'::regclass
          )
      `,
    );
    assert.deepEqual(
      providerPermissionChecks
        .map(({ constraint_name: constraintName }) => constraintName)
        .sort(),
      [
        "project_provider_permissions_status_check",
        "project_provider_permissions_version_check",
        "runner_provider_account_permissions_status_check",
        "runner_provider_account_permissions_version_check",
        "execution_policy_snapshots_project_version_check",
        "execution_policy_snapshots_owner_version_check",
      ].sort(),
    );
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
