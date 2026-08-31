import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { PrismaClient } from "@prisma/client";

import {
  createTaskContractRepository,
  TaskContractRepositoryError,
  TASK_CONTRACT_REPOSITORY_EVIDENCE_SCOPE_VIOLATION_CODE,
  TASK_CONTRACT_REPOSITORY_PROJECT_SCOPE_VIOLATION_CODE,
  TASK_CONTRACT_REPOSITORY_REPOSITORY_SCOPE_VIOLATION_CODE,
} from "@/src/control-server/persistence/task-contract-repository.js";
import { createProjectContext } from "@/src/control-server/persistence/project-context.js";
import {
  TaskContractValidationError,
  validateTaskContract,
} from "@/src/control-server/task-contract/task-contract-schema.js";

const integrationOptIn = process.env.RUN_DATABASE_INTEGRATION === "1";
const testDatabaseUrl = process.env.TEST_DATABASE_URL?.trim();
const localHosts = new Set(["localhost", "127.0.0.1", "::1"]);
const DATABASE_CONFIGURATION_ERROR_CODE =
  "AWOP_03_04_D1_DATABASE_CONFIGURATION_INVALID" as const;
const DATABASE_OPERATION_ERROR_CODE = "DATABASE_OPERATION_FAILED" as const;

class SafeConfigurationError extends Error {
  readonly code = DATABASE_CONFIGURATION_ERROR_CODE;

  constructor() {
    super("AWOP-03-04-D1 database configuration is invalid.");
    this.name = "SafeConfigurationError";
  }
}

class SafeDatabaseError extends Error {
  constructor(readonly code: typeof DATABASE_OPERATION_ERROR_CODE) {
    super("AWOP-03-04-D1 database operation failed.");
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

const configurationError =
  integrationOptIn && !isDedicatedTestDatabaseUrl(testDatabaseUrl)
    ? new SafeConfigurationError()
    : undefined;
const databaseIntegrationAvailable =
  integrationOptIn && configurationError === undefined;

let prisma: PrismaClient | undefined;

function database(): PrismaClient {
  if (prisma === undefined) {
    throw new SafeDatabaseError(DATABASE_OPERATION_ERROR_CODE);
  }
  return prisma;
}

async function execute(statement: string, ...values: unknown[]): Promise<void> {
  try {
    await database().$executeRawUnsafe(statement, ...values);
  } catch {
    throw new SafeDatabaseError(DATABASE_OPERATION_ERROR_CODE);
  }
}

before(async () => {
  if (configurationError !== undefined) throw configurationError;
  if (!databaseIntegrationAvailable || testDatabaseUrl === undefined) return;

  prisma = new PrismaClient({
    datasources: { db: { url: testDatabaseUrl } },
  });
  try {
    await prisma.$connect();
  } catch {
    throw new SafeDatabaseError(DATABASE_OPERATION_ERROR_CODE);
  }
});

after(async () => {
  try {
    await prisma?.$disconnect();
  } catch {
    throw new SafeDatabaseError(DATABASE_OPERATION_ERROR_CODE);
  }
});

let fixtureSequence = 0;
let githubSequence = 0n;

type Fixtures = Readonly<{
  prefix: string;
  ownerUserId: string;
  foreignRequesterUserId: string;
  projectA: string;
  projectB: string;
  repositoryA: string;
  repositoryA2: string;
  repositoryB: string;
  requestA: string;
  requestB: string;
  requestTarget: string;
  requestWithForeignRequester: string;
  seedContractRootA: string;
  seedContractRootB: string;
  seedContractVersionA: string;
  seedContractVersionB: string;
  contractRoot: string;
  contractVersion: string;
  taskPlanA: string;
  taskPlanB: string;
  taskA: string;
  taskB: string;
  evidenceA: string;
  evidenceB: string;
}>;

function createFixtures(): Fixtures {
  fixtureSequence += 1;
  const prefix = `awop-03-04-d1-${process.pid}-${Date.now()}-${fixtureSequence}`;
  const id = (kind: string): string => `${prefix}-${kind}`;
  return {
    prefix,
    ownerUserId: id("owner"),
    foreignRequesterUserId: id("foreign-requester"),
    projectA: id("project-a"),
    projectB: id("project-b"),
    repositoryA: id("repository-a"),
    repositoryA2: id("repository-a2"),
    repositoryB: id("repository-b"),
    requestA: id("request-a"),
    requestB: id("request-b"),
    requestTarget: id("request-target"),
    requestWithForeignRequester: id("request-foreign-requester"),
    seedContractRootA: id("seed-contract-root-a"),
    seedContractRootB: id("seed-contract-root-b"),
    seedContractVersionA: id("seed-contract-version-a"),
    seedContractVersionB: id("seed-contract-version-b"),
    contractRoot: id("contract-root"),
    contractVersion: id("contract-version"),
    taskPlanA: id("task-plan-a"),
    taskPlanB: id("task-plan-b"),
    taskA: id("task-a"),
    taskB: id("task-b"),
    evidenceA: id("evidence-a"),
    evidenceB: id("evidence-b"),
  };
}

function json(value: unknown): string {
  const serialized = JSON.stringify(value);
  assert.notEqual(serialized, undefined);
  return serialized;
}

function nextGithubId(): bigint {
  githubSequence += 1n;
  return BigInt(Date.now()) * 1_000_000n + BigInt(process.pid) * 1_000n + githubSequence;
}

async function insertFixtures(fixtures: Fixtures): Promise<void> {
  for (const userId of [
    fixtures.ownerUserId,
    fixtures.foreignRequesterUserId,
  ] as const) {
    await execute(
      `
        INSERT INTO users (
          user_id, github_numeric_id, github_account_name, updated_at
        ) VALUES ($1, $2, $3, CURRENT_TIMESTAMP)
      `,
      userId,
      nextGithubId(),
      userId,
    );
  }

  for (const projectId of [fixtures.projectA, fixtures.projectB] as const) {
    await execute(
      `
        INSERT INTO projects (project_id, name, created_by_user_id, updated_at)
        VALUES ($1, $2, $3, CURRENT_TIMESTAMP)
      `,
      projectId,
      projectId,
      fixtures.ownerUserId,
    );
  }

  for (const [projectId, requestId, requesterUserId] of [
    [fixtures.projectA, fixtures.requestA, fixtures.ownerUserId],
    [fixtures.projectB, fixtures.requestB, fixtures.ownerUserId],
    [fixtures.projectA, fixtures.requestTarget, fixtures.ownerUserId],
    [
      fixtures.projectA,
      fixtures.requestWithForeignRequester,
      fixtures.foreignRequesterUserId,
    ],
  ] as const) {
    await execute(
      `
        INSERT INTO requests (
          request_id, project_id, requester_user_id, status, updated_at
        ) VALUES ($1, $2, $3, 'AWAITING_REQUESTER_APPROVAL', CURRENT_TIMESTAMP)
      `,
      requestId,
      projectId,
      requesterUserId,
    );
  }

  for (const [projectId, rootId, versionId, requestId] of [
    [
      fixtures.projectA,
      fixtures.seedContractRootA,
      fixtures.seedContractVersionA,
      fixtures.requestA,
    ],
    [
      fixtures.projectB,
      fixtures.seedContractRootB,
      fixtures.seedContractVersionB,
      fixtures.requestB,
    ],
  ] as const) {
    await execute(
      `
        INSERT INTO contract_roots (
          contract_root_id, project_id, request_id, requester_user_id
        ) VALUES ($1, $2, $3, $4)
      `,
      rootId,
      projectId,
      requestId,
      fixtures.ownerUserId,
    );
    await execute(
      `
        INSERT INTO contract_versions (
          contract_version_id, project_id, contract_root_id, version_number,
          goal, acceptance_criteria, scope, forbidden_scope, constraints,
          non_goals, validation_requirements, known_risks,
          human_gate_conditions, evidence_refs, content_digest,
          created_by_user_id
        ) VALUES (
          $1, $2, $3, 1, $4, $5::jsonb, $6::jsonb, $7::jsonb, $8::jsonb,
          $9::jsonb, $10::jsonb, $11::jsonb, $12::jsonb, $13::jsonb, $14, $15
        )
      `,
      versionId,
      projectId,
      rootId,
      "Fixture contract used only to satisfy the Task foreign key.",
      json(["The fixture is isolated."]),
      json([]),
      json([]),
      json([]),
      json([]),
      json(["Fixture setup completes."]),
      json([]),
      json([]),
      json([]),
      `sha256:${versionId}`,
      fixtures.ownerUserId,
    );
  }

  await execute(
    `
      INSERT INTO task_plans (
        task_plan_id, project_id, request_id, approved_contract_version_id,
        revision_number, status, scope, created_by_user_id, updated_at
      ) VALUES ($1, $2, $3, $4, 1, 'READY', $5::jsonb, $6, CURRENT_TIMESTAMP)
    `,
    fixtures.taskPlanA,
    fixtures.projectA,
    fixtures.requestA,
    fixtures.seedContractVersionA,
    json([]),
    fixtures.ownerUserId,
  );
  await execute(
    `
      INSERT INTO task_plans (
        task_plan_id, project_id, request_id, approved_contract_version_id,
        revision_number, status, scope, created_by_user_id, updated_at
      ) VALUES ($1, $2, $3, $4, 1, 'READY', $5::jsonb, $6, CURRENT_TIMESTAMP)
    `,
    fixtures.taskPlanB,
    fixtures.projectB,
    fixtures.requestB,
    fixtures.seedContractVersionB,
    json([]),
    fixtures.ownerUserId,
  );

  for (const [repositoryId, projectId, commitSha] of [
    [fixtures.repositoryA, fixtures.projectA, "commit-a"],
    [fixtures.repositoryA2, fixtures.projectA, "commit-a2"],
    [fixtures.repositoryB, fixtures.projectB, "commit-b"],
  ] as const) {
    await execute(
      `
        INSERT INTO repositories (
          repository_id, project_id, normalized_identifier, base_branch,
          current_commit_sha, status, created_by_user_id, updated_at
        ) VALUES ($1, $2, $3, 'main', $4, 'ACTIVE', $5, CURRENT_TIMESTAMP)
      `,
      repositoryId,
      projectId,
      repositoryId,
      commitSha,
      fixtures.ownerUserId,
    );
  }

  for (const [taskId, projectId, taskPlanId] of [
    [fixtures.taskA, fixtures.projectA, fixtures.taskPlanA],
    [fixtures.taskB, fixtures.projectB, fixtures.taskPlanB],
  ] as const) {
    await execute(
      `
        INSERT INTO tasks (
          task_id, project_id, task_plan_id, title, task_kind, display_state,
          scope, created_by_user_id, updated_at
        ) VALUES ($1, $2, $3, $4, 'IMPLEMENT', 'READY', $5::jsonb, $6, CURRENT_TIMESTAMP)
      `,
      taskId,
      projectId,
      taskPlanId,
      taskId,
      json([]),
      fixtures.ownerUserId,
    );
  }

  for (const [evidenceId, projectId, taskId, summary] of [
    [fixtures.evidenceA, fixtures.projectA, fixtures.taskA, "same project"],
    [fixtures.evidenceB, fixtures.projectB, fixtures.taskB, "foreign project"],
  ] as const) {
    await execute(
      `
        INSERT INTO evidence (
          evidence_id, project_id, task_id, evidence_kind, source_kind,
          content_digest, safe_summary, status, restore_generation,
          created_by_user_id
        ) VALUES ($1, $2, $3, 'VALIDATION', 'SERVER', $4, $5::jsonb,
          'CONFIRMED', 0, $6)
      `,
      evidenceId,
      projectId,
      taskId,
      `sha256:${evidenceId}`,
      json({ summary }),
      fixtures.ownerUserId,
    );
  }
}

async function cleanupFixtures(fixtures: Fixtures): Promise<void> {
  const pattern = `${fixtures.prefix}-%`;
  const cleanupTables = [
    ["contract_repositories", "contract_version_id"],
    ["evidence", "evidence_id"],
    ["tasks", "task_id"],
    ["task_plans", "task_plan_id"],
    ["contract_versions", "contract_version_id"],
    ["contract_roots", "contract_root_id"],
    ["requests", "request_id"],
    ["repositories", "repository_id"],
    ["projects", "project_id"],
    ["users", "user_id"],
  ] as const;

  for (const [table, idColumn] of cleanupTables) {
    await execute(
      `DELETE FROM "${table}" WHERE "${idColumn}" LIKE $1`,
      pattern,
    );
  }
}

async function withFixtures(
  operation: (fixtures: Fixtures) => Promise<void>,
): Promise<void> {
  const fixtures = createFixtures();
  try {
    await insertFixtures(fixtures);
    await operation(fixtures);
  } finally {
    await cleanupFixtures(fixtures);
  }
}

function validContract(
  fixtures: Fixtures,
  overrides: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    goal: "Persist the Task Contract within one Project.",
    acceptanceCriteria: ["The saved contract can be read back."],
    projectId: fixtures.projectA,
    repositoryIds: [fixtures.repositoryA],
    scope: [{ repositoryId: fixtures.repositoryA, path: "src" }],
    forbiddenScope: [{ repositoryId: fixtures.repositoryA, path: "prisma" }],
    constraints: ["Use the existing persistence tables."],
    nonGoals: ["Changing unrelated files."],
    validationRequirements: [{ kind: "TEST", target: "D1 integration" }],
    knownRisks: ["A foreign reference must be rejected."],
    humanGateConditions: ["Requester approval remains separate."],
    evidenceRefs: [fixtures.evidenceA],
    ...overrides,
  };
}

function createInput(
  fixtures: Fixtures,
  projectContext: ReturnType<typeof createProjectContext>,
  contract: Record<string, unknown>,
): {
  projectContext: ReturnType<typeof createProjectContext>;
  contract: Record<string, unknown>;
  contractRootId: string;
  requestId: string;
  requesterUserId: string;
  contractVersionId: string;
  versionNumber: number;
  contentDigest: string;
  scopeDigest: string;
  createdByUserId: string;
  createdAt: Date;
} {
  return {
    projectContext,
    contract,
    contractRootId: fixtures.contractRoot,
    requestId: fixtures.requestTarget,
    requesterUserId: fixtures.ownerUserId,
    contractVersionId: fixtures.contractVersion,
    versionNumber: 1,
    contentDigest: `sha256:${fixtures.contractVersion}-content`,
    scopeDigest: `sha256:${fixtures.contractVersion}-scope`,
    createdByUserId: fixtures.ownerUserId,
    createdAt: new Date("2026-08-31T00:00:00.000Z"),
  };
}

async function expectRepositoryError(
  operation: () => Promise<unknown>,
  code: string,
  field: string,
  disallowedValue: string,
): Promise<void> {
  let caught: unknown;
  try {
    await operation();
  } catch (error: unknown) {
    caught = error;
  }
  assert.ok(caught instanceof TaskContractRepositoryError);
  assert.equal(caught.code, code);
  assert.equal(caught.field, field);
  assert.doesNotMatch(caught.message, new RegExp(disallowedValue));
}

function integrationTest(
  name: string,
  operation: () => Promise<void>,
): void {
  test(name, { skip: !databaseIntegrationAvailable }, operation);
}

integrationTest(
  "persists the D0 Task Contract and reads its scoped associations back",
  async () => {
    await withFixtures(async (fixtures) => {
      const projectContext = createProjectContext(fixtures.projectA);
      const contract = validContract(fixtures);
      const repository = createTaskContractRepository(database());

      const created = await repository.create(
        createInput(fixtures, projectContext, contract),
      );
      assert.deepEqual(created.contract, validateTaskContract(contract));
      assert.equal(created.projectId, fixtures.projectA);
      assert.equal(created.contractRootId, fixtures.contractRoot);
      assert.equal(created.requestId, fixtures.requestTarget);
      assert.equal(created.contractVersionId, fixtures.contractVersion);
      assert.equal(created.versionNumber, 1);
      assert.equal(created.contentDigest, `sha256:${fixtures.contractVersion}-content`);
      assert.deepEqual(
        created.repositories.map((row) => ({
          repositoryId: row.repositoryId,
          baseBranch: row.baseBranch,
          baseCommitSha: row.baseCommitSha,
          scopeDigest: row.scopeDigest,
        })),
        [
          {
            repositoryId: fixtures.repositoryA,
            baseBranch: "main",
            baseCommitSha: "commit-a",
            scopeDigest: `sha256:${fixtures.contractVersion}-scope`,
          },
        ],
      );

      const storedVersion = await database().contractVersion.findUnique({
        where: { contractVersionId: fixtures.contractVersion },
      });
      assert.ok(storedVersion);
      assert.equal(storedVersion.projectId, fixtures.projectA);
      assert.deepEqual(storedVersion.scope, contract.scope);
      assert.deepEqual(storedVersion.forbiddenScope, contract.forbiddenScope);
      assert.deepEqual(storedVersion.evidenceRefs, contract.evidenceRefs);

      const storedRepositories = await database().contractRepository.findMany({
        where: { contractVersionId: fixtures.contractVersion },
      });
      assert.equal(storedRepositories.length, 1);
      assert.equal(storedRepositories[0]?.projectId, fixtures.projectA);
      assert.equal(storedRepositories[0]?.repositoryId, fixtures.repositoryA);

      const read = await repository.read({
        projectContext,
        contractVersionId: fixtures.contractVersion,
      });
      assert.deepEqual(read, created);

      const foreignRead = await repository.read({
        projectContext: createProjectContext(fixtures.projectB),
        contractVersionId: fixtures.contractVersion,
      });
      assert.equal(foreignRead, null);
    });
  },
);

integrationTest(
  "rejects a ContractRoot requester that differs from its Request requester before persistence",
  async () => {
    await withFixtures(async (fixtures) => {
      const projectContext = createProjectContext(fixtures.projectA);
      const repository = createTaskContractRepository(database());
      const contract = validContract(fixtures);
      const input = createInput(fixtures, projectContext, contract);
      input.requestId = fixtures.requestWithForeignRequester;

      await expectRepositoryError(
        () => repository.create(input),
        TASK_CONTRACT_REPOSITORY_PROJECT_SCOPE_VIOLATION_CODE,
        "requesterUserId",
        fixtures.foreignRequesterUserId,
      );
      assert.equal(
        await database().contractVersion.count({
          where: { contractVersionId: fixtures.contractVersion },
        }),
        0,
      );
      assert.equal(
        await database().contractRoot.count({
          where: { contractRootId: fixtures.contractRoot },
        }),
        0,
      );
    });
  },
);

integrationTest(
  "rejects a Repository reference from another Project before persistence",
  async () => {
    await withFixtures(async (fixtures) => {
      const projectContext = createProjectContext(fixtures.projectA);
      const repository = createTaskContractRepository(database());
      const contract = validContract(fixtures, {
        repositoryIds: [fixtures.repositoryA, fixtures.repositoryB],
      });

      await expectRepositoryError(
        () => repository.create(createInput(fixtures, projectContext, contract)),
        TASK_CONTRACT_REPOSITORY_REPOSITORY_SCOPE_VIOLATION_CODE,
        "repositoryIds",
        fixtures.repositoryB,
      );
      assert.equal(
        await database().contractVersion.count({
          where: { contractVersionId: fixtures.contractVersion },
        }),
        0,
      );
      assert.equal(
        await database().contractRoot.count({
          where: { contractRootId: fixtures.contractRoot },
        }),
        0,
      );
    });
  },
);

integrationTest(
  "rejects Evidence references from another Project before persistence",
  async () => {
    await withFixtures(async (fixtures) => {
      const projectContext = createProjectContext(fixtures.projectA);
      const repository = createTaskContractRepository(database());
      const contract = validContract(fixtures, {
        evidenceRefs: [fixtures.evidenceB],
      });

      await expectRepositoryError(
        () => repository.create(createInput(fixtures, projectContext, contract)),
        TASK_CONTRACT_REPOSITORY_EVIDENCE_SCOPE_VIOLATION_CODE,
        "evidenceRefs",
        fixtures.evidenceB,
      );
      assert.equal(
        await database().contractVersion.count({
          where: { contractVersionId: fixtures.contractVersion },
        }),
        0,
      );
    });
  },
);

integrationTest(
  "rejects an allowed and forbidden range conflict before any DB write",
  async () => {
    await withFixtures(async (fixtures) => {
      const projectContext = createProjectContext(fixtures.projectA);
      const repository = createTaskContractRepository(database());
      const contract = validContract(fixtures, {
        forbiddenScope: [{ repositoryId: fixtures.repositoryA, path: "src" }],
      });

      let caught: unknown;
      try {
        await repository.create(createInput(fixtures, projectContext, contract));
      } catch (error: unknown) {
        caught = error;
      }
      assert.ok(caught instanceof TaskContractValidationError);
      assert.equal(caught.code, "SCOPE_CONFLICT");
      assert.equal(caught.field, "scope");
      assert.equal(
        await database().contractVersion.count({
          where: { contractVersionId: fixtures.contractVersion },
        }),
        0,
      );
    });
  },
);

integrationTest(
  "does not infer allowed scope from an unrelated contract field",
  async () => {
    await withFixtures(async (fixtures) => {
      const projectContext = createProjectContext(fixtures.projectA);
      const repository = createTaskContractRepository(database());
      const contract = validContract(fixtures, {
        unrelatedChanges: ["prisma/schema.prisma"],
      });

      let caught: unknown;
      try {
        await repository.create(createInput(fixtures, projectContext, contract));
      } catch (error: unknown) {
        caught = error;
      }
      assert.ok(caught instanceof TaskContractValidationError);
      assert.equal(caught.code, "INVALID_FIELD");
      assert.equal(
        await database().contractVersion.count({
          where: { contractVersionId: fixtures.contractVersion },
        }),
        0,
      );
    });
  },
);
