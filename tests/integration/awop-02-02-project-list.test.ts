import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { PrismaClient, type Prisma } from "@prisma/client";

import type {
  MembershipAuditAppendInput,
  MembershipAuditAppendPort,
} from "../../src/control-server/persistence/membership-repository.js";
import { ProjectListReadModel } from "../../src/control-server/persistence/project-list-read-model.js";
import {
  ProjectRepository,
  type ProjectCreateInput,
} from "../../src/control-server/persistence/project-repository.js";
import { createProjectContext } from "../../src/control-server/persistence/project-context.js";

const configuredDatabaseUrl = process.env.TEST_DATABASE_URL?.trim();
const localHosts = new Set(["localhost", "127.0.0.1", "::1"]);
const integrationEnabled =
  process.env.RUN_DATABASE_INTEGRATION === "1" &&
  configuredDatabaseUrl !== undefined &&
  (() => {
    try {
      const parsed = new URL(configuredDatabaseUrl);
      return (
        ["postgres:", "postgresql:"].includes(parsed.protocol) &&
        localHosts.has(parsed.hostname) &&
        parsed.pathname.slice(1) === "awop_test"
      );
    } catch {
      return false;
    }
  })();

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
): Promise<void> {
  await database().applicationSession.create({
    data: {
      applicationSessionId,
      materialDigest: `digest-${applicationSessionId}`,
      hmacEnvironment: "project-list-integration",
      hmacPurpose: "application-session",
      digestVersion: 1,
      userId,
      restoreGeneration: 0n,
      status: "ACTIVE",
      issuedAt: new Date("2026-08-27T02:45:00.000Z"),
      lastActivityAt: new Date("2026-08-27T02:45:00.000Z"),
      idleExpiresAt: new Date("2026-08-27T03:15:00.000Z"),
      absoluteExpiresAt: new Date("2026-08-28T02:45:00.000Z"),
      version: 0,
    },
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
  if (!integrationEnabled) return;

  assert.ok(configuredDatabaseUrl);
  prisma = new PrismaClient({
    datasources: { db: { url: configuredDatabaseUrl } },
  });
  await prisma.$connect();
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
  } finally {
    await prisma.$disconnect();
  }
});

test(
  "lists only active Project memberships for the authenticated Application Session",
  { skip: !integrationEnabled },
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
    await insertApplicationSession(applicationSessionId, userId);
    const model = new ProjectListReadModel(database());
    const session = { applicationSessionId };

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
