import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { PrismaClient } from "@prisma/client";

import { createProjectContext } from "@/src/control-server/persistence/project-context.js";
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
    throw new Error("Provider permission database integration is disabled.");
  }
  return prisma;
}

function nextId(kind: string): string {
  fixtureSequence += 1;
  return `awop-09-06-c0-${process.pid}-${fixtureSequence}-${kind}`;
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
      displayName: "AWOP provider permission integration",
    },
  });
  await prisma.project.create({
    data: {
      projectId: fixtureProjectId,
      name: "AWOP provider permission integration",
      createdByUserId: fixtureUserId,
    },
  });
});

after(async () => {
  if (prisma !== undefined && fixtureProjectId !== undefined) {
    await prisma.$executeRaw`
      DELETE FROM "project_provider_permissions"
      WHERE "project_id" = ${fixtureProjectId}
    `;
  }
  if (prisma !== undefined && fixtureUserId !== undefined) {
    await prisma.project.deleteMany({
      where: { projectId: fixtureProjectId },
    });
    await prisma.user.deleteMany({
      where: { userId: fixtureUserId },
    });
  }
  if (prisma !== undefined) {
    await prisma.$disconnect();
  }
});

test(
  "dedicated provider permission integration requires the loopback awop_test database",
  { skip: !integrationOptIn },
  () => {
    assert.equal(databaseConfigurationValid, true);
  },
);

test(
  "the provider permission migration is installed and has no credential column",
  { skip: !databaseIntegrationAvailable },
  async () => {
    const migrations = await database().$queryRaw<
      Array<{ migration_name: string }>
    >`
      SELECT migration_name
      FROM "_prisma_migrations"
      WHERE migration_name = '00000000000023_awop_09_06_provider_permissions'
        AND finished_at IS NOT NULL
        AND rolled_back_at IS NULL
    `;
    assert.deepEqual(
      migrations.map(({ migration_name: migrationName }) => migrationName),
      ["00000000000023_awop_09_06_provider_permissions"],
    );

    const columns = await database().$queryRaw<Array<{ column_name: string }>>`
      SELECT column_name
      FROM information_schema.columns
      WHERE table_schema = current_schema()
        AND table_name IN (
          'project_provider_permissions',
          'runner_provider_account_permissions'
        )
      ORDER BY table_name, ordinal_position
    `;
    assert.equal(
      columns.some(({ column_name: columnName }) =>
        /token|secret|credential|api_key/iu.test(columnName),
      ),
      false,
    );
  },
);

test(
  "the repository stores and reads both independent permission records",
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

    const projectPermission = await repository.authorizeProject({
      authorization: {
        outcome: "ALLOWED",
        projectContext,
        projectId: fixtureProjectId,
        userId: fixtureUserId,
        roleKey: "PROJECT_ADMIN",
        operationKey: "PROJECT_SETTINGS_MANAGE",
        permissionVersion: 0,
      },
      providerId: "provider-codex",
      adapterId: "adapter-codex-cli",
    });
    const ownerPermission = await repository.authorizeRunnerOwner({
      ownerUserId: fixtureUserId,
      actorUserId: fixtureUserId,
      providerId: "provider-codex",
      accountId: "account-local-runner",
    });

    assert.equal(projectPermission.status, "ALLOWED");
    assert.equal(ownerPermission.status, "ALLOWED");
    const pair = await repository.readPair({
      projectContext,
      ownerUserId: fixtureUserId,
      actorUserId: fixtureUserId,
      providerId: "provider-codex",
      adapterId: "adapter-codex-cli",
      accountId: "account-local-runner",
    });
    assert.equal(pair.projectPermission?.projectId, fixtureProjectId);
    assert.equal(pair.runnerOwnerPermission?.ownerUserId, fixtureUserId);

    const persisted = await database().$queryRaw<
      Array<{ project_id: string; provider_id: string; adapter_id: string }>
    >`
      SELECT "project_id", "provider_id", "adapter_id"
      FROM "project_provider_permissions"
      WHERE "project_id" = ${fixtureProjectId}
    `;
    assert.deepEqual(persisted, [
      {
        project_id: fixtureProjectId,
        provider_id: "provider-codex",
        adapter_id: "adapter-codex-cli",
      },
    ]);
  },
);
