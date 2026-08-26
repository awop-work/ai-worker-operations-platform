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

const integrationEnabled = process.env.RUN_DATABASE_INTEGRATION === "1";
const testDatabaseUrl = process.env.TEST_DATABASE_URL?.trim();
const localHosts = new Set(["localhost", "127.0.0.1", "::1"]);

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
  if (!integrationEnabled) return;

  assert.ok(testDatabaseUrl, "TEST_DATABASE_URL is required for database integration tests.");
  const parsedUrl = new URL(testDatabaseUrl);
  assert.ok(
    ["postgres:", "postgresql:"].includes(parsedUrl.protocol),
    "TEST_DATABASE_URL must use PostgreSQL.",
  );
  assert.ok(localHosts.has(parsedUrl.hostname), "TEST_DATABASE_URL must use a loopback host.");
  assert.equal(
    parsedUrl.pathname.slice(1),
    "awop_test",
    "database integration tests must use the dedicated awop_test database.",
  );

  prisma = new PrismaClient({
    datasources: { db: { url: testDatabaseUrl } },
  });
  await prisma.$connect();
});

after(async () => {
  if (prisma === undefined) return;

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
  await prisma.$disconnect();
});

test(
  "Project, creator Admin Membership, Repository, and Audit share one transaction",
  { skip: !integrationEnabled },
  async () => {
    const userId = nextId("creator");
    const projectId = nextId("project");
    await insertUser(userId);
    fixtureProjects.add(projectId);

    const context = createProjectContext(projectId);
    const sink = new ObservingSink();
    const repository = new ProjectRepository(database(), sink);
    const result = await repository.create(createInput(context, userId));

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
  "the same creator can create two Project-scoped Repository records",
  { skip: !integrationEnabled },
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
  { skip: !integrationEnabled },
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
  { skip: !integrationEnabled },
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

    const failingRepository = new ProjectRepository(
      database(),
      new ObservingSink(),
    );
    await assert.rejects(() =>
      failingRepository.create(
        createInput(createProjectContext(failedProjectId), userId, {
          repository: {
            repositoryId: existing.repository.repositoryId,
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
  { skip: !integrationEnabled },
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
