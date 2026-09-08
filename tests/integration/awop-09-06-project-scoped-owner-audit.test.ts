import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { Prisma, PrismaClient } from "@prisma/client";

import {
  createProviderPermissionPolicySnapshot,
  evaluateProviderPermission,
  revalidateProviderPermissionPolicy,
} from "@/src/control-server/provider-permission.js";
import {
  validateProviderPermissionAuditAppendInput,
  type AuditEventRecord,
  type ProviderPermissionAuditAppendInput,
  type ProviderPermissionAuditAppendPort,
} from "@/src/control-server/audit/audit-event-contract.js";
import { createProjectContext } from "@/src/control-server/persistence/project-context.js";
import { ExecutionPolicySnapshotRepository } from "@/src/control-server/persistence/provider-permission/execution-policy-snapshot-repository.js";
import { ProviderPermissionRepository } from "@/src/control-server/persistence/provider-permission-repository.js";

const integrationOptIn = process.env.RUN_DATABASE_INTEGRATION === "1";
const testDatabaseUrl = process.env.TEST_DATABASE_URL?.trim();
const localHosts = new Set(["localhost", "127.0.0.1", "::1"]);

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

const databaseConfigurationValid = isDedicatedTestDatabaseUrl(testDatabaseUrl);
const databaseIntegrationAvailable =
  integrationOptIn && databaseConfigurationValid;

type DatabaseClient = PrismaClient | Prisma.TransactionClient;

type ExecutionFixture = Readonly<{
  projectId: string;
  runnerId: string;
  runnerSessionId: string;
  requestId: string;
  contractRootId: string;
  contractVersionId: string;
  taskPlanId: string;
  taskId: string;
  claimId: string;
  executionId: string;
}>;

let prisma: PrismaClient | undefined;
let fixtureSequence = 0;
let fixtureUserId: string | undefined;
const fixtureProjectIds: string[] = [];
let executionFixture: ExecutionFixture | undefined;

function database(): PrismaClient {
  if (prisma === undefined) {
    throw new Error("Project-scoped owner integration is disabled.");
  }
  return prisma;
}

async function execute(
  client: DatabaseClient,
  statement: string,
  ...values: unknown[]
): Promise<number> {
  return client.$executeRawUnsafe(statement, ...values);
}

function nextId(kind: string): string {
  fixtureSequence += 1;
  return `awop-09-06-r2-${process.pid}-${fixtureSequence}-${kind}`;
}

function projectAuthorization(
  projectContext: unknown,
  projectId: string,
  actorUserId: string,
): Record<string, unknown> {
  return {
    outcome: "ALLOWED",
    projectContext,
    projectId,
    userId: actorUserId,
    roleKey: "PROJECT_ADMIN",
    operationKey: "PROJECT_SETTINGS_MANAGE",
    permissionVersion: 0,
  };
}

/** A small DB-backed test adapter that exercises the existing append port. */
class DatabaseAuditPort implements ProviderPermissionAuditAppendPort {
  async appendProviderPermission(
    transaction: Prisma.TransactionClient,
    input: ProviderPermissionAuditAppendInput,
  ): Promise<AuditEventRecord> {
    const validated = validateProviderPermissionAuditAppendInput(input);
    const latest = await transaction.auditEvent.findFirst({
      where: { projectId: validated.projectId },
      orderBy: { sequence: "desc" },
      select: { sequence: true },
    });
    const sequence = latest === null ? 0n : BigInt(latest.sequence) + 1n;
    await transaction.auditEvent.create({
      data: {
        auditEventId: validated.auditEventId,
        projectId: validated.projectId,
        sequence,
        actorKind: validated.actorKind,
        actorId: validated.actorId,
        subjectKind: validated.subjectKind,
        subjectId: validated.subjectId,
        ...(validated.executionId === undefined
          ? {}
          : { executionId: validated.executionId }),
        eventKind: validated.eventKind,
        outcome: validated.outcome,
        payloadDigest: validated.payloadDigest,
        ...(validated.safeMetadata === undefined
          ? {}
          : { safeMetadata: { ...validated.safeMetadata } }),
        restoreGeneration: BigInt(validated.restoreGeneration),
        createdAt: validated.createdAt,
      },
    });
    return Object.freeze({ ...validated, sequence });
  }
}

test("a Runner Owner permission from Project A cannot authorize Project B", () => {
  const projectPermission = {
    projectProviderPermissionId: "permission-project-a",
    projectId: "project-a",
    providerId: "provider-codex",
    adapterId: "adapter-codex-cli",
    status: "ALLOWED",
    authorizedByUserId: "project-admin",
    authorizedAt: new Date("2026-09-08T00:00:00.000Z"),
    version: 0,
    createdAt: new Date("2026-09-08T00:00:00.000Z"),
    updatedAt: new Date("2026-09-08T00:00:00.000Z"),
  };
  const ownerPermission = {
    runnerProviderAccountPermissionId: "permission-owner-a",
    projectId: "project-a",
    ownerUserId: "runner-owner",
    providerId: "provider-codex",
    accountId: "account-local-runner",
    status: "ALLOWED",
    authorizedAt: new Date("2026-09-08T00:00:00.000Z"),
    version: 0,
    createdAt: new Date("2026-09-08T00:00:00.000Z"),
    updatedAt: new Date("2026-09-08T00:00:00.000Z"),
  };
  const decision = evaluateProviderPermission({
    projectId: "project-b",
    runnerOwnerUserId: "runner-owner",
    providerId: "provider-codex",
    adapterId: "adapter-codex-cli",
    accountId: "account-local-runner",
    projectPermission: { ...projectPermission, projectId: "project-b" },
    runnerOwnerPermission: ownerPermission,
  });
  assert.equal(decision.outcome, "DENIED");
  if (decision.outcome === "DENIED") {
    assert.equal(decision.reason, "RUNNER_OWNER_PROJECT_MISMATCH");
  }
});

before(async () => {
  if (!databaseIntegrationAvailable) return;
  prisma = new PrismaClient({
    datasources: { db: { url: testDatabaseUrl } },
  });
  await prisma.$connect();
  fixtureUserId = nextId("user");
  await prisma.user.create({
    data: {
      userId: fixtureUserId,
      githubNumericId:
        BigInt(Date.now()) * 1_000_000n + BigInt(process.pid % 100_000),
      githubAccountName: nextId("github"),
      displayName: "AWOP project-scoped owner integration",
    },
  });
  for (const name of ["a", "b"]) {
    const projectId = nextId(`project-${name}`);
    fixtureProjectIds.push(projectId);
    await prisma.project.create({
      data: {
        projectId,
        name: `AWOP project-scoped owner ${name}`,
        createdByUserId: fixtureUserId,
      },
    });
  }

  const projectId = fixtureProjectIds[0];
  const userId = fixtureUserId;
  if (projectId === undefined || userId === undefined) {
    throw new Error("Project-scoped owner fixture setup failed.");
  }
  const fixture: ExecutionFixture = {
    projectId,
    runnerId: nextId("runner"),
    runnerSessionId: nextId("runner-session"),
    requestId: nextId("request"),
    contractRootId: nextId("contract-root"),
    contractVersionId: nextId("contract-version"),
    taskPlanId: nextId("task-plan"),
    taskId: nextId("task"),
    claimId: nextId("claim"),
    executionId: nextId("execution"),
  };
  executionFixture = fixture;
  const generations = await database().$queryRaw<Array<{ generation: bigint }>>`
    SELECT generation
    FROM restore_generations
    WHERE is_current = TRUE
    LIMIT 1
  `;
  const currentGeneration = generations[0]?.generation;
  if (currentGeneration === undefined) {
    throw new Error("The test database has no current restore generation.");
  }
  const timestamp = new Date("2026-09-08T00:00:00.000Z");
  const emptyObject = JSON.stringify({});
  const emptyArray = JSON.stringify([]);
  await database().$transaction(async (transaction) => {
    await execute(
      transaction,
      "INSERT INTO runners (runner_id, owner_user_id, display_name, platform, status, updated_at) VALUES ($1, $2, $3, 'MACOS', 'AVAILABLE', $4)",
      fixture.runnerId,
      userId,
      fixture.runnerId,
      timestamp,
    );
    await execute(
      transaction,
      "INSERT INTO runner_sessions (runner_session_id, runner_id, restore_generation, status, connected_at, last_heartbeat_at) VALUES ($1, $2, $3, 'CONNECTED', $4, $4)",
      fixture.runnerSessionId,
      fixture.runnerId,
      currentGeneration,
      timestamp,
    );
    await execute(
      transaction,
      "INSERT INTO requests (request_id, project_id, requester_user_id, status, updated_at) VALUES ($1, $2, $3, 'APPROVED', $4)",
      fixture.requestId,
      fixture.projectId,
      userId,
      timestamp,
    );
    await execute(
      transaction,
      "INSERT INTO contract_roots (contract_root_id, project_id, request_id, requester_user_id) VALUES ($1, $2, $3, $4)",
      fixture.contractRootId,
      fixture.projectId,
      fixture.requestId,
      userId,
    );
    await execute(
      transaction,
      "INSERT INTO contract_versions (contract_version_id, project_id, contract_root_id, version_number, goal, acceptance_criteria, scope, forbidden_scope, constraints, non_goals, validation_requirements, known_risks, human_gate_conditions, evidence_refs, content_digest, created_by_user_id) VALUES ($1, $2, $3, 1, 'R2 integration fixture', $4::jsonb, $4::jsonb, $4::jsonb, $4::jsonb, $4::jsonb, $4::jsonb, $4::jsonb, $4::jsonb, $5::jsonb, $6, $7)",
      fixture.contractVersionId,
      fixture.projectId,
      fixture.contractRootId,
      emptyObject,
      emptyArray,
      nextId("contract-digest"),
      userId,
    );
    await execute(
      transaction,
      "INSERT INTO task_plans (task_plan_id, project_id, request_id, approved_contract_version_id, revision_number, status, scope, created_by_user_id, updated_at) VALUES ($1, $2, $3, $4, 1, 'READY', $5::jsonb, $6, $7)",
      fixture.taskPlanId,
      fixture.projectId,
      fixture.requestId,
      fixture.contractVersionId,
      emptyObject,
      userId,
      timestamp,
    );
    await execute(
      transaction,
      "INSERT INTO tasks (task_id, project_id, task_plan_id, title, task_kind, display_state, scope, created_by_user_id, updated_at) VALUES ($1, $2, $3, 'R2 integration task', 'IMPLEMENT', 'READY', $4::jsonb, $5, $6)",
      fixture.taskId,
      fixture.projectId,
      fixture.taskPlanId,
      emptyObject,
      userId,
      timestamp,
    );
    await execute(
      transaction,
      "INSERT INTO claims (claim_id, project_id, task_id, assignee_user_id, runner_id, status, restore_generation, claimed_at) VALUES ($1, $2, $3, $4, $5, 'ACTIVE', $6, $7)",
      fixture.claimId,
      fixture.projectId,
      fixture.taskId,
      userId,
      fixture.runnerId,
      currentGeneration,
      timestamp,
    );
    await execute(
      transaction,
      "INSERT INTO executions (execution_id, project_id, task_id, claim_id, contract_version_id, runner_id, runner_session_id, restore_generation, attempt_number, status, internal_stage, started_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 1, 'RUNNING', NULL, $9)",
      fixture.executionId,
      fixture.projectId,
      fixture.taskId,
      fixture.claimId,
      fixture.contractVersionId,
      fixture.runnerId,
      fixture.runnerSessionId,
      currentGeneration,
      timestamp,
    );
  });
});

after(async () => {
  // Audit history and its FK-referenced fixture rows are intentionally retained.
  if (prisma !== undefined) await prisma.$disconnect();
});

test(
  "dedicated integration uses the loopback awop_test database",
  { skip: !integrationOptIn },
  () => {
    assert.equal(databaseConfigurationValid, true);
  },
);

test(
  "Migration 25 scopes owner permissions and snapshot permission foreign keys",
  { skip: !databaseIntegrationAvailable },
  async () => {
    const ownerColumns = await database().$queryRaw<
      Array<{ column_name: string }>
    >`
      SELECT column_name
      FROM information_schema.columns
      WHERE table_schema = current_schema()
        AND table_name = 'runner_provider_account_permissions'
      ORDER BY ordinal_position
    `;
    const ownerColumnNames = ownerColumns.map(
      ({ column_name: columnName }) => columnName,
    );
    assert.equal(ownerColumnNames.includes("project_id"), true);
    assert.equal(
      ownerColumnNames.some((name) => /token|secret|credential|api_key/iu.test(name)),
      false,
    );

    const indexes = await database().$queryRaw<
      Array<{ indexdef: string }>
    >`
      SELECT indexdef
      FROM pg_indexes
      WHERE schemaname = current_schema()
        AND tablename IN (
          'runner_provider_account_permissions',
          'execution_policy_snapshots'
        )
    `;
    assert.equal(
      indexes.some(({ indexdef }) =>
        /runner_provider_account_permissions.*project_id.*owner_user_id.*provider_id.*account_id/iu.test(
          indexdef,
        ),
      ),
      true,
    );

    const migrations = await database().$queryRaw<
      Array<{ migration_name: string }>
    >`
      SELECT migration_name
      FROM "_prisma_migrations"
      WHERE migration_name =
        '00000000000025_awop_09_06_project_scoped_owner_permission_audit'
        AND finished_at IS NOT NULL
        AND rolled_back_at IS NULL
    `;
    assert.deepEqual(
      migrations.map(({ migration_name: migrationName }) => migrationName),
      ["00000000000025_awop_09_06_project_scoped_owner_permission_audit"],
    );
  },
);

test(
  "database permissions isolate A/B, guard versions, and roll back on Audit failure",
  { skip: !databaseIntegrationAvailable },
  async () => {
    assert.ok(fixtureUserId !== undefined);
    assert.equal(fixtureProjectIds.length, 2);
    assert.ok(executionFixture !== undefined);
    const projectA = fixtureProjectIds[0];
    const projectB = fixtureProjectIds[1];
    assert.ok(projectA !== undefined);
    assert.ok(projectB !== undefined);
    const execution = executionFixture;
    const projectAContext = createProjectContext(projectA);
    const projectBContext = createProjectContext(projectB);
    const repository = new ProviderPermissionRepository({
      client: database(),
      permissionIdFactory: () => nextId("permission"),
      auditEventIdFactory: () => nextId("audit"),
      auditAppendPort: new DatabaseAuditPort(),
      now: () => new Date("2026-09-08T00:00:00.000Z"),
    });

    await repository.authorizeProject({
      authorization: projectAuthorization(
        projectAContext,
        projectA,
        fixtureUserId,
      ),
      providerId: "provider-codex",
      adapterId: "adapter-codex-cli",
    });
    await repository.authorizeRunnerOwner({
      projectContext: projectAContext,
      ownerUserId: fixtureUserId,
      actorUserId: fixtureUserId,
      providerId: "provider-codex",
      accountId: "account-local-runner",
    });

    assert.equal(
      await repository.readRunnerOwner({
        projectContext: projectBContext,
        ownerUserId: fixtureUserId,
        actorUserId: fixtureUserId,
        providerId: "provider-codex",
        accountId: "account-local-runner",
      }),
      null,
    );

    await repository.authorizeProject({
      authorization: projectAuthorization(
        projectBContext,
        projectB,
        fixtureUserId,
      ),
      providerId: "provider-codex",
      adapterId: "adapter-codex-cli",
    });
    const ownerB = await repository.authorizeRunnerOwner({
      projectContext: projectBContext,
      ownerUserId: fixtureUserId,
      actorUserId: fixtureUserId,
      providerId: "provider-codex",
      accountId: "account-local-runner",
    });
    assert.equal(ownerB.projectId, projectB);

    const pairA = await repository.readPair({
      projectContext: projectAContext,
      ownerUserId: fixtureUserId,
      actorUserId: fixtureUserId,
      providerId: "provider-codex",
      adapterId: "adapter-codex-cli",
      accountId: "account-local-runner",
    });
    assert.ok(pairA.projectPermission !== null);
    assert.ok(pairA.runnerOwnerPermission !== null);
    const snapshotA = createProviderPermissionPolicySnapshot({
      projectId: projectA,
      runnerOwnerUserId: fixtureUserId,
      providerId: "provider-codex",
      adapterId: "adapter-codex-cli",
      accountId: "account-local-runner",
      projectPermission: pairA.projectPermission,
      runnerOwnerPermission: pairA.runnerOwnerPermission,
    });
    const crossProjectRevalidation = revalidateProviderPermissionPolicy({
      snapshot: snapshotA,
      projectPermission: pairA.projectPermission,
      runnerOwnerPermission: ownerB,
    });
    assert.equal(crossProjectRevalidation.outcome, "STOP_WAITING");
    assert.equal(
      crossProjectRevalidation.reason,
      "PROVIDER_PERMISSION_POLICY_IDENTITY_MISMATCH",
    );

    const snapshotRepository = new ExecutionPolicySnapshotRepository({
      client: database(),
      snapshotIdFactory: () => nextId("snapshot"),
      auditEventIdFactory: () => nextId("snapshot-audit"),
      auditAppendPort: new DatabaseAuditPort(),
      now: () => new Date("2026-09-08T00:00:00.000Z"),
    });
    const captured = await database().$transaction(async (transaction) => {
      const persisted = await snapshotRepository.captureInTransaction(
        transaction,
        {
          projectContext: projectAContext,
          executionId: execution.executionId,
          snapshot: snapshotA,
        },
      );
      await snapshotRepository.appendStopWaitingAudit(transaction, {
        projectContext: projectAContext,
        executionId: execution.executionId,
        snapshot: snapshotA,
        reason: "PROJECT_PROVIDER_PERMISSION_REVOKED",
      });
      return persisted;
    });
    assert.equal(captured.executionId, execution.executionId);
    assert.equal(
      await snapshotRepository.read({
        projectContext: projectBContext,
        executionId: execution.executionId,
      }),
      null,
    );
    const executionAuditRows = await database().$queryRaw<
      Array<{
        audit_event_id: string;
        event_kind: string;
        safe_metadata: unknown;
      }>
    >`
      SELECT audit_event_id, event_kind, safe_metadata
      FROM audit_events
      WHERE project_id = ${projectA}
        AND subject_id = ${execution.executionId}
      ORDER BY sequence
    `;
    assert.deepEqual(
      executionAuditRows.map(({ event_kind: eventKind }) => eventKind),
      ["STATE_CHANGE", "CREDENTIAL_REVOKED"],
    );
    for (const row of executionAuditRows) {
      assert.equal(
        /token|secret|credential|api[_-]?key|raw|body|payload/iu.test(
          JSON.stringify(row.safe_metadata ?? {}),
        ),
        false,
      );
    }

    const existingAuditRows = await database().$queryRaw<
      Array<{ audit_event_id: string }>
    >`
      SELECT audit_event_id
      FROM audit_events
      WHERE project_id = ${projectA}
      ORDER BY sequence
      LIMIT 1
    `;
    const duplicateAuditId = existingAuditRows[0]?.audit_event_id;
    assert.ok(duplicateAuditId !== undefined);
    await database().executionPolicySnapshot.deleteMany({
      where: {
        projectId: projectA,
        executionId: execution.executionId,
      },
    });
    const failingSnapshotRepository = new ExecutionPolicySnapshotRepository({
      client: database(),
      snapshotIdFactory: () => nextId("rollback-snapshot"),
      auditEventIdFactory: () => duplicateAuditId,
      auditAppendPort: new DatabaseAuditPort(),
      now: () => new Date("2026-09-08T00:00:00.000Z"),
    });
    await assert.rejects(
      failingSnapshotRepository.capture({
        projectContext: projectAContext,
        executionId: execution.executionId,
        snapshot: snapshotA,
      }),
    );
    const rolledBackSnapshots = await database().executionPolicySnapshot.count({
      where: {
        projectId: projectA,
        executionId: execution.executionId,
      },
    });
    assert.equal(rolledBackSnapshots, 0);

    await repository.authorizeRunnerOwner({
      projectContext: projectAContext,
      ownerUserId: fixtureUserId,
      actorUserId: fixtureUserId,
      providerId: "provider-codex",
      accountId: "account-version-guard",
    });
    const versioned = await repository.authorizeRunnerOwner({
      projectContext: projectAContext,
      ownerUserId: fixtureUserId,
      actorUserId: fixtureUserId,
      providerId: "provider-codex",
      accountId: "account-version-guard",
      expectedVersion: 0,
    });
    assert.equal(versioned.version, 1);
    await assert.rejects(
      repository.revokeRunnerOwner({
        projectContext: projectAContext,
        ownerUserId: fixtureUserId,
        actorUserId: fixtureUserId,
        providerId: "provider-codex",
        accountId: "account-version-guard",
        expectedVersion: 0,
      }),
    );
    const afterConflict = await repository.readRunnerOwner({
      projectContext: projectAContext,
      ownerUserId: fixtureUserId,
      actorUserId: fixtureUserId,
      providerId: "provider-codex",
      accountId: "account-version-guard",
    });
    assert.equal(afterConflict?.version, 1);
    assert.equal(afterConflict?.status, "ALLOWED");

    const fixedAuditId = nextId("atomic-audit");
    const atomicRepository = new ProviderPermissionRepository({
      client: database(),
      permissionIdFactory: () => nextId("atomic-permission"),
      auditEventIdFactory: () => fixedAuditId,
      auditAppendPort: new DatabaseAuditPort(),
      now: () => new Date("2026-09-08T00:00:00.000Z"),
    });
    await atomicRepository.authorizeRunnerOwner({
      projectContext: projectAContext,
      ownerUserId: fixtureUserId,
      actorUserId: fixtureUserId,
      providerId: "provider-codex",
      accountId: "account-atomic",
    });
    await assert.rejects(
      atomicRepository.authorizeRunnerOwner({
        projectContext: projectAContext,
        ownerUserId: fixtureUserId,
        actorUserId: fixtureUserId,
        providerId: "provider-codex",
        accountId: "account-atomic",
        expectedVersion: 0,
      }),
    );
    const afterAuditFailure = await atomicRepository.readRunnerOwner({
      projectContext: projectAContext,
      ownerUserId: fixtureUserId,
      actorUserId: fixtureUserId,
      providerId: "provider-codex",
      accountId: "account-atomic",
    });
    assert.equal(afterAuditFailure?.version, 0);
    assert.equal(afterAuditFailure?.status, "ALLOWED");

    const auditRows = await database().auditEvent.findMany({
      where: { projectId: projectA },
      select: { safeMetadata: true },
    });
    for (const row of auditRows) {
      const serialized = JSON.stringify(row.safeMetadata ?? {});
      assert.equal(/token|secret|credential|api[_-]?key|raw|body|payload/iu.test(serialized), false);
    }
  },
);
