import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { PrismaClient, type Prisma } from "@prisma/client";

import type { HmacKeyResolver } from "@/src/auth/application-session-store.js";
import {
  type ConfirmationCodeRecord,
} from "@/src/control-server/confirmation-code/confirmation-code-contract.js";
import {
  ConfirmationCodeLifecycle,
  type ConfirmationCodeLifecycleIssueInput,
} from "@/src/control-server/confirmation-code/confirmation-code-lifecycle.js";
import {
  CONFIRMATION_CODE_VERIFICATION_PORT_AUDIT_APPEND_FAILED_CODE,
  ConfirmationCodeVerificationPort,
  ConfirmationCodeVerificationPortError,
  type ConfirmationCodeAuditAppendInput,
  type ConfirmationCodeAuditAppendPort,
  type ConfirmationCodeAuthenticatedIdentity,
  type ConfirmationCodeInviteContext,
  type ConfirmationCodeVerificationInput,
} from "@/src/control-server/confirmation-code/confirmation-code-verification-port.js";
import { INVITE_TTL_MS } from "@/src/control-server/invite/invite-contract.js";
import {
  createConfirmationCodeRepository,
} from "@/src/control-server/persistence/confirmation-code-repository.js";
import {
  createProjectContext,
  type ProjectContext,
} from "@/src/control-server/persistence/project-context.js";

const integrationOptIn = process.env.RUN_DATABASE_INTEGRATION === "1";
const testDatabaseUrl = process.env.TEST_DATABASE_URL?.trim();
const localHosts = new Set(["localhost", "127.0.0.1", "::1"]);
const fixedNow = new Date("2026-08-31T00:00:00.000Z");
const keyMaterial = Buffer.from("integration-confirmation-code-key", "utf8");
const keyResolver: HmacKeyResolver = Object.freeze({
  currentVersion: () => 1,
  versions: () => [1],
  resolve: () => keyMaterial,
});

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

class DatabaseConfigurationError extends Error {
  constructor() {
    super("AWOP-02-06 dedicated database configuration is invalid.");
    this.name = "DatabaseConfigurationError";
  }
}

let prisma: PrismaClient | undefined;
let fixtureSequence = 0;
const fixtureUsers = new Set<string>();
const fixtureProjects = new Set<string>();
let createdRestoreGeneration: bigint | undefined;

function database(): PrismaClient {
  if (prisma === undefined) {
    throw new Error("Database integration is disabled.");
  }
  return prisma;
}

function cloneDate(value: Date): Date {
  return new Date(value.getTime());
}

function now(): Date {
  return cloneDate(fixedNow);
}

function safeStringify(value: unknown): string {
  return JSON.stringify(value, (_key, nested) =>
    typeof nested === "bigint" ? nested.toString() : nested,
  );
}

function nextId(kind: string): string {
  fixtureSequence += 1;
  return `awop-02-06-d2-${process.pid}-${Date.now()}-${fixtureSequence}-${kind}`;
}

function nextGithubId(): bigint {
  fixtureSequence += 1;
  return (
    BigInt(Date.now()) * 1_000_000n +
    BigInt(process.pid % 100_000) * 1_000n +
    BigInt(fixtureSequence)
  );
}

async function currentRestoreGeneration(): Promise<bigint> {
  const current = await database().restoreGeneration.findFirst({
    where: { isCurrent: true },
    select: { generation: true },
  });
  if (current !== null) return current.generation;

  const generation =
    BigInt(Date.now()) * 1_000n + BigInt(process.pid % 1_000);
  await database().restoreGeneration.create({
    data: {
      generation,
      isCurrent: true,
      activatedAt: now(),
      reasonCode: "AWOP_02_06_D2_TEST_FIXTURE",
    },
  });
  createdRestoreGeneration = generation;
  return generation;
}

class RecordingAuditAppendPort
  implements ConfirmationCodeAuditAppendPort
{
  readonly inputs: ConfirmationCodeAuditAppendInput[] = [];
  readonly statusesObservedInsideTransaction: string[] = [];

  async append(
    transaction: Prisma.TransactionClient,
    input: ConfirmationCodeAuditAppendInput,
  ): Promise<void> {
    const row = await transaction.confirmationCode.findFirst({
      where: {
        projectId: input.projectContext.projectId,
        inviteId: input.inviteId,
      },
      orderBy: [{ generation: "desc" }, { issuedAt: "desc" }],
      select: { status: true },
    });
    assert.ok(row);
    this.statusesObservedInsideTransaction.push(row.status);
    this.inputs.push(input);
  }
}

class FailingAuditAppendPort implements ConfirmationCodeAuditAppendPort {
  append(): never {
    throw new Error("injected audit failure secret-code-value");
  }
}

type Fixture = Readonly<{
  projectId: string;
  projectContext: ProjectContext;
  inviteId: string;
  userId: string;
  issuerUserId: string;
  restoreGeneration: bigint;
  inviteContext: ConfirmationCodeInviteContext;
  session: ConfirmationCodeAuthenticatedIdentity;
  code: string;
  record: ConfirmationCodeRecord;
}>;

async function createFixture(): Promise<Fixture> {
  const restoreGeneration = await currentRestoreGeneration();
  const issuerUserId = nextId("issuer");
  const userId = nextId("invitee");
  const projectId = nextId("project");
  const inviteId = nextId("invite");
  const roleKey = "MEMBER";
  const recipientEmail = "invitee@example.test";
  const issuedAt = now();
  const expiresAt = new Date(issuedAt.getTime() + INVITE_TTL_MS);

  fixtureUsers.add(issuerUserId);
  fixtureUsers.add(userId);
  fixtureProjects.add(projectId);

  await database().user.create({
    data: {
      userId: issuerUserId,
      githubNumericId: nextGithubId(),
      githubAccountName: nextId("issuer-github"),
    },
  });
  await database().user.create({
    data: {
      userId,
      githubNumericId: nextGithubId(),
      githubAccountName: nextId("invitee-github"),
    },
  });
  await database().project.create({
    data: {
      projectId,
      name: `D2 confirmation fixture ${projectId}`,
      createdByUserId: issuerUserId,
    },
  });
  await database().projectRole.create({
    data: {
      projectId,
      roleKey,
    },
  });
  await database().invite.create({
    data: {
      inviteId,
      projectId,
      recipientEmail,
      roleKey,
      issuedByUserId: issuerUserId,
      tokenHash: nextId("invite-token-hash"),
      status: "PENDING",
      issuedAt,
      expiresAt,
    },
  });

  const projectContext = createProjectContext(projectId);
  const issueInput: ConfirmationCodeLifecycleIssueInput = {
    projectContext,
    inviteId,
    canonicalEmail: recipientEmail,
    userId,
    hmacEnvironment: "test",
    restoreGeneration,
    keyResolver,
  };
  const lifecycle = new ConfirmationCodeLifecycle(
    createConfirmationCodeRepository(database(), {
      now,
      environment: "test",
    }),
    { now },
  );
  const issued = await lifecycle.issue(issueInput);
  assert.equal(issued.outcome, "ISSUED");
  if (issued.outcome !== "ISSUED") {
    throw new Error("Confirmation Code fixture could not be issued.");
  }

  const inviteContext: ConfirmationCodeInviteContext = Object.freeze({
    inviteId,
    projectId,
    recipientEmail,
    status: "PENDING",
    expiresAt: cloneDate(expiresAt),
  });
  const session: ConfirmationCodeAuthenticatedIdentity = Object.freeze({
    userId,
    restoreGeneration,
    idleExpiresAt: new Date(issuedAt.getTime() + 60 * 60 * 1000),
    absoluteExpiresAt: new Date(issuedAt.getTime() + 24 * 60 * 60 * 1000),
  });
  return Object.freeze({
    projectId,
    projectContext,
    inviteId,
    userId,
    issuerUserId,
    restoreGeneration,
    inviteContext,
    session,
    code: issued.code,
    record: issued.record,
  });
}

function verificationInput(
  fixture: Fixture,
  overrides: Partial<ConfirmationCodeVerificationInput> = {},
): ConfirmationCodeVerificationInput {
  return {
    projectContext: fixture.projectContext,
    inviteContext: fixture.inviteContext,
    session: fixture.session,
    code: fixture.code,
    ...overrides,
  };
}

function createPort(
  auditAppendPort: ConfirmationCodeAuditAppendPort,
  clock: () => Date = now,
): ConfirmationCodeVerificationPort {
  return new ConfirmationCodeVerificationPort({
    environment: "test",
    keyResolver,
    auditAppendPort,
    now: clock,
  });
}

async function persistedCode(
  fixture: Fixture,
  generation = fixture.record.generation,
): Promise<ConfirmationCodeRecord> {
  const record = await database().confirmationCode.findUnique({
    where: {
      projectId_inviteId_generation: {
        projectId: fixture.projectId,
        inviteId: fixture.inviteId,
        generation,
      },
    },
  });
  assert.ok(record);
  return record as ConfirmationCodeRecord;
}

before(async () => {
  if (integrationOptIn && !databaseConfigurationValid) {
    throw new DatabaseConfigurationError();
  }
  if (!databaseIntegrationAvailable) return;
  assert.ok(testDatabaseUrl);
  prisma = new PrismaClient({
    datasources: { db: { url: testDatabaseUrl } },
  });
  await prisma.$connect();
});

after(async () => {
  if (prisma === undefined) return;

  const client = prisma;
  try {
    const projectIds = [...fixtureProjects];
    const userIds = [...fixtureUsers];
    if (projectIds.length > 0) {
      await client.confirmationCode.deleteMany({
        where: { projectId: { in: projectIds } },
      });
      await client.invite.deleteMany({
        where: { projectId: { in: projectIds } },
      });
      await client.projectRole.deleteMany({
        where: { projectId: { in: projectIds } },
      });
      await client.project.deleteMany({
        where: { projectId: { in: projectIds } },
      });
      assert.equal(
        await client.confirmationCode.count({
          where: { projectId: { in: projectIds } },
        }),
        0,
      );
      assert.equal(
        await client.invite.count({
          where: { projectId: { in: projectIds } },
        }),
        0,
      );
      assert.equal(
        await client.project.count({
          where: { projectId: { in: projectIds } },
        }),
        0,
      );
    }
    if (userIds.length > 0) {
      await client.user.deleteMany({ where: { userId: { in: userIds } } });
      assert.equal(
        await client.user.count({ where: { userId: { in: userIds } } }),
        0,
      );
    }
    if (createdRestoreGeneration !== undefined) {
      await client.restoreGeneration.delete({
        where: { generation: createdRestoreGeneration },
      });
      createdRestoreGeneration = undefined;
    }
  } finally {
    await client.$disconnect();
    prisma = undefined;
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
  "the dedicated migration has a hash-only confirmation-code table",
  { skip: !databaseIntegrationAvailable },
  async () => {
    const migrations = await database().$queryRaw<
      Array<{ migration_name: string }>
    >`
      SELECT migration_name
      FROM "_prisma_migrations"
      WHERE migration_name = '00000000000011_awop_02_06_confirmation_code'
        AND finished_at IS NOT NULL
        AND rolled_back_at IS NULL
    `;
    assert.deepEqual(
      migrations.map(({ migration_name: migrationName }) => migrationName),
      ["00000000000011_awop_02_06_confirmation_code"],
    );

    const columns = await database().$queryRaw<
      Array<{ column_name: string }>
    >`
      SELECT column_name
      FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name = 'confirmation_codes'
      ORDER BY ordinal_position
    `;
    const columnNames = columns.map(({ column_name: columnName }) => columnName);
    assert.equal(columnNames.includes("code"), false);
    assert.equal(columnNames.includes("material_digest"), true);
    assert.equal(columnNames.includes("invite_id"), true);
    assert.equal(columnNames.includes("restore_generation"), true);
  },
);

test(
  "verification consumes one code, appends inside the same transaction, and creates no Membership",
  { skip: !databaseIntegrationAvailable },
  async () => {
    const fixture = await createFixture();
    const audit = new RecordingAuditAppendPort();
    const result = await database().$transaction((transaction) =>
      createPort(audit).verify(
        transaction,
        verificationInput(fixture),
      ),
    );

    assert.deepEqual(result, {
      outcome: "CONSUMED",
      projectContext: fixture.projectContext,
      inviteId: fixture.inviteId,
      userId: fixture.userId,
      restoreGeneration: fixture.restoreGeneration,
      generation: 1,
    });
    assert.deepEqual(audit.statusesObservedInsideTransaction, ["CONSUMED"]);
    assert.deepEqual(audit.inputs[0]?.intent, {
      subject: "CONFIRMATION_CODE",
      event: "CONSUMED",
    });
    assert.equal(safeStringify(audit.inputs[0]).includes(fixture.code), false);
    assert.equal(
      (await persistedCode(fixture)).status,
      "CONSUMED",
    );
    assert.equal(
      (await database().invite.findUnique({
        where: { inviteId: fixture.inviteId },
      }))?.status,
      "PENDING",
    );
    assert.equal(
      await database().membership.count({
        where: { projectId: fixture.projectId },
      }),
      0,
    );
  },
);

test(
  "strict expiry rejects at equality and transitions only the code row to EXPIRED",
  { skip: !databaseIntegrationAvailable },
  async () => {
    const fixture = await createFixture();
    const audit = new RecordingAuditAppendPort();
    const expiredResult = await database().$transaction((transaction) =>
      createPort(audit, () => cloneDate(fixture.record.expiresAt)).verify(
        transaction,
        verificationInput(fixture),
      ),
    );

    assert.deepEqual(expiredResult, { outcome: "REJECTED" });
    assert.equal((await persistedCode(fixture)).status, "EXPIRED");
    assert.equal((await persistedCode(fixture)).attemptCount, 0);
    assert.equal(audit.inputs[0]?.intent.event, "REJECTED");
    assert.equal(
      (await database().invite.findUnique({
        where: { inviteId: fixture.inviteId },
      }))?.status,
      "PENDING",
    );
  },
);

test(
  "old generations and mismatched identities are rejected without accepting the Invite",
  { skip: !databaseIntegrationAvailable },
  async () => {
    const oldGenerationFixture = await createFixture();
    const reissueLifecycle = new ConfirmationCodeLifecycle(
      createConfirmationCodeRepository(database(), {
        now,
        environment: "test",
      }),
      { now },
    );
    const reissued = await reissueLifecycle.reissue({
      projectContext: oldGenerationFixture.projectContext,
      inviteId: oldGenerationFixture.inviteId,
      canonicalEmail: oldGenerationFixture.inviteContext.recipientEmail,
      userId: oldGenerationFixture.userId,
      hmacEnvironment: "test",
      restoreGeneration: oldGenerationFixture.restoreGeneration,
      keyResolver,
    });
    assert.equal(reissued.outcome, "REISSUED");
    if (reissued.outcome !== "REISSUED") return;

    const oldCodeAudit = new RecordingAuditAppendPort();
    const oldCodeResult = await database().$transaction((transaction) =>
      createPort(oldCodeAudit).verify(
        transaction,
        verificationInput(oldGenerationFixture),
      ),
    );
    assert.deepEqual(oldCodeResult, { outcome: "REJECTED" });
    assert.equal(
      (await persistedCode(oldGenerationFixture, 1)).status,
      "REVOKED",
    );
    assert.equal(
      (await persistedCode(oldGenerationFixture, 2)).status,
      "PENDING",
    );
    const newCodeAudit = new RecordingAuditAppendPort();
    const newCodeResult = await database().$transaction((transaction) =>
      createPort(newCodeAudit).verify(
        transaction,
        verificationInput(oldGenerationFixture, { code: reissued.code }),
      ),
    );
    assert.deepEqual(newCodeResult, {
      outcome: "CONSUMED",
      projectContext: oldGenerationFixture.projectContext,
      inviteId: oldGenerationFixture.inviteId,
      userId: oldGenerationFixture.userId,
      restoreGeneration: oldGenerationFixture.restoreGeneration,
      generation: 2,
    });

    const identityFixture = await createFixture();
    const identityAudit = new RecordingAuditAppendPort();
    const identityResult = await database().$transaction((transaction) =>
      createPort(identityAudit).verify(
        transaction,
        verificationInput(identityFixture, {
          session: {
            ...identityFixture.session,
            userId: identityFixture.issuerUserId,
          },
        }),
      ),
    );
    assert.deepEqual(identityResult, { outcome: "REJECTED" });
    assert.equal((await persistedCode(identityFixture)).attemptCount, 0);
    assert.equal(identityAudit.inputs[0]?.intent.event, "REJECTED");
  },
);

test(
  "unauthenticated and cross-Project requests are rejected before Code mutation",
  { skip: !databaseIntegrationAvailable },
  async () => {
    const fixture = await createFixture();
    const audit = new RecordingAuditAppendPort();
    const verificationPort = createPort(audit);
    const unauthenticated = await database().$transaction((transaction) =>
      verificationPort.verify(
        transaction,
        verificationInput(fixture, { session: null }),
      ),
    );
    const crossed = await database().$transaction((transaction) =>
      verificationPort.verify(
        transaction,
        verificationInput(fixture, {
          projectContext: createProjectContext("unrelated-project"),
        }),
      ),
    );

    assert.deepEqual(unauthenticated, { outcome: "REJECTED" });
    assert.deepEqual(crossed, { outcome: "REJECTED" });
    assert.equal((await persistedCode(fixture)).status, "PENDING");
    assert.equal((await persistedCode(fixture)).attemptCount, 0);
    assert.deepEqual(audit.inputs, []);
  },
);

test(
  "conditional DB consumption gives exactly one winner and never retries the loser",
  { skip: !databaseIntegrationAvailable },
  async () => {
    const fixture = await createFixture();
    const audit = new RecordingAuditAppendPort();
    const verificationPort = createPort(audit);
    assert.ok(testDatabaseUrl);
    const concurrentClient = new PrismaClient({
      datasources: { db: { url: testDatabaseUrl } },
    });
    await concurrentClient.$connect();
    try {
      const results = await Promise.all([
        database().$transaction((transaction) =>
          verificationPort.verify(
            transaction,
            verificationInput(fixture),
          ),
        ),
        concurrentClient.$transaction((transaction) =>
          verificationPort.verify(
            transaction,
            verificationInput(fixture),
          ),
        ),
      ]);

      assert.equal(
        results.filter((result) => result.outcome === "CONSUMED").length,
        1,
      );
      assert.equal(
        results.filter((result) => result.outcome === "REJECTED").length,
        1,
      );
      assert.equal((await persistedCode(fixture)).status, "CONSUMED");
      assert.equal((await persistedCode(fixture)).attemptCount, 1);
      assert.equal(audit.inputs.length, 2);
    } finally {
      await concurrentClient.$disconnect();
    }
  },
);

test(
  "the fifth failed attempt exhausts the code and later input cannot become a success",
  { skip: !databaseIntegrationAvailable },
  async () => {
    const fixture = await createFixture();
    const audit = new RecordingAuditAppendPort();
    const verificationPort = createPort(audit);
    const wrongCode = fixture.code === "000000000000" ? "111111111111" : "000000000000";
    const outcomes: string[] = [];
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const result = await database().$transaction((transaction) =>
        verificationPort.verify(
          transaction,
          verificationInput(fixture, { code: wrongCode }),
        ),
      );
      outcomes.push(result.outcome);
    }
    const afterExhaustion = await database().$transaction((transaction) =>
      verificationPort.verify(
        transaction,
        verificationInput(fixture, { code: wrongCode }),
      ),
    );
    const correctAfterExhaustion = await database().$transaction((transaction) =>
      verificationPort.verify(transaction, verificationInput(fixture)),
    );

    assert.deepEqual(outcomes, [
      "REJECTED",
      "REJECTED",
      "REJECTED",
      "REJECTED",
      "EXHAUSTED",
    ]);
    assert.deepEqual(afterExhaustion, { outcome: "REJECTED" });
    assert.deepEqual(correctAfterExhaustion, { outcome: "REJECTED" });
    assert.equal((await persistedCode(fixture)).status, "EXHAUSTED");
    assert.equal((await persistedCode(fixture)).attemptCount, 5);
    assert.equal(audit.inputs.length, 7);
    assert.equal(audit.inputs.some((event) => "code" in event), false);
  },
);

test(
  "Audit Append failure rolls back consumption and does not echo the bearer",
  { skip: !databaseIntegrationAvailable },
  async () => {
    const fixture = await createFixture();
    const verificationPort = createPort(new FailingAuditAppendPort());

    await assert.rejects(
      () =>
        database().$transaction((transaction) =>
          verificationPort.verify(
            transaction,
            verificationInput(fixture),
          ),
        ),
      (error: unknown) => {
        assert.ok(error instanceof ConfirmationCodeVerificationPortError);
        assert.equal(
          error.code,
          CONFIRMATION_CODE_VERIFICATION_PORT_AUDIT_APPEND_FAILED_CODE,
        );
        assert.equal(error.message.includes(fixture.code), false);
        assert.equal(error.message.includes("secret-code-value"), false);
        return true;
      },
    );

    const rolledBack = await persistedCode(fixture);
    assert.equal(rolledBack.status, "PENDING");
    assert.equal(rolledBack.attemptCount, 0);
    assert.equal(
      await database().membership.count({
        where: { projectId: fixture.projectId },
      }),
      0,
    );
  },
);
