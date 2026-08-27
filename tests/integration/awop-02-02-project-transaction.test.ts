import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { PrismaClient, type Prisma } from "@prisma/client";

import type {
  MembershipAuditAppendInput,
  MembershipAuditAppendPort,
} from "../../src/control-server/persistence/membership-repository.js";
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
const DATABASE_OPERATION_ERROR_MESSAGE =
  "AWOP-02-02 database operation failed.";

type DatabaseConstraintErrorCode = "POSTGRES_23505" | "PRISMA_P2002";
type DatabaseErrorCode =
  | DatabaseConstraintErrorCode
  | "DATABASE_CONNECTION_FAILED"
  | "DATABASE_MIGRATION_MISSING"
  | "DATABASE_SQL_SYNTAX"
  | "DATABASE_UNEXPECTED";

class SafeConfigurationError extends Error {
  readonly code = DATABASE_CONFIGURATION_ERROR_CODE;

  constructor() {
    super(DATABASE_CONFIGURATION_ERROR_MESSAGE);
    this.name = "SafeConfigurationError";
  }
}

class SafeDatabaseError extends Error {
  constructor(readonly code: DatabaseErrorCode) {
    super(DATABASE_OPERATION_ERROR_MESSAGE);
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

function readProperty(value: unknown, property: string): unknown {
  if (typeof value !== "object" || value === null) return undefined;

  try {
    return Reflect.get(value, property);
  } catch {
    return undefined;
  }
}

function readStringProperty(
  value: unknown,
  property: string,
): string | undefined {
  const propertyValue = readProperty(value, property);
  return typeof propertyValue === "string" ? propertyValue : undefined;
}

function classifyDatabaseError(error: unknown): DatabaseErrorCode {
  const prismaCode = readStringProperty(error, "code");
  const metaCode = readStringProperty(readProperty(error, "meta"), "code");
  const postgresCode = metaCode ?? prismaCode;

  switch (postgresCode) {
    case "23505":
      return "POSTGRES_23505";
    case "42P01":
      return "DATABASE_MIGRATION_MISSING";
    case "42601":
      return "DATABASE_SQL_SYNTAX";
    default:
      break;
  }

  switch (prismaCode) {
    case "P2002":
      return "PRISMA_P2002";
    case "P1001":
    case "P1002":
    case "P1017":
      return "DATABASE_CONNECTION_FAILED";
    default:
      return "DATABASE_UNEXPECTED";
  }
}

function toSafeDatabaseError(error: unknown): SafeDatabaseError {
  return error instanceof SafeDatabaseError
    ? error
    : new SafeDatabaseError(classifyDatabaseError(error));
}

async function expectDatabaseConstraintRejection(
  expectedCodes: readonly DatabaseConstraintErrorCode[],
  operation: () => Promise<unknown>,
): Promise<void> {
  let operationRejected = false;
  let caughtError: unknown;

  try {
    await operation();
  } catch (error: unknown) {
    operationRejected = true;
    caughtError = error;
  }

  assert.equal(
    operationRejected,
    true,
    "expected the database constraint to reject the fixture",
  );
  const safeError = toSafeDatabaseError(caughtError);
  assert.ok(safeError instanceof SafeDatabaseError);
  assert.ok(
    expectedCodes.includes(safeError.code as DatabaseConstraintErrorCode),
    `unexpected database error code: ${safeError.code}`,
  );
}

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
  return `awop-02-02-d2-${process.pid}-${fixtureSequence}-${kind}`;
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

function createInput(
  projectContext: ReturnType<typeof createProjectContext>,
  actorId: string,
  overrides: Record<string, unknown> = {},
): ProjectCreateInput {
  return {
    projectContext,
    actorKind: "USER",
    actorId,
    restoreGeneration: 0,
    safeMetadata: { source: "project-transaction-integration" },
    createdAt: new Date("2026-08-27T02:00:00.000Z"),
    name: "Integration Project",
    repository: {
      repositoryId: `${projectContext.projectId}-repository`,
      normalizedIdentifier: `owner/${projectContext.projectId}`,
      baseBranch: "main",
    },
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
    const [project, membership] = await Promise.all([
      transaction.project.findUnique({
        where: { projectId: input.projectContext.projectId },
      }),
      transaction.membership.findUnique({
        where: {
          projectId_userId: {
            projectId: input.projectContext.projectId,
            userId: input.subjectId,
          },
        },
      }),
    ]);
    this.transactionChecks.push(project !== null && membership !== null);
    this.events.push(input);
  }
}

class FailingSink implements MembershipAuditAppendPort {
  append(): never {
    throw new Error("injected audit append failure");
  }
}

before(async () => {
  if (configurationError !== undefined) throw configurationError;
  if (!databaseIntegrationAvailable || testDatabaseUrl === undefined) return;

  try {
    prisma = new PrismaClient({
      datasources: { db: { url: testDatabaseUrl } },
    });
    await prisma.$connect();
  } catch (error: unknown) {
    throw toSafeDatabaseError(error);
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
      await prisma.user.deleteMany({ where: { userId: { in: userIds } } });
      assert.equal(
        await prisma.user.count({ where: { userId: { in: userIds } } }),
        0,
      );
    }
  } catch (error: unknown) {
    throw toSafeDatabaseError(error);
  } finally {
    try {
      await prisma.$disconnect();
    } catch (error: unknown) {
      throw toSafeDatabaseError(error);
    }
  }
});

test(
  "Project, creator Admin Membership, Repository, and Audit share one transaction",
  { skip: !integrationOptIn },
  async () => {
    const userId = nextId("creator");
    const projectId = nextId("project");
    await insertUser(userId);
    fixtureProjects.add(projectId);

    const context = createProjectContext(projectId);
    const sink = new ObservingSink();
    const repository = new ProjectRepository(database(), sink);
    const result = await repository.create(createInput(context, userId));
    assert.ok(result.repository);

    const [project, membership, registeredRepository] = await Promise.all([
      database().project.findUnique({ where: { projectId } }),
      database().membership.findUnique({
        where: { projectId_userId: { projectId, userId } },
      }),
      database().repository.findUnique({
        where: { repositoryId: result.repository.repositoryId },
      }),
    ]);
    assert.equal(project?.projectId, projectId);
    assert.equal(project?.createdByUserId, userId);
    assert.equal(membership?.roleKey, "PROJECT_ADMIN");
    assert.equal(membership?.status, "ACTIVE");
    assert.equal(registeredRepository?.projectId, projectId);
    assert.equal(registeredRepository?.createdByUserId, userId);
    assert.deepEqual(sink.transactionChecks, [true]);
    assert.equal(sink.events[0]?.eventKind, "STATE_CHANGE");
    assert.equal(sink.events[0]?.subjectKind, "MEMBERSHIP");
    assert.equal(sink.events[0]?.action, "CREATE");
    assert.equal("payload" in (sink.events[0] ?? {}), false);
  },
);

test(
  "Project creation can precede Repository registration",
  { skip: !integrationOptIn },
  async () => {
    const userId = nextId("creator");
    const projectId = nextId("project-without-repository");
    await insertUser(userId);
    fixtureProjects.add(projectId);

    const repository = new ProjectRepository(database(), new ObservingSink());
    const { repository: repositoryInput, ...projectWithoutRepository } = createInput(
      createProjectContext(projectId),
      userId,
    );
    assert.ok(repositoryInput);
    const result = await repository.create(projectWithoutRepository);

    const [project, membership, registeredRepositories] = await Promise.all([
      database().project.findUnique({ where: { projectId } }),
      database().membership.findUnique({
        where: { projectId_userId: { projectId, userId } },
      }),
      database().repository.findMany({ where: { projectId } }),
    ]);
    assert.equal(result.repository, null);
    assert.equal(project?.projectId, projectId);
    assert.equal(project?.createdByUserId, userId);
    assert.equal(membership?.roleKey, "PROJECT_ADMIN");
    assert.equal(membership?.status, "ACTIVE");
    assert.deepEqual(registeredRepositories, []);
  },
);

test(
  "the same creator can create two Project-scoped Repository records",
  { skip: !integrationOptIn },
  async () => {
    const userId = nextId("creator");
    const projectA = nextId("project-a");
    const projectB = nextId("project-b");
    await insertUser(userId);
    fixtureProjects.add(projectA);
    fixtureProjects.add(projectB);

    const repository = new ProjectRepository(database(), new ObservingSink());
    const resultA = await repository.create(
      createInput(createProjectContext(projectA), userId, {
        name: "Project A",
        repository: {
          repositoryId: nextId("repository-a"),
          normalizedIdentifier: "owner/project-a",
          baseBranch: "main",
        },
      }),
    );
    const resultB = await repository.create(
      createInput(createProjectContext(projectB), userId, {
        name: "Project B",
        repository: {
          repositoryId: nextId("repository-b"),
          normalizedIdentifier: "owner/project-b",
          baseBranch: "main",
        },
      }),
    );
    assert.ok(resultA.repository);
    assert.ok(resultB.repository);

    const memberships = await database().membership.findMany({
      where: { userId, projectId: { in: [projectA, projectB] } },
    });
    const repositories = await database().repository.findMany({
      where: { projectId: { in: [projectA, projectB] } },
    });
    assert.deepEqual(
      memberships.map(({ projectId, userId: memberId, roleKey }) => ({
        projectId,
        userId: memberId,
        roleKey,
      })),
      [
        { projectId: projectA, userId, roleKey: "PROJECT_ADMIN" },
        { projectId: projectB, userId, roleKey: "PROJECT_ADMIN" },
      ],
    );
    assert.deepEqual(
      repositories.map(({ repositoryId, projectId }) => ({ repositoryId, projectId })),
      [
        { repositoryId: resultA.repository.repositoryId, projectId: projectA },
        { repositoryId: resultB.repository.repositoryId, projectId: projectB },
      ],
    );
  },
);

test(
  "an Audit sink failure leaves no Project, Membership, or Repository",
  { skip: !integrationOptIn },
  async () => {
    const userId = nextId("creator");
    const projectId = nextId("audit-failure-project");
    await insertUser(userId);
    fixtureProjects.add(projectId);

    const repository = new ProjectRepository(database(), new FailingSink());
    await assert.rejects(() =>
      repository.create(createInput(createProjectContext(projectId), userId)),
    );

    assert.equal(
      await database().project.count({ where: { projectId } }),
      0,
    );
    assert.equal(
      await database().membership.count({ where: { projectId } }),
      0,
    );
    assert.equal(
      await database().repository.count({ where: { projectId } }),
      0,
    );
  },
);

test(
  "a Repository constraint failure rolls back the Project and Admin Membership",
  { skip: !integrationOptIn },
  async () => {
    const userId = nextId("creator");
    const existingProjectId = nextId("existing-project");
    const failedProjectId = nextId("duplicate-repository-project");
    await insertUser(userId);
    fixtureProjects.add(existingProjectId);
    fixtureProjects.add(failedProjectId);

    const successRepository = new ProjectRepository(
      database(),
      new ObservingSink(),
    );
    const existing = await successRepository.create(
      createInput(createProjectContext(existingProjectId), userId),
    );
    assert.ok(existing.repository);
    const existingRepository = existing.repository;

    const failingRepository = new ProjectRepository(
      database(),
      new ObservingSink(),
    );
    await expectDatabaseConstraintRejection(
      ["PRISMA_P2002", "POSTGRES_23505"],
      () =>
        failingRepository.create(
          createInput(createProjectContext(failedProjectId), userId, {
            repository: {
              repositoryId: existingRepository.repositoryId,
              normalizedIdentifier: "owner/duplicate-repository",
              baseBranch: "main",
            },
          }),
        ),
    );

    assert.equal(
      await database().project.count({ where: { projectId: failedProjectId } }),
      0,
    );
    assert.equal(
      await database().membership.count({ where: { projectId: failedProjectId } }),
      0,
    );
    assert.equal(
      await database().repository.count({ where: { projectId: failedProjectId } }),
      0,
    );
    assert.equal(
      await database().repository.count({
        where: { repositoryId: existing.repository.repositoryId },
      }),
      1,
    );
  },
);

test(
  "stale Generation and untrusted Project input are rejected before persistence",
  { skip: !integrationOptIn },
  async () => {
    const userId = nextId("creator");
    const staleProjectId = nextId("stale-project");
    await insertUser(userId);
    fixtureProjects.add(staleProjectId);

    const repository = new ProjectRepository(database(), new ObservingSink());
    await assert.rejects(() =>
      repository.create(
        createInput(createProjectContext(staleProjectId), userId, {
          restoreGeneration: 1,
        }),
      ),
      /Restore generation fence rejected\./u,
    );
    await assert.rejects(() =>
      repository.create({
        ...createInput(createProjectContext(nextId("unissued-project")), userId),
        projectId: "client-project",
      } as ProjectCreateInput),
    );

    assert.equal(
      await database().project.count({ where: { projectId: staleProjectId } }),
      0,
    );
  },
);
