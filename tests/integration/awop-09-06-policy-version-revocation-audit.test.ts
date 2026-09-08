import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { PrismaClient } from "@prisma/client";

import { createProjectContext } from "@/src/control-server/persistence/project-context.js";
import {
  createProviderPermissionPolicySnapshot,
  revalidateProviderPermissionPolicy,
} from "@/src/control-server/provider-permission.js";
import {
  ProviderPermissionRepository,
} from "@/src/control-server/persistence/provider-permission-repository.js";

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

let prisma: PrismaClient | undefined;
let fixtureSequence = 0;
let fixtureUserId: string | undefined;
let fixtureProjectId: string | undefined;

function database(): PrismaClient {
  if (prisma === undefined) {
    throw new Error("Policy version integration is disabled.");
  }
  return prisma;
}

function nextId(kind: string): string {
  fixtureSequence += 1;
  return `awop-09-06-c1-${process.pid}-${fixtureSequence}-${kind}`;
}

before(async () => {
  if (!databaseIntegrationAvailable) return;
  prisma = new PrismaClient({
    datasources: { db: { url: testDatabaseUrl } },
  });
  await prisma.$connect();
  fixtureUserId = nextId("user");
  fixtureProjectId = nextId("project");
  await prisma.user.create({
    data: {
      userId: fixtureUserId,
      githubNumericId:
        BigInt(Date.now()) * 1_000_000n + BigInt(process.pid % 100_000),
      githubAccountName: nextId("github"),
      displayName: "AWOP policy version integration",
    },
  });
  await prisma.project.create({
    data: {
      projectId: fixtureProjectId,
      name: "AWOP policy version integration",
      createdByUserId: fixtureUserId,
    },
  });
});

after(async () => {
  if (prisma !== undefined && fixtureProjectId !== undefined) {
    await prisma.$executeRaw`
      DELETE FROM "execution_policy_snapshots"
      WHERE "project_id" = ${fixtureProjectId}
    `;
    await prisma.$executeRaw`
      DELETE FROM "project_provider_permissions"
      WHERE "project_id" = ${fixtureProjectId}
    `;
  }
  if (prisma !== undefined && fixtureUserId !== undefined) {
    await prisma.project.deleteMany({ where: { projectId: fixtureProjectId } });
    await prisma.user.deleteMany({ where: { userId: fixtureUserId } });
  }
  if (prisma !== undefined) await prisma.$disconnect();
});

test(
  "C1 integration maps a fixed provider policy to STOP_WAITING after revocation",
  () => {
    const projectPermission = {
      projectProviderPermissionId: "project-permission-integration",
      projectId: "project-integration",
      providerId: "provider-codex",
      adapterId: "adapter-codex-cli",
      status: "ALLOWED",
      authorizedByUserId: "project-admin",
      authorizedAt: new Date("2026-09-07T00:00:00.000Z"),
      version: 2,
      createdAt: new Date("2026-09-07T00:00:00.000Z"),
      updatedAt: new Date("2026-09-07T00:00:00.000Z"),
    };
    const runnerOwnerPermission = {
      runnerProviderAccountPermissionId: "owner-permission-integration",
      ownerUserId: "runner-owner",
      providerId: "provider-codex",
      accountId: "account-local-runner",
      status: "ALLOWED",
      authorizedAt: new Date("2026-09-07T00:00:00.000Z"),
      version: 4,
      createdAt: new Date("2026-09-07T00:00:00.000Z"),
      updatedAt: new Date("2026-09-07T00:00:00.000Z"),
    };
    const request = {
      projectId: "project-integration",
      runnerOwnerUserId: "runner-owner",
      providerId: "provider-codex",
      adapterId: "adapter-codex-cli",
      accountId: "account-local-runner",
      projectPermission,
      runnerOwnerPermission,
    };
    const snapshot = createProviderPermissionPolicySnapshot(request);
    const decision = revalidateProviderPermissionPolicy({
      snapshot,
      projectPermission: {
        ...projectPermission,
        status: "REVOKED",
        version: 3,
        updatedAt: new Date("2026-09-07T00:01:00.000Z"),
      },
      runnerOwnerPermission,
    });
    assert.equal(decision.outcome, "STOP_WAITING");
    assert.equal(decision.reason, "PROJECT_PROVIDER_PERMISSION_REVOKED");
  },
);

test(
  "dedicated C1 integration requires the loopback awop_test database",
  { skip: !integrationOptIn },
  () => {
    assert.equal(databaseConfigurationValid, true);
  },
);

test(
  "C1 migration exposes policy version material without credential columns",
  { skip: !databaseIntegrationAvailable },
  async () => {
    const migrations = await database().$queryRaw<
      Array<{ migration_name: string }>
    >`
      SELECT migration_name
      FROM "_prisma_migrations"
      WHERE migration_name = '00000000000024_awop_09_06_policy_version_revocation_audit'
        AND finished_at IS NOT NULL
        AND rolled_back_at IS NULL
    `;
    assert.deepEqual(
      migrations.map(({ migration_name: migrationName }) => migrationName),
      ["00000000000024_awop_09_06_policy_version_revocation_audit"],
    );

    const columns = await database().$queryRaw<Array<{ column_name: string }>>`
      SELECT column_name
      FROM information_schema.columns
      WHERE table_schema = current_schema()
        AND table_name = 'execution_policy_snapshots'
      ORDER BY ordinal_position
    `;
    const names = columns.map(({ column_name: columnName }) => columnName);
    assert.equal(names.includes("policy_version"), true);
    assert.equal(names.includes("project_permission_version"), true);
    assert.equal(names.includes("runner_owner_permission_version"), true);
    assert.equal(
      names.some((name) => /token|secret|credential|api_key/iu.test(name)),
      false,
    );
  },
);

test(
  "C1 database revocation increments Version and prevents stale revocation",
  { skip: !databaseIntegrationAvailable },
  async () => {
    assert.ok(fixtureProjectId !== undefined);
    assert.ok(fixtureUserId !== undefined);
    const projectContext = createProjectContext(fixtureProjectId);
    const repository = new ProviderPermissionRepository({
      client: database(),
      permissionIdFactory: () => nextId("permission"),
      now: () => new Date("2026-09-07T00:00:00.000Z"),
    });
    const authorization = {
      outcome: "ALLOWED",
      projectContext,
      projectId: fixtureProjectId,
      userId: fixtureUserId,
      roleKey: "PROJECT_ADMIN",
      operationKey: "PROJECT_SETTINGS_MANAGE",
      permissionVersion: 0,
    };
    await repository.authorizeProject({
      authorization,
      providerId: "provider-codex",
      adapterId: "adapter-codex-cli",
    });
    await repository.authorizeRunnerOwner({
      ownerUserId: fixtureUserId,
      actorUserId: fixtureUserId,
      providerId: "provider-codex",
      accountId: "account-local-runner",
    });

    const revoked = await repository.revokeProject({
      authorization,
      providerId: "provider-codex",
      adapterId: "adapter-codex-cli",
      expectedVersion: 0,
    });
    assert.equal(revoked.status, "REVOKED");
    assert.equal(revoked.version, 1);
    await assert.rejects(
      repository.revokeProject({
        authorization,
        providerId: "provider-codex",
        adapterId: "adapter-codex-cli",
        expectedVersion: 0,
      }),
    );
  },
);
