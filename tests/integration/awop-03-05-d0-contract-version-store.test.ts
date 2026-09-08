import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { PrismaClient } from "@prisma/client";

import {
  createTaskContractVersionStore,
  TASK_CONTRACT_VERSION_STORE_IMMUTABLE_CODE,
  TaskContractVersionStoreError,
} from "@/src/control-server/persistence/task-contract-version/store.js";
import { createProjectContext } from "@/src/control-server/persistence/project-context.js";

const integrationOptIn = process.env.RUN_DATABASE_INTEGRATION === "1";
const testDatabaseUrl = process.env.TEST_DATABASE_URL?.trim();
const localHosts = new Set(["localhost", "127.0.0.1", "::1"]);
const DATABASE_CONFIGURATION_ERROR_CODE =
  "AWOP_03_05_D0_DATABASE_CONFIGURATION_INVALID" as const;

class DatabaseConfigurationError extends Error {
  readonly code = DATABASE_CONFIGURATION_ERROR_CODE;

  constructor() {
    super("AWOP-03-05-D0 database configuration is invalid.");
    this.name = "DatabaseConfigurationError";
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

const databaseConfigurationValid = isDedicatedTestDatabaseUrl(testDatabaseUrl);
const databaseIntegrationAvailable =
  integrationOptIn && databaseConfigurationValid;

let prisma: PrismaClient | undefined;
let fixtureSequence = 0;
let githubSequence = 0n;

type Fixture = Readonly<{
  userId: string;
  projectId: string;
  repositoryId: string;
  requestId: string;
  contractRootId: string;
  versionOneId: string;
  versionTwoId: string;
  versionThreeId: string;
}>;

function database(): PrismaClient {
  if (prisma === undefined) {
    throw new DatabaseConfigurationError();
  }
  return prisma;
}

function nextId(kind: string): string {
  fixtureSequence += 1;
  return `awop-03-05-d0-${process.pid}-${Date.now()}-${fixtureSequence}-${kind}`;
}

function nextGithubId(): bigint {
  githubSequence += 1n;
  return (
    BigInt(Date.now()) * 1_000_000n +
    BigInt(process.pid % 100_000) * 1_000n +
    githubSequence
  );
}

function createFixture(): Fixture {
  return {
    userId: nextId("user"),
    projectId: nextId("project"),
    repositoryId: nextId("repository"),
    requestId: nextId("request"),
    contractRootId: nextId("contract-root"),
    versionOneId: nextId("version-one"),
    versionTwoId: nextId("version-two"),
    versionThreeId: nextId("version-three"),
  };
}

async function insertFixture(fixture: Fixture): Promise<void> {
  await database().user.create({
    data: {
      userId: fixture.userId,
      githubNumericId: nextGithubId(),
      githubAccountName: fixture.userId,
    },
  });
  await database().project.create({
    data: {
      projectId: fixture.projectId,
      name: "AWOP-03-05-D0 Contract Version Store",
      createdByUserId: fixture.userId,
    },
  });
  await database().repository.create({
    data: {
      repositoryId: fixture.repositoryId,
      projectId: fixture.projectId,
      normalizedIdentifier: `${fixture.projectId}/repository`,
      baseBranch: "main",
      currentCommitSha: "base-commit-a",
      status: "ACTIVE",
      createdByUserId: fixture.userId,
    },
  });
  await database().request.create({
    data: {
      requestId: fixture.requestId,
      projectId: fixture.projectId,
      requesterUserId: fixture.userId,
      status: "AWAITING_REQUESTER_APPROVAL",
    },
  });
}

async function cleanupFixture(fixture: Fixture): Promise<void> {
  if (prisma === undefined) return;

  await prisma.contractRepository.deleteMany({
    where: { projectId: fixture.projectId },
  });
  await prisma.approval.deleteMany({
    where: { projectId: fixture.projectId },
  });
  await prisma.contractVersion.deleteMany({
    where: { projectId: fixture.projectId },
  });
  await prisma.contractRoot.deleteMany({
    where: { projectId: fixture.projectId },
  });
  await prisma.request.deleteMany({
    where: { projectId: fixture.projectId },
  });
  await prisma.repository.deleteMany({
    where: { projectId: fixture.projectId },
  });
  await prisma.project.deleteMany({
    where: { projectId: fixture.projectId },
  });
  await prisma.user.deleteMany({ where: { userId: fixture.userId } });
}

async function withFixture(
  operation: (fixture: Fixture) => Promise<void>,
): Promise<void> {
  const fixture = createFixture();
  try {
    await insertFixture(fixture);
    await operation(fixture);
  } finally {
    await cleanupFixture(fixture);
  }
}

function contract(
  fixture: Fixture,
  goal: string,
): Record<string, unknown> {
  return {
    goal,
    acceptanceCriteria: ["The immutable version can be read back."],
    projectId: fixture.projectId,
    repositoryIds: [fixture.repositoryId],
    scope: [{ repositoryId: fixture.repositoryId, path: "src" }],
    forbiddenScope: [{ repositoryId: fixture.repositoryId, path: "prisma" }],
    constraints: ["Approved content is never overwritten."],
    nonGoals: ["Changing the existing version in place."],
    validationRequirements: [{ kind: "TEST", target: "version store" }],
    knownRisks: ["A stale version must not be reused."],
    humanGateConditions: ["Requester approval remains separate."],
    evidenceRefs: [],
  };
}

function appendInput(
  fixture: Fixture,
  versionId: string,
  contractValue: Record<string, unknown>,
  createdAt: Date,
): {
  projectContext: ReturnType<typeof createProjectContext>;
  contract: Record<string, unknown>;
  contractRootId: string;
  requestId: string;
  requesterUserId: string;
  contractVersionId: string;
  createdByUserId: string;
  createdAt: Date;
} {
  return {
    projectContext: createProjectContext(fixture.projectId),
    contract: contractValue,
    contractRootId: fixture.contractRootId,
    requestId: fixture.requestId,
    requesterUserId: fixture.userId,
    contractVersionId: versionId,
    createdByUserId: fixture.userId,
    createdAt,
  };
}

function store(): ReturnType<typeof createTaskContractVersionStore> {
  return createTaskContractVersionStore(database());
}

async function expectImmutable(operation: () => Promise<unknown>): Promise<void> {
  let caught: unknown;
  try {
    await operation();
  } catch (error: unknown) {
    caught = error;
  }
  assert.ok(caught instanceof TaskContractVersionStoreError);
  assert.equal(caught.code, TASK_CONTRACT_VERSION_STORE_IMMUTABLE_CODE);
  assert.doesNotMatch(caught.message, /credential|token|password|secret/iu);
}

before(async () => {
  if (!databaseIntegrationAvailable || testDatabaseUrl === undefined) return;

  prisma = new PrismaClient({
    datasources: { db: { url: testDatabaseUrl } },
  });
  await prisma.$connect();
});

after(async () => {
  await prisma?.$disconnect();
});

test(
  "dedicated Contract Version Store integration requires loopback awop_test",
  { skip: !integrationOptIn },
  () => {
    assert.equal(databaseConfigurationValid, true);
  },
);

test(
  "persists separate Root and Version rows and preserves the previous version",
  { skip: !databaseIntegrationAvailable },
  async () => {
    await withFixture(async (fixture) => {
      const firstContract = contract(fixture, "Persist the first contract.");
      const secondContract = contract(fixture, "Persist the revised contract.");
      const firstCreatedAt = new Date("2026-09-09T00:00:00.000Z");
      const secondCreatedAt = new Date("2026-09-09T00:01:00.000Z");
      const versionStore = store();

      const first = await versionStore.append(
        appendInput(fixture, fixture.versionOneId, firstContract, firstCreatedAt),
      );
      const second = await versionStore.append(
        appendInput(
          fixture,
          fixture.versionTwoId,
          secondContract,
          secondCreatedAt,
        ),
      );

      assert.equal(first.versionNumber, 1);
      assert.equal(second.versionNumber, 2);
      assert.notEqual(first.contentDigest, second.contentDigest);
      assert.equal(first.rootCreatedAt.getTime(), firstCreatedAt.getTime());
      assert.equal(second.rootCreatedAt.getTime(), firstCreatedAt.getTime());
      assert.equal(first.createdAt.getTime(), firstCreatedAt.getTime());
      assert.equal(second.createdAt.getTime(), secondCreatedAt.getTime());
      assert.equal(first.repositories[0]?.baseCommitSha, "base-commit-a");

      const roots = await database().contractRoot.findMany({
        where: { projectId: fixture.projectId },
      });
      const versions = await database().contractVersion.findMany({
        where: { projectId: fixture.projectId },
        orderBy: { versionNumber: "asc" },
      });
      assert.equal(roots.length, 1);
      assert.equal(roots[0]?.contractRootId, fixture.contractRootId);
      assert.deepEqual(
        versions.map((row) => row.versionNumber),
        [1, 2],
      );
      assert.equal(versions[0]?.goal, firstContract.goal);
      assert.equal(versions[1]?.goal, secondContract.goal);
      assert.equal(
        await database().contractRepository.count({
          where: { projectId: fixture.projectId },
        }),
        2,
      );

      const readFirst = await versionStore.read({
        projectContext: createProjectContext(fixture.projectId),
        contractVersionId: fixture.versionOneId,
      });
      assert.deepEqual(readFirst, first);

      const latestPending = await versionStore.readLatestPending({
        projectContext: createProjectContext(fixture.projectId),
        requestId: fixture.requestId,
      });
      assert.equal(latestPending?.contractVersionId, fixture.versionTwoId);
      assert.equal(latestPending?.versionNumber, 2);
    });
  },
);

test(
  "serializes concurrent appends under one Root and assigns unique version numbers",
  { skip: !databaseIntegrationAvailable },
  async () => {
    await withFixture(async (fixture) => {
      const versionStore = store();
      const createdAt = new Date("2026-09-09T00:02:00.000Z");
      await versionStore.append(
        appendInput(
          fixture,
          fixture.versionOneId,
          contract(fixture, "Seed the concurrent append test."),
          createdAt,
        ),
      );

      const [second, third] = await Promise.all([
        store().append(
          appendInput(
            fixture,
            fixture.versionTwoId,
            contract(fixture, "Concurrent revision A."),
            createdAt,
          ),
        ),
        store().append(
          appendInput(
            fixture,
            fixture.versionThreeId,
            contract(fixture, "Concurrent revision B."),
            createdAt,
          ),
        ),
      ]);

      assert.deepEqual(
        [second.versionNumber, third.versionNumber].sort((a, b) => a - b),
        [2, 3],
      );
      assert.notEqual(second.contractVersionId, third.contractVersionId);

      const persistedVersions = await database().contractVersion.findMany({
        where: { projectId: fixture.projectId },
        orderBy: { versionNumber: "asc" },
        select: { contractVersionId: true, versionNumber: true },
      });
      assert.deepEqual(
        persistedVersions.map((row) => row.versionNumber),
        [1, 2, 3],
      );
      const concurrentResultsByVersion = [second, third].sort(
        (left, right) => left.versionNumber - right.versionNumber,
      );
      assert.deepEqual(
        persistedVersions.map((row) => row.contractVersionId),
        [
          fixture.versionOneId,
          ...concurrentResultsByVersion.map(
            (record) => record.contractVersionId,
          ),
        ],
      );
    });
  },
);

test(
  "rejects update and delete and stops exposing an approved latest version",
  { skip: !databaseIntegrationAvailable },
  async () => {
    await withFixture(async (fixture) => {
      const versionStore = store();
      const firstCreatedAt = new Date("2026-09-09T00:03:00.000Z");
      const secondCreatedAt = new Date("2026-09-09T00:04:00.000Z");
      const first = await versionStore.append(
        appendInput(
          fixture,
          fixture.versionOneId,
          contract(fixture, "Keep the approved baseline."),
          firstCreatedAt,
        ),
      );
      const second = await versionStore.append(
        appendInput(
          fixture,
          fixture.versionTwoId,
          contract(fixture, "Approve only the latest revision."),
          secondCreatedAt,
        ),
      );

      const latestPending = await versionStore.readLatestPending({
        projectContext: createProjectContext(fixture.projectId),
        contractRootId: fixture.contractRootId,
      });
      assert.equal(latestPending?.contractVersionId, second.contractVersionId);

      await database().approval.create({
        data: {
          approvalId: nextId("approval"),
          projectId: fixture.projectId,
          contractVersionId: second.contractVersionId,
          requesterUserId: fixture.userId,
          decision: "APPROVED",
          reason: "The integration fixture approves the latest version.",
          decidedAt: new Date("2026-09-09T00:05:00.000Z"),
        },
      });

      assert.equal(
        await versionStore.readLatestPending({
          projectContext: createProjectContext(fixture.projectId),
          contractRootId: fixture.contractRootId,
        }),
        null,
      );

      await expectImmutable(() => versionStore.update({
        projectContext: createProjectContext(fixture.projectId),
        contractVersionId: second.contractVersionId,
        goal: "overwrite attempt",
      }));
      await expectImmutable(() => versionStore.delete({
        projectContext: createProjectContext(fixture.projectId),
        contractVersionId: second.contractVersionId,
      }));

      const unchanged = await versionStore.read({
        projectContext: createProjectContext(fixture.projectId),
        contractVersionId: second.contractVersionId,
      });
      assert.deepEqual(unchanged, second);
      assert.equal(
        await database().contractVersion.count({
          where: { projectId: fixture.projectId },
        }),
        2,
      );
      assert.equal(first.versionNumber, 1);
    });
  },
);
