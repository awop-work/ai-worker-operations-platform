import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { PrismaClient } from "@prisma/client";

import {
  AuditEventStore,
} from "@/src/control-server/persistence/audit-event-store.js";
import type { AuditEventAppendInput } from "@/src/control-server/audit/audit-event-contract.js";
import { createProjectContext } from "@/src/control-server/persistence/project-context.js";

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
let fixtureProjectId: string | undefined;
let fixtureGeneration: bigint | undefined;

function database(): PrismaClient {
  if (prisma === undefined) {
    throw new Error("Database integration is disabled.");
  }
  return prisma;
}

function nextId(kind: string): string {
  fixtureSequence += 1;
  return `awop-09-10-c0-${process.pid}-${Date.now()}-${fixtureSequence}-${kind}`;
}

function nextGithubId(): bigint {
  fixtureSequence += 1;
  return (
    BigInt(Date.now()) * 1_000_000n +
    BigInt(process.pid % 100_000) * 1_000n +
    BigInt(fixtureSequence)
  );
}

function baseInput(
  auditEventId: string,
  overrides: Record<string, unknown> = {},
): AuditEventAppendInput {
  assert.ok(fixtureProjectId);
  assert.ok(fixtureGeneration !== undefined);
  const projectContext = createProjectContext(fixtureProjectId);
  return {
    auditEventId,
    projectContext,
    actorKind: "SYSTEM",
    actorId: "control-server",
    subjectKind: "PROJECT",
    subjectId: fixtureProjectId,
    eventKind: "STATE_CHANGE",
    outcome: "ACCEPTED",
    payloadDigest: `sha256:${"c".repeat(64)}`,
    safeMetadata: { test: "awop-09-10" },
    restoreGeneration: Number(fixtureGeneration),
    createdAt: new Date("2026-08-31T02:00:00.000Z"),
    ...overrides,
  };
}

before(async () => {
  if (!databaseIntegrationAvailable) return;

  prisma = new PrismaClient({
    datasources: { db: { url: testDatabaseUrl } },
  });
  await prisma.$connect();

  const userId = nextId("user");
  fixtureProjectId = nextId("project");
  fixtureGeneration =
    BigInt(Date.now()) * 1_000n + BigInt(process.pid % 1_000);
  await prisma.user.create({
    data: {
      userId,
      githubNumericId: nextGithubId(),
      githubAccountName: nextId("github"),
      displayName: "AWOP audit integration",
    },
  });
  await prisma.project.create({
    data: {
      projectId: fixtureProjectId,
      name: "AWOP audit integration",
      createdByUserId: userId,
    },
  });
  await prisma.restoreGeneration.create({
    data: {
      generation: fixtureGeneration,
      activatedAt: new Date("2026-08-31T02:00:00.000Z"),
      reasonCode: "AWOP_09_10_INTEGRATION",
    },
  });
});

after(async () => {
  if (prisma !== undefined) {
    await prisma.$disconnect();
  }
});

test(
  "dedicated integration requires the loopback awop_test database",
  { skip: !integrationOptIn },
  () => {
    assert.equal(databaseConfigurationValid, true);
  },
);

test(
  "the forward migration installs audit classifications and append-only guards",
  { skip: !databaseIntegrationAvailable },
  async () => {
    const migrations = await database().$queryRaw<
      Array<{ migration_name: string }>
    >`
      SELECT migration_name
      FROM "_prisma_migrations"
      WHERE migration_name = '00000000000010_awop_09_10_audit_append_only'
        AND finished_at IS NOT NULL
        AND rolled_back_at IS NULL
    `;
    assert.deepEqual(
      migrations.map(({ migration_name: migrationName }) => migrationName),
      ["00000000000010_awop_09_10_audit_append_only"],
    );

    const triggers = await database().$queryRaw<Array<{ tgname: string }>>`
      SELECT tgname
      FROM pg_trigger
      WHERE tgrelid = 'audit_events'::regclass
        AND NOT tgisinternal
        AND tgname IN (
          'audit_events_append_only_row_guard',
          'audit_events_append_only_truncate_guard'
        )
      ORDER BY tgname
    `;
    assert.deepEqual(
      triggers.map(({ tgname: triggerName }) => triggerName),
      [
        "audit_events_append_only_row_guard",
        "audit_events_append_only_truncate_guard",
      ],
    );
  },
);

test(
  "append persists a common event and allocates a Project sequence",
  { skip: !databaseIntegrationAvailable },
  async () => {
    const store = new AuditEventStore(database());
    const auditEventId = nextId("event");
    const event = await database().$transaction((transaction) =>
      store.append(transaction, baseInput(auditEventId)),
    );

    assert.equal(event.auditEventId, auditEventId);
    assert.equal(event.projectId, fixtureProjectId);
    assert.equal(event.sequence, 0n);
    assert.equal(event.subjectKind, "PROJECT");
    const persisted = await database().auditEvent.findUnique({
      where: { auditEventId },
    });
    assert.equal(persisted?.sequence, 0n);
    assert.equal(persisted?.payloadDigest, `sha256:${"c".repeat(64)}`);
    assert.deepEqual(persisted?.safeMetadata, { test: "awop-09-10" });
  },
);

test(
  "an append composed into a failed outer transaction rolls back",
  { skip: !databaseIntegrationAvailable },
  async () => {
    const store = new AuditEventStore(database());
    const auditEventId = nextId("rollback");
    await assert.rejects(
      () =>
        database().$transaction(async (transaction) => {
          await store.append(
            transaction,
            baseInput(auditEventId, {
              createdAt: new Date("2026-08-31T02:00:01.000Z"),
            }),
          );
          throw new Error("intentional outer transaction rollback");
        }),
    );

    const persisted = await database().auditEvent.findUnique({
      where: { auditEventId },
    });
    assert.equal(persisted, null);
  },
);

test(
  "concurrent appends serialize sequences on the same Project",
  { skip: !databaseIntegrationAvailable },
  async () => {
    const store = new AuditEventStore(database());
    const ids = [nextId("concurrent-a"), nextId("concurrent-b")];
    const events = await Promise.all(
      ids.map((auditEventId, index) =>
        database().$transaction((transaction) =>
          store.append(
            transaction,
            baseInput(auditEventId, {
              createdAt: new Date(
                `2026-08-31T02:00:0${index + 2}.000Z`,
              ),
            }),
          ),
        ),
      ),
    );

    assert.deepEqual(
      events.map((event) => event.sequence).sort((left, right) => (left < right ? -1 : 1)),
      [1n, 2n],
    );
  },
);

test(
  "database append-only guards reject normal update and delete APIs",
  { skip: !databaseIntegrationAvailable },
  async () => {
    assert.ok(fixtureProjectId);
    const row = await database().auditEvent.findFirst({
      where: { projectId: fixtureProjectId },
      orderBy: { sequence: "asc" },
    });
    assert.ok(row);

    await assert.rejects(() =>
      database().auditEvent.update({
        where: { auditEventId: row.auditEventId },
        data: { outcome: "FAILED" },
      }),
    );
    await assert.rejects(() =>
      database().auditEvent.delete({
        where: { auditEventId: row.auditEventId },
      }),
    );

    const unchanged = await database().auditEvent.findUnique({
      where: { auditEventId: row.auditEventId },
    });
    assert.equal(unchanged?.outcome, "ACCEPTED");
  },
);
