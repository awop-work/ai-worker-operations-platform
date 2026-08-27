import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { PrismaClient, type Prisma } from "@prisma/client";

import type {
  MembershipAuditAppendInput,
  MembershipAuditAppendPort,
} from "../../src/control-server/persistence/membership-repository.js";
import {
  ProjectListReadModel,
  type ProjectListSession,
} from "../../src/control-server/persistence/project-list-read-model.js";
import {
  ProjectRepository,
  type ProjectCreateInput,
} from "../../src/control-server/persistence/project-repository.js";
import { createProjectContext } from "../../src/control-server/persistence/project-context.js";

const integrationOptIn = process.env.RUN_DATABASE_INTEGRATION === "1";
const testDatabaseUrl = process.env.TEST_DATABASE_URL?.trim();
const localHosts = new Set(["localhost", "127.0.0.1", "::1"]);
const DATABASE_CONFIGURATION_ERROR_CODE =
  "AWOP_02_02_DATABASE_CONFIGURATION_INVALID" as const;
const DATABASE_CONFIGURATION_ERROR_MESSAGE =
  "AWOP-02-02 database configuration is invalid.";

class SafeConfigurationError extends Error {
  readonly code = DATABASE_CONFIGURATION_ERROR_CODE;

  constructor() {
    super(DATABASE_CONFIGURATION_ERROR_MESSAGE);
    this.name = "SafeConfigurationError";
  }
}

class SafeDatabaseError extends Error {
  constructor() {
    super("AWOP-02-02 database operation failed.");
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

let prisma: PrismaClient | undefined;
let fixtureSequence = 0;
const fixtureUsers = new Set<string>();
const fixtureProjects = new Set<string>();

function database(): PrismaClient {
  assert.ok(prisma, "Database integration is disabled.");
  return prisma;
}

function nextId(kind: string): string {
  fixtureSequence += 1;
  return `awop-02-02-d3-${process.pid}-${fixtureSequence}-${kind}`;
}

function nextGithubId(): bigint {
  fixtureSequence += 1;
  return BigInt(Date.now()) * 1000n + BigInt(process.pid % 1000) + BigInt(fixtureSequence);
}

async function insertUser(userId: string): Promise<void> {
  fixtureUsers.add(userId);
  await database().user.create({
    data: {
      userId,
      githubNumericId: nextGithubId(),
      githubAccountName: userId,
    },
  });
}

class NoopAuditSink implements MembershipAuditAppendPort {
  append(
    transaction: Prisma.TransactionClient,
    input: MembershipAuditAppendInput,
  ): void {
    void transaction;
    void input;
  }
}

async function insertApplicationSession(
  applicationSessionId: string,
  userId: string,
  overrides: Readonly<{
    restoreGeneration?: bigint;
    idleExpiresAt?: Date;
    absoluteExpiresAt?: Date;
  }> = {},
): Promise<ProjectListSession> {
  const restoreGeneration = overrides.restoreGeneration ?? 0n;
  const issuedAt = new Date("2026-08-27T02:45:00.000Z");
  const lastActivityAt = new Date(issuedAt.getTime());
  const idleExpiresAt =
    overrides.idleExpiresAt ?? new Date("2026-08-27T03:15:00.000Z");
  const absoluteExpiresAt =
    overrides.absoluteExpiresAt ?? new Date("2026-08-28T02:45:00.000Z");
  await database().applicationSession.create({
    data: {
      applicationSessionId,
      materialDigest: `digest-${applicationSessionId}`,
      hmacEnvironment: "project-list-integration",
      hmacPurpose: "application-session",
      digestVersion: 1,
      userId,
      restoreGeneration,
      status: "ACTIVE",
      issuedAt,
      lastActivityAt,
      idleExpiresAt,
      absoluteExpiresAt,
      version: 0,
    },
  });

  return Object.freeze({
    applicationSessionId,
    userId,
    restoreGeneration,
    idleExpiresAt: new Date(idleExpiresAt.getTime()),
    absoluteExpiresAt: new Date(absoluteExpiresAt.getTime()),
  });
}

function createInput(
  projectId: string,
  actorId: string,
  name: string,
): ProjectCreateInput {
  return {
    projectContext: createProjectContext(projectId),
    actorKind: "USER",
    actorId,
    restoreGeneration: 0,
    safeMetadata: { source: "project-list-integration" },
    createdAt: new Date("2026-08-27T02:00:00.000Z"),
    name,
    repository: {
      repositoryId: `${projectId}-repository`,
      normalizedIdentifier: `owner/${projectId}`,
      baseBranch: "main",
    },
  };
}

before(async () => {
  if (configurationError !== undefined) throw configurationError;
  if (!databaseIntegrationAvailable || testDatabaseUrl === undefined) return;

  try {
    prisma = new PrismaClient({
      datasources: { db: { url: testDatabaseUrl } },
    });
    await prisma.$connect();
  } catch {
    throw new SafeDatabaseError();
  }
});

after(async () => {
  if (prisma === undefined) return;

  try {
    const projectIds = [...fixtureProjects];
    const userIds = [...fixtureUsers];
    if (projectIds.length > 0) {
      await prisma.membership.deleteMany({
        where: { projectId: { in: projectIds } },
      });
      await prisma.repository.deleteMany({
        where: { projectId: { in: projectIds } },
      });
      await prisma.project.deleteMany({
        where: { projectId: { in: projectIds } },
      });
      assert.equal(
        await prisma.project.count({ where: { projectId: { in: projectIds } } }),
        0,
      );
    }
    if (userIds.length > 0) {
      await prisma.applicationSession.deleteMany({
        where: { userId: { in: userIds } },
      });
      await prisma.user.deleteMany({ where: { userId: { in: userIds } } });
      assert.equal(
        await prisma.user.count({ where: { userId: { in: userIds } } }),
        0,
      );
    }
  } catch {
    throw new SafeDatabaseError();
  } finally {
    try {
      await prisma.$disconnect();
    } catch {
      throw new SafeDatabaseError();
    }
  }
});

test(
  "lists only active Project memberships for the authenticated Application Session",
  { skip: !integrationOptIn },
  async () => {
    const userId = nextId("user");
    const otherUserId = nextId("other-user");
    await insertUser(userId);
    await insertUser(otherUserId);

    const activeProjectA = nextId("active-a");
    const activeProjectB = nextId("active-b");
    const leftProject = nextId("left");
    const revokedProject = nextId("revoked");
    const otherProject = nextId("other-project");
    for (const projectId of [
      activeProjectA,
      activeProjectB,
      leftProject,
      revokedProject,
      otherProject,
    ]) {
      fixtureProjects.add(projectId);
    }

    const projectRepository = new ProjectRepository(
      database(),
      new NoopAuditSink(),
    );
    await projectRepository.create(
      createInput(activeProjectA, userId, "Active Project A"),
    );
    await projectRepository.create(
      createInput(activeProjectB, userId, "Active Project B"),
    );
    await projectRepository.create(
      createInput(leftProject, userId, "Left Project"),
    );
    await projectRepository.create(
      createInput(revokedProject, userId, "Revoked Project"),
    );
    await projectRepository.create(
      createInput(otherProject, otherUserId, "Other User Project"),
    );

    const leftAt = new Date("2026-08-27T02:30:00.000Z");
    await database().membership.update({
      where: {
        projectId_userId: { projectId: leftProject, userId },
      },
      data: {
        status: "LEFT",
        leftAt,
        changedByUserId: userId,
        version: { increment: 1 },
      },
    });
    await database().membership.update({
      where: {
        projectId_userId: { projectId: revokedProject, userId },
      },
      data: {
        status: "REVOKED",
        leftAt,
        changedByUserId: otherUserId,
        version: { increment: 1 },
      },
    });

    const applicationSessionId = nextId("application-session");
    const session = await insertApplicationSession(applicationSessionId, userId);
    const model = new ProjectListReadModel(database(), {
      now: () => new Date("2026-08-27T02:46:00.000Z"),
    });

    assert.deepEqual(await model.list({ session }), [
      { projectId: activeProjectA, name: "Active Project A" },
      { projectId: activeProjectB, name: "Active Project B" },
    ]);
    assert.deepEqual(
      await model.list({ session, projectId: leftProject }),
      [],
    );
    assert.deepEqual(
      await model.list({ session, projectId: revokedProject }),
      [],
    );
    assert.deepEqual(
      await model.list({ session, projectId: otherProject }),
      [],
    );

    await database().applicationSession.update({
      where: { applicationSessionId },
      data: { status: "REVOKED", revokedAt: new Date("2026-08-27T02:46:00.000Z") },
    });
    assert.deepEqual(await model.list({ session }), []);
  },
);

test(
  "rejects expired and stale-generation Sessions before Membership lookup",
  { skip: !integrationOptIn },
  async () => {
    const userId = nextId("session-boundary-user");
    await insertUser(userId);

    const projectId = nextId("session-boundary-project");
    fixtureProjects.add(projectId);
    const projectRepository = new ProjectRepository(
      database(),
      new NoopAuditSink(),
    );
    await projectRepository.create(
      createInput(projectId, userId, "Session Boundary Project"),
    );

    const idleExpired = await insertApplicationSession(
      nextId("idle-expired-session"),
      userId,
      {
        idleExpiresAt: new Date("2026-08-27T03:00:00.000Z"),
      },
    );
    const absoluteExpired = await insertApplicationSession(
      nextId("absolute-expired-session"),
      userId,
      {
        idleExpiresAt: new Date("2026-08-28T01:00:00.000Z"),
        absoluteExpiresAt: new Date("2026-08-28T02:00:00.000Z"),
      },
    );
    const staleGeneration = await insertApplicationSession(
      nextId("stale-generation-session"),
      userId,
    );

    let generationFixtureCreated = false;
    try {
      const idleModel = new ProjectListReadModel(database(), {
        now: () => new Date("2026-08-27T03:00:00.000Z"),
      });
      assert.deepEqual(await idleModel.list({ session: idleExpired }), []);

      const absoluteModel = new ProjectListReadModel(database(), {
        now: () => new Date("2026-08-28T02:00:00.000Z"),
      });
      assert.deepEqual(
        await absoluteModel.list({ session: absoluteExpired }),
        [],
      );

      await database().$transaction(async (transaction) => {
        await transaction.restoreGeneration.update({
          where: { generation: 0n },
          data: { isCurrent: false },
        });
        await transaction.restoreGeneration.create({
          data: {
            generation: 1n,
            isCurrent: true,
            activatedAt: new Date("2026-08-27T03:00:00.000Z"),
            reasonCode: "awop-02-02-d5-test",
          },
        });
      });
      generationFixtureCreated = true;

      const staleModel = new ProjectListReadModel(database(), {
        now: () => new Date("2026-08-27T02:46:00.000Z"),
      });
      assert.deepEqual(await staleModel.list({ session: staleGeneration }), []);
    } finally {
      if (generationFixtureCreated) {
        await database().$transaction(async (transaction) => {
          await transaction.restoreGeneration.delete({
            where: { generation: 1n },
          });
          await transaction.restoreGeneration.update({
            where: { generation: 0n },
            data: { isCurrent: true },
          });
        });
      }
    }
  },
);

test("unsafe database targets produce a fixed configuration error", () => {
  const invalidValues: Array<string | undefined> = [
    undefined,
    "",
    "not-a-url",
    "mysql://127.0.0.1/awop_test",
    "postgresql://example.invalid/awop_test",
    "postgresql://127.0.0.1/other",
  ];

  for (const value of invalidValues) {
    const error = createConfigurationError(value);
    assert.ok(error instanceof SafeConfigurationError);
    assert.equal(error.code, DATABASE_CONFIGURATION_ERROR_CODE);
    assert.equal(error.message, DATABASE_CONFIGURATION_ERROR_MESSAGE);
  }

  assert.equal(
    createConfigurationError("postgresql://127.0.0.1/awop_test"),
    undefined,
  );
});
