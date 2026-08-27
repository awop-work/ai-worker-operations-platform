import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import {
  PrismaClient,
  type Prisma,
} from "@prisma/client";

import {
  AuditContextValidationError,
} from "../../src/control-server/persistence/audit-context.js";
import {
  GenerationFenceError,
} from "../../src/control-server/persistence/generation-fence.js";
import {
  MembershipRepository,
  MembershipRepositoryError,
  MEMBERSHIP_VERSION_CONFLICT_CODE,
  type MembershipAuditAppendInput,
  type MembershipAuditAppendPort,
  type MembershipCreateInput,
} from "../../src/control-server/persistence/membership-repository.js";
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
  return `awop-02-02-d1-${process.pid}-${fixtureSequence}-${kind}`;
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

async function insertProject(projectId: string, createdByUserId: string): Promise<void> {
  fixtureProjects.add(projectId);
  await database().project.create({
    data: {
      projectId,
      name: projectId,
      createdByUserId,
    },
  });
}

function auditFields(
  projectContext: ReturnType<typeof createProjectContext>,
  createdAt: string,
  overrides: Record<string, unknown> = {},
): Pick<MembershipCreateInput, "projectContext" | "actorKind" | "actorId" | "restoreGeneration" | "payloadDigest" | "safeMetadata" | "createdAt"> {
  return {
    projectContext,
    actorKind: "SYSTEM",
    actorId: "control-server",
    restoreGeneration: 0,
    safeMetadata: { source: "awop-02-02-d1-integration" },
    createdAt: new Date(createdAt),
    ...overrides,
  };
}

class ObservingSink implements MembershipAuditAppendPort {
  readonly events: MembershipAuditAppendInput[] = [];
  readonly transactionChecks: boolean[] = [];

  async append(
    transaction: Prisma.TransactionClient,
    input: MembershipAuditAppendInput,
  ): Promise<void> {
    const row = await transaction.membership.findUnique({
      where: {
        projectId_userId: {
          projectId: input.projectContext.projectId,
          userId: input.subjectId,
        },
      },
    });
    this.transactionChecks.push(row !== null);
    this.events.push(input);
  }
}

class FailingSink implements MembershipAuditAppendPort {
  append(): never {
    throw new Error("membership audit append failed");
  }
}

before(async () => {
  if (configurationError !== undefined) throw configurationError;
  if (!databaseIntegrationAvailable || testDatabaseUrl === undefined) return;

  try {
    prisma = new PrismaClient({
      datasources: {
        db: { url: testDatabaseUrl },
      },
    });
    await prisma.$connect();
  } catch {
    throw new SafeDatabaseError();
  }
});

after(async () => {
  if (prisma !== undefined) {
    const projectIds = [...fixtureProjects];
    const userIds = [...fixtureUsers];
    if (projectIds.length > 0) {
      await prisma.membership.deleteMany({
        where: { projectId: { in: projectIds } },
      });
      await prisma.project.deleteMany({
        where: { projectId: { in: projectIds } },
      });
    }
    if (userIds.length > 0) {
      await prisma.user.deleteMany({
        where: { userId: { in: userIds } },
      });
    }
    await prisma.$disconnect();
  }
});

test(
  "membership create, role change, and leave append bounded events atomically",
  { skip: !integrationOptIn },
  async () => {
    const userId = nextId("user");
    const projectId = nextId("project");
    await insertUser(userId);
    await insertProject(projectId, userId);
    const context = createProjectContext(projectId);
    const sink = new ObservingSink();
    const repository = new MembershipRepository(database(), sink);

    const created = await repository.create({
      ...auditFields(context, "2026-08-27T01:00:00.000Z"),
      userId,
      roleKey: "MEMBER",
    });
    assert.equal(created.status, "ACTIVE");
    assert.equal(created.version, 0);

    const roleChanged = await repository.changeRole({
      ...auditFields(context, "2026-08-27T01:00:01.000Z"),
      userId,
      roleKey: "PROJECT_ADMIN",
      expectedVersion: 0,
    });
    assert.equal(roleChanged.roleKey, "PROJECT_ADMIN");
    assert.equal(roleChanged.version, 1);

    const left = await repository.leave({
      ...auditFields(context, "2026-08-27T01:00:02.000Z"),
      userId,
      expectedVersion: 1,
    });
    assert.equal(left.status, "LEFT");
    assert.equal(left.version, 2);
    assert.equal(left.leftAt?.toISOString(), "2026-08-27T01:00:02.000Z");

    assert.deepEqual(
      sink.events.map(({ action, eventKind, subjectKind, subjectId, outcome }) => ({
        action,
        eventKind,
        subjectKind,
        subjectId,
        outcome,
      })),
      [
        {
          action: "CREATE",
          eventKind: "STATE_CHANGE",
          subjectKind: "MEMBERSHIP",
          subjectId: userId,
          outcome: "ACCEPTED",
        },
        {
          action: "ROLE_CHANGE",
          eventKind: "STATE_CHANGE",
          subjectKind: "MEMBERSHIP",
          subjectId: userId,
          outcome: "ACCEPTED",
        },
        {
          action: "LEAVE",
          eventKind: "STATE_CHANGE",
          subjectKind: "MEMBERSHIP",
          subjectId: userId,
          outcome: "ACCEPTED",
        },
      ],
    );
    assert.deepEqual(sink.transactionChecks, [true, true, true]);
    assert.equal(sink.events.every((event) => Object.isFrozen(event)), true);
    assert.equal(sink.events.every((event) => Object.isFrozen(event.safeMetadata)), true);
    assert.equal(sink.events.every((event) => "payload" in event === false), true);
  },
);

test(
  "membership writes remain Project-scoped and reject stale or revoked rows",
  { skip: !integrationOptIn },
  async () => {
    const subjectId = nextId("subject");
    const userA = nextId("user-a");
    const userB = nextId("user-b");
    const projectA = nextId("project-a");
    const projectB = nextId("project-b");
    for (const userId of [subjectId, userA, userB]) await insertUser(userId);
    await insertProject(projectA, userA);
    await insertProject(projectB, userB);

    const contextA = createProjectContext(projectA);
    const contextB = createProjectContext(projectB);
    const sink = new ObservingSink();
    const repository = new MembershipRepository(database(), sink);
    await repository.create({
      ...auditFields(contextA, "2026-08-27T01:01:00.000Z"),
      userId: subjectId,
      roleKey: "MEMBER",
    });
    await repository.create({
      ...auditFields(contextB, "2026-08-27T01:01:01.000Z"),
      userId: subjectId,
      roleKey: "VIEWER",
    });

    await assert.rejects(
      repository.changeRole({
        ...auditFields(contextA, "2026-08-27T01:01:02.000Z"),
        userId: userB,
        roleKey: "PROJECT_ADMIN",
        expectedVersion: 0,
      }),
      (error: unknown) => {
        assert.ok(error instanceof MembershipRepositoryError);
        assert.equal(error.code, MEMBERSHIP_VERSION_CONFLICT_CODE);
        return true;
      },
    );
    assert.equal(
      await database().membership.count({
        where: { projectId: projectA, userId: userB },
      }),
      0,
    );

    await assert.rejects(
      repository.changeRole({
        ...auditFields(contextA, "2026-08-27T01:01:02.500Z"),
        userId: subjectId,
        roleKey: "PROJECT_ADMIN",
        expectedVersion: 1,
      }),
      (error: unknown) => {
        assert.ok(error instanceof MembershipRepositoryError);
        assert.equal(error.code, MEMBERSHIP_VERSION_CONFLICT_CODE);
        return true;
      },
    );

    await assert.rejects(
      repository.leave({
        ...auditFields(contextA, "2026-08-27T01:01:03.000Z"),
        userId: subjectId,
        expectedVersion: 1,
      }),
      (error: unknown) => {
        assert.ok(error instanceof MembershipRepositoryError);
        assert.equal(error.code, MEMBERSHIP_VERSION_CONFLICT_CODE);
        return true;
      },
    );

    await database().membership.update({
      where: { projectId_userId: { projectId: projectA, userId: subjectId } },
      data: {
        status: "REVOKED",
        leftAt: new Date("2026-08-27T01:01:04.000Z"),
      },
    });
    await assert.rejects(
      repository.leave({
        ...auditFields(contextA, "2026-08-27T01:01:05.000Z"),
        userId: subjectId,
        expectedVersion: 0,
      }),
      (error: unknown) => {
        assert.ok(error instanceof MembershipRepositoryError);
        assert.equal(error.code, MEMBERSHIP_VERSION_CONFLICT_CODE);
        return true;
      },
    );

    const projectBMembership = await database().membership.findUnique({
      where: { projectId_userId: { projectId: projectB, userId: subjectId } },
    });
    assert.equal(projectBMembership?.roleKey, "VIEWER");
    assert.equal(projectBMembership?.status, "ACTIVE");
    assert.equal(sink.events.length, 2);
  },
);

test(
  "old restore generations and unsafe or unissued inputs fail before persistence",
  { skip: !integrationOptIn },
  async () => {
    const userId = nextId("user");
    const projectId = nextId("project");
    await insertUser(userId);
    await insertProject(projectId, userId);
    const repository = new MembershipRepository(database(), new ObservingSink());
    const context = createProjectContext(projectId);

    await assert.rejects(
      repository.create({
        ...auditFields(context, "2026-08-27T01:02:00.000Z", {
          restoreGeneration: 1,
        }),
        userId,
        roleKey: "MEMBER",
      }),
      (error: unknown) => {
        assert.ok(error instanceof GenerationFenceError);
        return true;
      },
    );
    await assert.rejects(
      repository.create({
        ...auditFields(context, "2026-08-27T01:02:01.000Z", {
          projectContext: { projectId },
        }),
        userId,
        roleKey: "MEMBER",
      }),
      (error: unknown) => {
        assert.ok(error instanceof AuditContextValidationError);
        assert.equal(error.field, "projectContext");
        return true;
      },
    );
    const secret = "token=integration-secret";
    await assert.rejects(
      repository.create({
        ...auditFields(context, "2026-08-27T01:02:02.000Z", {
          safeMetadata: { payload: secret },
        }),
        userId,
        roleKey: "MEMBER",
      }),
      (error: unknown) => {
        assert.ok(error instanceof AuditContextValidationError);
        assert.equal(error.message.includes(secret), false);
        return true;
      },
    );
    assert.equal(
      await database().membership.count({ where: { projectId, userId } }),
      0,
    );
  },
);

test(
  "audit append failure rolls back create and versioned updates",
  { skip: !integrationOptIn },
  async () => {
    const userId = nextId("user");
    const projectId = nextId("project");
    await insertUser(userId);
    await insertProject(projectId, userId);
    const context = createProjectContext(projectId);
    const failingRepository = new MembershipRepository(database(), new FailingSink());

    await assert.rejects(
      failingRepository.create({
        ...auditFields(context, "2026-08-27T01:03:00.000Z"),
        userId,
        roleKey: "MEMBER",
      }),
      /membership audit append failed/u,
    );
    assert.equal(
      await database().membership.count({ where: { projectId, userId } }),
      0,
    );

    const successRepository = new MembershipRepository(
      database(),
      new ObservingSink(),
    );
    await successRepository.create({
      ...auditFields(context, "2026-08-27T01:03:01.000Z"),
      userId,
      roleKey: "MEMBER",
    });
    await assert.rejects(
      failingRepository.changeRole({
        ...auditFields(context, "2026-08-27T01:03:02.000Z"),
        userId,
        roleKey: "PROJECT_ADMIN",
        expectedVersion: 0,
      }),
      /membership audit append failed/u,
    );
    const row = await database().membership.findUnique({
      where: { projectId_userId: { projectId, userId } },
    });
    assert.equal(row?.roleKey, "MEMBER");
    assert.equal(row?.status, "ACTIVE");
    assert.equal(row?.version, 0);
  },
);
