import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { PrismaClient } from "@prisma/client";

import {
  authorizeProjectScope,
  createProjectScopePrincipal,
  type ProjectScopeDecision,
} from "@/src/control-server/authorization/project-scope.js";
import { createProjectContext } from "@/src/control-server/persistence/project-context.js";
import {
  type RepositoryRunnerBindingAuthorizeInput,
  RepositoryRunnerBindingRepository,
  RepositoryRunnerBindingRepositoryError,
  REPOSITORY_RUNNER_BINDING_AUTHORIZATION_REQUIRED_CODE,
  REPOSITORY_RUNNER_BINDING_INPUT_INVALID_CODE,
  REPOSITORY_RUNNER_BINDING_VERSION_CONFLICT_CODE,
} from "@/src/control-server/persistence/repository-runner-binding.js";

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

class DatabaseConfigurationError extends Error {
  constructor() {
    super("AWOP-05-07 repository binding database configuration is invalid.");
    this.name = "DatabaseConfigurationError";
  }
}

const databaseConfigurationValid = isDedicatedTestDatabaseUrl(testDatabaseUrl);

let prisma: PrismaClient | undefined;
let fixtureSequence = 0;
const fixtureUserIds = new Set<string>();
const fixtureProjectIds = new Set<string>();
const fixtureRepositoryIds = new Set<string>();
const fixtureRunnerIds = new Set<string>();
const fixtureRunnerBindingIds = new Set<string>();
const fixtureRepositoryRunnerBindingIds = new Set<string>();

function database(): PrismaClient {
  if (prisma === undefined) {
    throw new DatabaseConfigurationError();
  }
  return prisma;
}

function nextId(kind: string): string {
  fixtureSequence += 1;
  return `awop-05-07-s0-${process.pid}-${fixtureSequence}-${kind}`;
}

function nextGithubId(): bigint {
  fixtureSequence += 1;
  return (
    BigInt(Date.now()) * 1_000_000n +
    BigInt(process.pid % 100_000) * 1_000n +
    BigInt(fixtureSequence)
  );
}

function bindingError(
  code: string,
): (error: unknown) => boolean {
  return (error: unknown): boolean => {
    assert.ok(error instanceof RepositoryRunnerBindingRepositoryError);
    assert.equal(error.code, code);
    assert.doesNotMatch(error.message, /credential|token|path|awop-05-07-s0/iu);
    return true;
  };
}

type AllowedProjectScopeDecision = Extract<
  ProjectScopeDecision,
  { outcome: "ALLOWED" }
>;

function authorizationFor(
  projectContext: ReturnType<typeof createProjectContext>,
  actorId: string,
): AllowedProjectScopeDecision {
  const decision = authorizeProjectScope({
    principal: createProjectScopePrincipal({
      actorKind: "USER",
      actorId,
    }),
    projectContext,
    operationKey: "TASK_EXECUTE",
    record: { projectId: projectContext.projectId },
    restoreGeneration: 0,
    currentRestoreGeneration: 0,
  });
  if (decision.outcome !== "ALLOWED") {
    throw new Error("Test authorization fixture was denied.");
  }
  return decision;
}

function forgedAuthorizationFor(
  projectContext: ReturnType<typeof createProjectContext>,
  actorId: string,
): unknown {
  return {
    outcome: "ALLOWED",
    principal: { actorKind: "USER", actorId },
    projectContext,
    operationKey: "TASK_EXECUTE",
    recordProjectId: projectContext.projectId,
    restoreGeneration: 0,
  };
}

async function insertUser(userId: string): Promise<void> {
  fixtureUserIds.add(userId);
  await database().user.create({
    data: {
      userId,
      githubNumericId: nextGithubId(),
      githubAccountName: userId,
    },
  });
}

async function insertProject(
  projectId: string,
  createdByUserId: string,
): Promise<void> {
  fixtureProjectIds.add(projectId);
  await database().project.create({
    data: {
      projectId,
      name: projectId,
      createdByUserId,
    },
  });
}

async function insertRepository(
  projectId: string,
  repositoryId: string,
  createdByUserId: string,
): Promise<void> {
  fixtureRepositoryIds.add(repositoryId);
  await database().repository.create({
    data: {
      repositoryId,
      projectId,
      normalizedIdentifier: `owner/${repositoryId}`,
      baseBranch: "main",
      status: "ACTIVE",
      createdByUserId,
    },
  });
}

async function insertRunner(
  runnerId: string,
  ownerUserId: string,
): Promise<void> {
  fixtureRunnerIds.add(runnerId);
  await database().runner.create({
    data: {
      runnerId,
      ownerUserId,
      displayName: "Integration Runner",
      platform: "MACOS",
      status: "PAUSED",
    },
  });
}

async function insertRunnerBinding(
  projectId: string,
  runnerId: string,
): Promise<void> {
  const runnerBindingId = nextId("runner-binding");
  fixtureRunnerBindingIds.add(runnerBindingId);
  await database().runnerBinding.create({
    data: {
      runnerBindingId,
      projectId,
      runnerId,
      status: "ACTIVE",
    },
  });
}

async function createFixture(): Promise<{
  projectId: string;
  projectContext: ReturnType<typeof createProjectContext>;
  ownerAuthorization: AllowedProjectScopeDecision;
  adminAuthorization: AllowedProjectScopeDecision;
  otherUserAuthorization: AllowedProjectScopeDecision;
  repositoryId: string;
  otherRepositoryId: string;
  runnerId: string;
  ownerUserId: string;
  adminUserId: string;
}> {
  const ownerUserId = nextId("owner");
  const adminUserId = nextId("admin");
  const otherAdminUserId = nextId("other-admin");
  const projectId = nextId("project");
  const otherProjectId = nextId("other-project");
  const repositoryId = nextId("repository");
  const otherRepositoryId = nextId("other-repository");
  const runnerId = nextId("runner");

  await insertUser(ownerUserId);
  await insertUser(adminUserId);
  await insertUser(otherAdminUserId);
  await insertProject(projectId, adminUserId);
  await insertProject(otherProjectId, otherAdminUserId);
  await insertRepository(projectId, repositoryId, adminUserId);
  await insertRepository(otherProjectId, otherRepositoryId, otherAdminUserId);
  await insertRunner(runnerId, ownerUserId);
  await insertRunnerBinding(projectId, runnerId);
  await insertRunnerBinding(otherProjectId, runnerId);

  const projectContext = createProjectContext(projectId);

  return {
    projectId,
    projectContext,
    ownerAuthorization: authorizationFor(projectContext, ownerUserId),
    adminAuthorization: authorizationFor(projectContext, adminUserId),
    otherUserAuthorization: authorizationFor(projectContext, otherAdminUserId),
    repositoryId,
    otherRepositoryId,
    runnerId,
    ownerUserId,
    adminUserId,
  };
}

function repository(
  client: PrismaClient = database(),
): RepositoryRunnerBindingRepository {
  return new RepositoryRunnerBindingRepository({ client });
}

async function removeFixtures(): Promise<void> {
  if (prisma === undefined) return;

  const repositoryRunnerBindingIds = [
    ...fixtureRepositoryRunnerBindingIds,
  ];
  if (repositoryRunnerBindingIds.length > 0) {
    await prisma.repositoryRunnerBinding.deleteMany({
      where: { repositoryRunnerBindingId: { in: repositoryRunnerBindingIds } },
    });
  }

  const runnerBindingIds = [...fixtureRunnerBindingIds];
  if (runnerBindingIds.length > 0) {
    await prisma.runnerBinding.deleteMany({
      where: { runnerBindingId: { in: runnerBindingIds } },
    });
  }

  const repositoryIds = [...fixtureRepositoryIds];
  if (repositoryIds.length > 0) {
    await prisma.repository.deleteMany({
      where: { repositoryId: { in: repositoryIds } },
    });
  }

  const runnerIds = [...fixtureRunnerIds];
  if (runnerIds.length > 0) {
    await prisma.runner.deleteMany({ where: { runnerId: { in: runnerIds } } });
  }

  const projectIds = [...fixtureProjectIds];
  if (projectIds.length > 0) {
    await prisma.project.deleteMany({ where: { projectId: { in: projectIds } } });
  }

  const userIds = [...fixtureUserIds];
  if (userIds.length > 0) {
    await prisma.user.deleteMany({ where: { userId: { in: userIds } } });
  }
}

before(async () => {
  if (!integrationOptIn) return;
  if (!databaseConfigurationValid || testDatabaseUrl === undefined) {
    throw new DatabaseConfigurationError();
  }

  prisma = new PrismaClient({
    datasources: { db: { url: testDatabaseUrl } },
  });
  try {
    await prisma.$connect();
  } catch {
    throw new DatabaseConfigurationError();
  }
});

after(async () => {
  try {
    await removeFixtures();
  } finally {
    await prisma?.$disconnect();
    prisma = undefined;
  }
});

test(
  "persists separate Project Repository registration and Runner Owner allow/revoke/reallow records",
  { skip: !integrationOptIn },
  async () => {
    const fixture = await createFixture();
    const store = repository();
    const allowed = await store.authorize({
      authorization: fixture.ownerAuthorization,
      repositoryId: fixture.repositoryId,
      runnerId: fixture.runnerId,
    });

    assert.equal(allowed.projectId, fixture.projectId);
    assert.equal(allowed.repositoryStatus, "ACTIVE");
    assert.equal(allowed.runnerStatus, "PAUSED");
    assert.equal(allowed.runnerBindingStatus, "ACTIVE");
    assert.equal(allowed.status, "ALLOWED");
    assert.equal(allowed.version, 0);
    fixtureRepositoryRunnerBindingIds.add(allowed.repositoryRunnerBindingId);

    const registeredRepository = await database().repository.findUnique({
      where: { repositoryId: fixture.repositoryId },
      select: { projectId: true, createdByUserId: true },
    });
    assert.deepEqual(registeredRepository, {
      projectId: fixture.projectId,
      createdByUserId: fixture.adminUserId,
    });
    const persistedBinding = await database().repositoryRunnerBinding.findUnique({
      where: {
        projectId_repositoryId_runnerId: {
          projectId: fixture.projectId,
          repositoryId: fixture.repositoryId,
          runnerId: fixture.runnerId,
        },
      },
      select: { status: true, authorizedByUserId: true, version: true },
    });
    assert.deepEqual(persistedBinding, {
      status: "ALLOWED",
      authorizedByUserId: fixture.ownerUserId,
      version: 0,
    });

    const revoked = await store.revoke({
      authorization: fixture.ownerAuthorization,
      repositoryId: fixture.repositoryId,
      runnerId: fixture.runnerId,
      expectedVersion: allowed.version,
    });
    assert.equal(revoked.status, "REVOKED");
    assert.equal(revoked.version, 1);

    const reauthorized = await store.authorize({
      authorization: fixture.ownerAuthorization,
      repositoryId: fixture.repositoryId,
      runnerId: fixture.runnerId,
      expectedVersion: revoked.version,
    });
    assert.equal(reauthorized.status, "ALLOWED");
    assert.equal(reauthorized.version, 2);
    assert.deepEqual(
      await store.read({
        projectContext: fixture.projectContext,
        repositoryId: fixture.repositoryId,
        runnerId: fixture.runnerId,
        ownerUserId: fixture.ownerUserId,
      }),
      reauthorized,
    );
  },
);

test(
  "rejects a forged same-Project Owner decision before authorize or revoke side effects",
  { skip: !integrationOptIn },
  async () => {
    const fixture = await createFixture();
    const store = repository();
    const forgedAuthorization = forgedAuthorizationFor(
      fixture.projectContext,
      fixture.ownerUserId,
    );
    const bindingWhere = {
      projectId_repositoryId_runnerId: {
        projectId: fixture.projectId,
        repositoryId: fixture.repositoryId,
        runnerId: fixture.runnerId,
      },
    };

    await assert.rejects(
      store.authorize({
        authorization: forgedAuthorization,
        repositoryId: fixture.repositoryId,
        runnerId: fixture.runnerId,
      }),
      bindingError(REPOSITORY_RUNNER_BINDING_AUTHORIZATION_REQUIRED_CODE),
    );
    assert.equal(
      await database().repositoryRunnerBinding.count({
        where: bindingWhere.projectId_repositoryId_runnerId,
      }),
      0,
    );

    const allowed = await store.authorize({
      authorization: fixture.ownerAuthorization,
      repositoryId: fixture.repositoryId,
      runnerId: fixture.runnerId,
    });
    fixtureRepositoryRunnerBindingIds.add(allowed.repositoryRunnerBindingId);
    const beforeForgedRevoke = await database().repositoryRunnerBinding.findUnique({
      where: bindingWhere,
      select: { status: true, authorizedByUserId: true, version: true },
    });

    await assert.rejects(
      store.revoke({
        authorization: forgedAuthorization,
        repositoryId: fixture.repositoryId,
        runnerId: fixture.runnerId,
        expectedVersion: allowed.version,
      }),
      bindingError(REPOSITORY_RUNNER_BINDING_AUTHORIZATION_REQUIRED_CODE),
    );
    assert.deepEqual(
      await database().repositoryRunnerBinding.findUnique({
        where: bindingWhere,
        select: { status: true, authorizedByUserId: true, version: true },
      }),
      beforeForgedRevoke,
    );
  },
);

test(
  "rejects other owners, cross-Project references, inactive parent records, and stale versions without a binding side effect",
  { skip: !integrationOptIn },
  async () => {
    const fixture = await createFixture();
    const store = repository();
    const bindingWhere = {
      projectId_repositoryId_runnerId: {
        projectId: fixture.projectId,
        repositoryId: fixture.repositoryId,
        runnerId: fixture.runnerId,
      },
    };

    await assert.rejects(
      store.authorize({
        authorization: fixture.adminAuthorization,
        repositoryId: fixture.repositoryId,
        runnerId: fixture.runnerId,
      }),
      bindingError(REPOSITORY_RUNNER_BINDING_AUTHORIZATION_REQUIRED_CODE),
    );
    await assert.rejects(
      store.authorize({
        authorization: fixture.otherUserAuthorization,
        repositoryId: fixture.repositoryId,
        runnerId: fixture.runnerId,
      }),
      bindingError(REPOSITORY_RUNNER_BINDING_AUTHORIZATION_REQUIRED_CODE),
    );
    await assert.rejects(
      store.authorize({
        authorization: fixture.adminAuthorization,
        repositoryId: fixture.repositoryId,
        runnerId: fixture.runnerId,
        ownerUserId: fixture.ownerUserId,
      } as unknown as RepositoryRunnerBindingAuthorizeInput),
      bindingError(REPOSITORY_RUNNER_BINDING_INPUT_INVALID_CODE),
    );
    await assert.rejects(
      store.authorize({
        authorization: fixture.otherUserAuthorization,
        repositoryId: fixture.repositoryId,
        runnerId: fixture.runnerId,
        ownerUserId: fixture.ownerUserId,
      } as unknown as RepositoryRunnerBindingAuthorizeInput),
      bindingError(REPOSITORY_RUNNER_BINDING_INPUT_INVALID_CODE),
    );
    await assert.rejects(
      store.authorize({
        authorization: fixture.otherUserAuthorization,
        repositoryId: fixture.otherRepositoryId,
        runnerId: fixture.runnerId,
      }),
      bindingError(REPOSITORY_RUNNER_BINDING_AUTHORIZATION_REQUIRED_CODE),
    );
    assert.equal(
      await database().repositoryRunnerBinding.count({
        where: bindingWhere.projectId_repositoryId_runnerId,
      }),
      0,
    );

    const allowed = await store.authorize({
      authorization: fixture.ownerAuthorization,
      repositoryId: fixture.repositoryId,
      runnerId: fixture.runnerId,
    });
    fixtureRepositoryRunnerBindingIds.add(allowed.repositoryRunnerBindingId);
    await assert.rejects(
      store.revoke({
        authorization: fixture.adminAuthorization,
        repositoryId: fixture.repositoryId,
        runnerId: fixture.runnerId,
        expectedVersion: allowed.version,
      }),
      bindingError(REPOSITORY_RUNNER_BINDING_AUTHORIZATION_REQUIRED_CODE),
    );
    await assert.rejects(
      store.revoke({
        authorization: fixture.otherUserAuthorization,
        repositoryId: fixture.repositoryId,
        runnerId: fixture.runnerId,
        expectedVersion: allowed.version,
      }),
      bindingError(REPOSITORY_RUNNER_BINDING_AUTHORIZATION_REQUIRED_CODE),
    );
    await assert.rejects(
      store.revoke({
        authorization: fixture.ownerAuthorization,
        repositoryId: fixture.repositoryId,
        runnerId: fixture.runnerId,
        expectedVersion: allowed.version + 1,
      }),
      bindingError(REPOSITORY_RUNNER_BINDING_VERSION_CONFLICT_CODE),
    );
    assert.equal(
      await database().repositoryRunnerBinding.count({
        where: { ...bindingWhere.projectId_repositoryId_runnerId, status: "ALLOWED" },
      }),
      1,
    );

    await database().repository.update({
      where: { repositoryId: fixture.repositoryId },
      data: { status: "DISABLED" },
    });
    await assert.rejects(
      store.revoke({
        authorization: fixture.ownerAuthorization,
        repositoryId: fixture.repositoryId,
        runnerId: fixture.runnerId,
        expectedVersion: allowed.version,
      }),
      bindingError(REPOSITORY_RUNNER_BINDING_AUTHORIZATION_REQUIRED_CODE),
    );
    assert.equal(
      await database().repositoryRunnerBinding.count({
        where: { ...bindingWhere.projectId_repositoryId_runnerId, status: "ALLOWED" },
      }),
      1,
    );
  },
);
