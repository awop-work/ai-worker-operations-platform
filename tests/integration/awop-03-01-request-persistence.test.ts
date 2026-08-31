import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { PrismaClient } from "@prisma/client";

import { createProjectContext } from "@/src/control-server/persistence/project-context.js";
import {
  createRequestRepository,
  RequestRepositoryError,
  REQUEST_REPOSITORY_REQUEST_NOT_FOUND_CODE,
  REQUEST_REPOSITORY_STATE_TRANSITION_INVALID_CODE,
  REQUEST_REPOSITORY_VERSION_CONFLICT_CODE,
} from "@/src/control-server/persistence/request-repository.js";

const integrationOptIn = process.env.RUN_DATABASE_INTEGRATION === "1";
const testDatabaseUrl = process.env.TEST_DATABASE_URL?.trim();
const localHosts = new Set(["localhost", "127.0.0.1", "::1"]);
const DATABASE_CONFIGURATION_ERROR_CODE =
  "AWOP_03_01_DATABASE_CONFIGURATION_INVALID" as const;

class SafeConfigurationError extends Error {
  readonly code = DATABASE_CONFIGURATION_ERROR_CODE;

  constructor() {
    super("AWOP-03-01 database configuration is invalid.");
    this.name = "SafeConfigurationError";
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

const configurationError = integrationOptIn &&
  !isDedicatedTestDatabaseUrl(testDatabaseUrl)
  ? new SafeConfigurationError()
  : undefined;

let prisma: PrismaClient | undefined;
let secondaryPrisma: PrismaClient | undefined;
let fixtureSequence = 0;
const fixtureUsers = new Set<string>();
const fixtureProjects = new Set<string>();
const fixtureRequests = new Set<Readonly<{ projectId: string; requestId: string }>>();

function database(): PrismaClient {
  assert.ok(prisma, "Database integration is disabled.");
  return prisma;
}

function secondaryDatabase(): PrismaClient {
  assert.ok(secondaryPrisma, "Database integration is disabled.");
  return secondaryPrisma;
}

function nextId(kind: string): string {
  fixtureSequence += 1;
  return `awop-03-01-${process.pid}-${fixtureSequence}-${kind}`;
}

function nextGithubId(): bigint {
  fixtureSequence += 1;
  return (
    BigInt(Date.now()) * 1000n +
    BigInt(process.pid % 1000) +
    BigInt(fixtureSequence)
  );
}

type RequestFixture = Readonly<{
  projectId: string;
  userId: string;
  requestId: string;
}>;

async function createFixture(): Promise<RequestFixture> {
  const userId = nextId("user");
  const projectId = nextId("project");
  const requestId = nextId("request");
  fixtureUsers.add(userId);
  fixtureProjects.add(projectId);
  fixtureRequests.add({ projectId, requestId });

  await database().user.create({
    data: {
      userId,
      githubNumericId: nextGithubId(),
      githubAccountName: userId,
    },
  });
  await database().project.create({
    data: {
      projectId,
      name: projectId,
      createdByUserId: userId,
    },
  });
  return { projectId, userId, requestId };
}

function requestInput(
  fixture: RequestFixture,
  createdAt = new Date("2026-08-31T03:00:00.000Z"),
) {
  return {
    projectContext: createProjectContext(fixture.projectId),
    requestId: fixture.requestId,
    requesterUserId: fixture.userId,
    createdAt,
  };
}

function isRepositoryError(
  code: string,
): (error: unknown) => boolean {
  return (error: unknown): boolean => {
    assert.ok(error instanceof RequestRepositoryError);
    assert.equal(error.code, code);
    return true;
  };
}

before(async () => {
  if (configurationError !== undefined) throw configurationError;
  if (!integrationOptIn || testDatabaseUrl === undefined) return;

  prisma = new PrismaClient({
    datasources: { db: { url: testDatabaseUrl } },
  });
  secondaryPrisma = new PrismaClient({
    datasources: { db: { url: testDatabaseUrl } },
  });
  await Promise.all([database().$connect(), secondaryDatabase().$connect()]);
});

after(async () => {
  if (prisma !== undefined) {
    const requestKeys = [...fixtureRequests];
    const projectIds = [...fixtureProjects];
    const userIds = [...fixtureUsers];
    for (const { projectId, requestId } of requestKeys) {
      await prisma.conversationMessage.deleteMany({
        where: { projectId, requestId },
      });
      await prisma.request.deleteMany({
        where: { projectId, requestId },
      });
    }
    if (projectIds.length > 0) {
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
  await secondaryPrisma?.$disconnect();
});

test(
  "Request and ConversationMessage persist under separate Project+Request scopes",
  { skip: !integrationOptIn },
  async () => {
    const fixture = await createFixture();
    const context = createProjectContext(fixture.projectId);
    const repository = createRequestRepository(database(), {
      now: () => new Date("2026-08-31T03:30:00.000Z"),
    });

    const request = await repository.create(requestInput(fixture));
    assert.equal(request.status, "REQUEST_INTAKE");
    assert.equal(request.requesterUserId, fixture.userId);
    const message = await repository.appendConversationMessage({
      projectContext: context,
      requestId: fixture.requestId,
      conversationMessageId: nextId("message"),
      authorUserId: fixture.userId,
      sequence: 0n,
      messageKind: "QUESTION",
      body: "What should be clarified?",
      createdAt: new Date("2026-08-31T03:01:00.000Z"),
    });

    const storedRequest = await database().request.findUnique({
      where: {
        projectId_requestId: {
          projectId: fixture.projectId,
          requestId: fixture.requestId,
        },
      },
    });
    const storedMessages = await database().conversationMessage.findMany({
      where: {
        projectId: fixture.projectId,
        requestId: fixture.requestId,
      },
    });

    assert.ok(storedRequest);
    assert.equal(storedRequest.projectId, fixture.projectId);
    assert.equal(storedRequest.requesterUserId, fixture.userId);
    assert.equal(storedRequest.status, "REQUEST_INTAKE");
    assert.equal(storedRequest.version, 0);
    assert.equal(storedRequest.withdrawnAt, null);
    assert.equal(storedMessages.length, 1);
    assert.equal(storedMessages[0]?.projectId, fixture.projectId);
    assert.equal(storedMessages[0]?.requestId, fixture.requestId);
    assert.equal(storedMessages[0]?.conversationMessageId, message.conversationMessageId);
    assert.equal(storedMessages[0]?.sequence, 0n);
    assert.deepEqual(
      await repository.listConversationMessages({
        projectContext: context,
        requestId: fixture.requestId,
      }),
      [message],
    );
  },
);

test(
  "state transitions use conditional Version updates and reject stale writes",
  { skip: !integrationOptIn },
  async () => {
    const fixture = await createFixture();
    const context = createProjectContext(fixture.projectId);
    const repository = createRequestRepository(database(), {
      now: () => new Date("2026-08-31T04:00:00.000Z"),
    });

    const created = await repository.create(requestInput(fixture));
    const clarifying = await repository.transition({
      projectContext: context,
      requestId: fixture.requestId,
      expectedVersion: created.version,
      actor: "SUPERVISOR",
      toStatus: "CLARIFYING",
    });
    assert.equal(clarifying.status, "CLARIFYING");
    assert.equal(clarifying.version, 1);

    await assert.rejects(
      () =>
        repository.transition({
          projectContext: context,
          requestId: fixture.requestId,
          expectedVersion: 0,
          actor: "SUPERVISOR",
          toStatus: "CONTRACT_DRAFT",
        }),
      isRepositoryError(REQUEST_REPOSITORY_VERSION_CONFLICT_CODE),
    );
    const stored = await database().request.findUnique({
      where: {
        projectId_requestId: {
          projectId: fixture.projectId,
          requestId: fixture.requestId,
        },
      },
    });
    assert.ok(stored);
    assert.equal(stored.status, "CLARIFYING");
    assert.equal(stored.version, 1);
  },
);

test(
  "equal-version concurrent transitions have one winner",
  { skip: !integrationOptIn },
  async () => {
    const fixture = await createFixture();
    const context = createProjectContext(fixture.projectId);
    const first = createRequestRepository(database(), {
      now: () => new Date("2026-08-31T05:00:00.000Z"),
    });
    const second = createRequestRepository(secondaryDatabase(), {
      now: () => new Date("2026-08-31T05:00:00.000Z"),
    });
    await first.create(requestInput(fixture));

    const results = await Promise.allSettled([
      first.transition({
        projectContext: context,
        requestId: fixture.requestId,
        expectedVersion: 0,
        actor: "SUPERVISOR",
        toStatus: "CLARIFYING",
      }),
      second.transition({
        projectContext: context,
        requestId: fixture.requestId,
        expectedVersion: 0,
        actor: "SUPERVISOR",
        toStatus: "CLARIFYING",
      }),
    ]);
    assert.equal(results.filter((result) => result.status === "fulfilled").length, 1);
    const rejected = results.find((result) => result.status === "rejected");
    assert.ok(rejected);
    if (rejected.status === "rejected") {
      assert.ok(
        isRepositoryError(REQUEST_REPOSITORY_VERSION_CONFLICT_CODE)(
          rejected.reason,
        ),
      );
    }
    const stored = await database().request.findUnique({
      where: {
        projectId_requestId: {
          projectId: fixture.projectId,
          requestId: fixture.requestId,
        },
      },
    });
    assert.ok(stored);
    assert.equal(stored.status, "CLARIFYING");
    assert.equal(stored.version, 1);
  },
);

test(
  "Project越境 reads are empty and writes are rejected",
  { skip: !integrationOptIn },
  async () => {
    const fixture = await createFixture();
    const context = createProjectContext(fixture.projectId);
    const otherContext = createProjectContext(`${fixture.projectId}-other`);
    const repository = createRequestRepository(database());
    await repository.create(requestInput(fixture));

    assert.equal(
      await repository.read({
        projectContext: otherContext,
        requestId: fixture.requestId,
      }),
      null,
    );
    assert.deepEqual(
      await repository.listConversationMessages({
        projectContext: otherContext,
        requestId: fixture.requestId,
      }),
      [],
    );
    await assert.rejects(
      () =>
        repository.transition({
          projectContext: otherContext,
          requestId: fixture.requestId,
          expectedVersion: 0,
          actor: "SUPERVISOR",
          toStatus: "CLARIFYING",
        }),
      isRepositoryError(REQUEST_REPOSITORY_VERSION_CONFLICT_CODE),
    );
    await assert.rejects(
      () =>
        repository.appendConversationMessage({
          projectContext: otherContext,
          requestId: fixture.requestId,
          conversationMessageId: nextId("cross-project-message"),
          authorUserId: fixture.userId,
          sequence: 0,
          messageKind: "QUESTION",
          body: "cross project",
        }),
      isRepositoryError(REQUEST_REPOSITORY_REQUEST_NOT_FOUND_CODE),
    );
    assert.equal(
      await database().conversationMessage.count({
        where: { requestId: fixture.requestId },
      }),
      0,
    );
    assert.equal(context.projectId, fixture.projectId);
  },
);

test(
  "withdrawal uses withdrawnAt history and cannot return to an approval state",
  { skip: !integrationOptIn },
  async () => {
    const fixture = await createFixture();
    const context = createProjectContext(fixture.projectId);
    const withdrawnAt = new Date("2026-08-31T06:00:00.000Z");
    const repository = createRequestRepository(database(), {
      now: () => withdrawnAt,
    });
    await repository.create(requestInput(fixture));

    const withdrawn = await repository.withdraw({
      projectContext: context,
      requestId: fixture.requestId,
      expectedVersion: 0,
      actor: "REQUESTER",
    });
    assert.equal(withdrawn.status, "WITHDRAWN");
    assert.equal(withdrawn.withdrawnFromStatus, "REQUEST_INTAKE");
    assert.equal(withdrawn.withdrawnAt?.getTime(), withdrawnAt.getTime());
    assert.equal(withdrawn.version, 1);

    const stored = await database().request.findUnique({
      where: {
        projectId_requestId: {
          projectId: fixture.projectId,
          requestId: fixture.requestId,
        },
      },
    });
    assert.ok(stored);
    assert.equal(stored.status, "REQUEST_INTAKE");
    assert.equal(stored.withdrawnAt?.getTime(), withdrawnAt.getTime());
    assert.equal(stored.version, 1);

    await assert.rejects(
      () =>
        repository.transition({
          projectContext: context,
          requestId: fixture.requestId,
          expectedVersion: 1,
          actor: "REQUESTER",
          toStatus: "CLARIFYING",
        }),
      isRepositoryError(REQUEST_REPOSITORY_STATE_TRANSITION_INVALID_CODE),
    );
    const after = await repository.read({
      projectContext: context,
      requestId: fixture.requestId,
    });
    assert.equal(after?.status, "WITHDRAWN");
    assert.equal(after?.version, 1);
  },
);
