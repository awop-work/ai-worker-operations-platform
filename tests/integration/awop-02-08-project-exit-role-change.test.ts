import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { PrismaClient, type Prisma } from "@prisma/client";

import {
  ProjectAccessMutation,
  PROJECT_ACCESS_MEMBERSHIP_REVOKED_REASON,
  type ProjectAccessAuditAppendInput,
  type ProjectAccessAuditAppendPort,
  type ProjectAccessTaskReader,
  type ProjectTaskWaitingEvent,
  type ProjectTaskWaitingEventPort,
} from "@/src/control-server/project-access/project-access-mutation.js";
import { createProjectContext } from "@/src/control-server/persistence/project-context.js";
import {
  revokeProjectRunnerBindingsInTransaction,
} from "@/src/control-server/persistence/repository-runner-binding.js";
import {
  parseEventId,
  parseRestoreGeneration,
} from "@/src/shared/contracts.js";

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
    super("AWOP-02-08 database configuration is invalid.");
    this.name = "DatabaseConfigurationError";
  }
}

const databaseIntegrationAvailable =
  integrationOptIn && isDedicatedTestDatabaseUrl(testDatabaseUrl);

let prisma: PrismaClient | undefined;
let fixtureSequence = 0;
const fixtureUserIds = new Set<string>();
const fixtureProjectIds = new Set<string>();
const fixtureRunnerIds = new Set<string>();
const fixtureRunnerBindingIds = new Set<string>();

function database(): PrismaClient {
  if (prisma === undefined) throw new DatabaseConfigurationError();
  return prisma;
}

function nextId(kind: string): string {
  fixtureSequence += 1;
  return `awop-02-08-${process.pid}-${fixtureSequence}-${kind}`;
}

function nextGithubId(): bigint {
  fixtureSequence += 1;
  return BigInt(Date.now()) * 1_000_000n + BigInt(fixtureSequence);
}

class RecordingWaitingEvents implements ProjectTaskWaitingEventPort {
  readonly events: ProjectTaskWaitingEvent[] = [];

  publish(
    _transaction: Prisma.TransactionClient,
    input: ProjectTaskWaitingEvent,
  ): "EMITTED" {
    this.events.push(input);
    return "EMITTED";
  }
}

class RecordingProjectAccessAudit implements ProjectAccessAuditAppendPort {
  readonly events: ProjectAccessAuditAppendInput[] = [];

  append(
    _transaction: Prisma.TransactionClient,
    input: ProjectAccessAuditAppendInput,
  ): void {
    this.events.push(input);
  }
}

before(async () => {
  if (!integrationOptIn) return;
  if (!databaseIntegrationAvailable || testDatabaseUrl === undefined) {
    throw new DatabaseConfigurationError();
  }
  prisma = new PrismaClient({ datasources: { db: { url: testDatabaseUrl } } });
  try {
    await prisma.$connect();
  } catch {
    throw new DatabaseConfigurationError();
  }
});

after(async () => {
  if (prisma === undefined) return;
  try {
    if (fixtureRunnerBindingIds.size > 0) {
      await prisma.runnerBinding.deleteMany({
        where: { runnerBindingId: { in: [...fixtureRunnerBindingIds] } },
      });
    }
    if (fixtureRunnerIds.size > 0) {
      await prisma.runner.deleteMany({
        where: { runnerId: { in: [...fixtureRunnerIds] } },
      });
    }
    if (fixtureProjectIds.size > 0) {
      await prisma.project.deleteMany({
        where: { projectId: { in: [...fixtureProjectIds] } },
      });
    }
    if (fixtureUserIds.size > 0) {
      await prisma.user.deleteMany({
        where: { userId: { in: [...fixtureUserIds] } },
      });
    }
  } finally {
    await prisma.$disconnect();
    prisma = undefined;
  }
});

test(
  "Project exit revokes target access and emits one WAITING event per task",
  { skip: !databaseIntegrationAvailable },
  async () => {
    const ownerUserId = nextId("owner");
    const creatorUserId = nextId("creator");
    const projectId = nextId("project");
    const otherProjectId = nextId("other-project");
    const runnerId = nextId("runner");
    const bindingId = nextId("binding");
    const otherBindingId = nextId("other-binding");
    fixtureUserIds.add(ownerUserId);
    fixtureUserIds.add(creatorUserId);
    fixtureProjectIds.add(projectId);
    fixtureProjectIds.add(otherProjectId);
    fixtureRunnerIds.add(runnerId);
    fixtureRunnerBindingIds.add(bindingId);
    fixtureRunnerBindingIds.add(otherBindingId);

    await database().user.create({
      data: {
        userId: ownerUserId,
        githubNumericId: nextGithubId(),
        githubAccountName: ownerUserId,
      },
    });
    await database().user.create({
      data: {
        userId: creatorUserId,
        githubNumericId: nextGithubId(),
        githubAccountName: creatorUserId,
      },
    });
    await database().project.create({
      data: { projectId, name: projectId, createdByUserId: creatorUserId },
    });
    await database().project.create({
      data: {
        projectId: otherProjectId,
        name: otherProjectId,
        createdByUserId: creatorUserId,
      },
    });
    await database().runner.create({
      data: {
        runnerId,
        ownerUserId,
        displayName: "AWOP-02-08 integration runner",
        platform: "MACOS",
        status: "PAUSED",
      },
    });
    await database().runnerBinding.create({
      data: { runnerBindingId: bindingId, projectId, runnerId, status: "ACTIVE" },
    });
    await database().runnerBinding.create({
      data: {
        runnerBindingId: otherBindingId,
        projectId: otherProjectId,
        runnerId,
        status: "ACTIVE",
      },
    });

    const waiting = new RecordingWaitingEvents();
    const audits = new RecordingProjectAccessAudit();
    const browserRevocations: string[] = [];
    const taskReader: ProjectAccessTaskReader = {
      listActiveTasks: (_transaction, input) =>
        input.assigneeUserId === ownerUserId
          ? [
              {
                projectId,
                taskId: nextId("task"),
                displayState: "IN_PROGRESS",
                assigneeUserId: ownerUserId,
                roleKey: "MEMBER",
              },
            ]
          : [],
    };
    const mutation = new ProjectAccessMutation({
      client: database(),
      taskReader,
      waitingEventPort: waiting,
      auditAppendPort: audits,
      browserProjectAccessRevocationPort: {
        revokeProjectAccess: (_transaction, input) => {
          browserRevocations.push(
            `${input.projectContext.projectId}:${input.userId}`,
          );
        },
      },
    });
    const context = createProjectContext(projectId);
    const input = {
      projectContext: context,
      actorKind: "SYSTEM" as const,
      actorId: creatorUserId,
      restoreGeneration: parseRestoreGeneration(0),
      createdAt: new Date("2026-09-08T00:00:00.000Z"),
      userId: ownerUserId,
      previousRole: "MEMBER" as const,
      eventId: parseEventId("integration-project-exit-event"),
    };
    const first = await database().$transaction(
      (transaction) =>
        mutation.onMembershipLeave(transaction, input),
    );
    const second = await database().$transaction(
      (transaction) =>
        mutation.onMembershipLeave(transaction, input),
    );

    assert.equal(first.outcome, "STOP_WAITING");
    assert.equal(first.reason, PROJECT_ACCESS_MEMBERSHIP_REVOKED_REASON);
    assert.deepEqual(second, first);
    assert.equal(waiting.events.length, 1);
    assert.equal(audits.events.length, 1);
    assert.deepEqual(browserRevocations, [`${projectId}:${ownerUserId}`]);
    assert.equal(
      (await database().runnerBinding.findUnique({
        where: { projectId_runnerId: { projectId, runnerId } },
      }))?.status,
      "REVOKED",
    );
    assert.equal(
      (await database().runnerBinding.findUnique({
        where: { projectId_runnerId: { projectId: otherProjectId, runnerId } },
      }))?.status,
      "ACTIVE",
    );
  },
);

test(
  "the integration helper accepts only the issued ProjectContext",
  { skip: !databaseIntegrationAvailable },
  async () => {
    const forged = {
      projectContext: { projectId: "forged-project" },
      ownerUserId: "owner",
      revokedAt: new Date("2026-09-08T00:00:00.000Z"),
    };
    await assert.rejects(
      revokeProjectRunnerBindingsInTransaction(
        {} as Prisma.TransactionClient,
        forged,
      ),
    );
  },
);
