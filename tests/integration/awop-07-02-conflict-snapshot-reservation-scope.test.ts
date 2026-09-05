import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { PrismaClient } from "@prisma/client";

import { evaluatePhysicalOverlap } from "@/src/control-server/conflict/conflict-physical-overlap.js";
import { readConflictSnapshot } from "@/src/control-server/conflict/conflict-snapshot.js";

const integrationOptIn = process.env.RUN_DATABASE_INTEGRATION === "1";
const testDatabaseUrl = process.env.TEST_DATABASE_URL?.trim();
const localHosts = new Set(["localhost", "127.0.0.1", "::1"]);

function isDedicatedTestDatabaseUrl(value: string | undefined): value is string {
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

type TaskFixture = Readonly<{
  key: "a" | "b" | "c";
  requestId: string;
  contractRootId: string;
  contractVersionId: string;
  taskPlanId: string;
  taskId: string;
  taskImpactId: string;
  evidenceId: string;
  mapVersionId: string;
  mapVersionNodeId: string;
  mapNodeId: string;
  repositoryId?: string;
  path?: string;
  mapVersionNumber?: number;
}>;

type Fixture = Readonly<{
  userId: string;
  projectId: string;
  repositoryAId: string;
  repositoryBId: string;
  restoreGeneration: bigint;
  runnerId: string;
  claimId: string;
  reservationId: string;
  tasks: readonly TaskFixture[];
}>;

let prisma: PrismaClient | undefined;
let fixtureSequence = 0;
let fixture: Fixture | undefined;

function database(): PrismaClient {
  assert.ok(prisma, "Database integration is disabled.");
  return prisma;
}

function nextId(kind: string): string {
  fixtureSequence += 1;
  return `awop-07-02-r4-${process.pid}-${fixtureSequence}-${kind}`;
}

function nextGithubId(): bigint {
  fixtureSequence += 1;
  return BigInt(Date.now()) * 1_000_000n + BigInt(process.pid) * 1_000n + BigInt(fixtureSequence);
}

before(async () => {
  if (!integrationOptIn) return;
  assert.ok(
    isDedicatedTestDatabaseUrl(testDatabaseUrl),
    "TEST_DATABASE_URL must point to the local awop_test database.",
  );
  prisma = new PrismaClient({ datasources: { db: { url: testDatabaseUrl } } });
  try {
    await prisma.$connect();
  } catch {
    throw new Error("Dedicated local awop_test PostgreSQL is unavailable.");
  }

  const userId = nextId("user");
  const projectId = nextId("project");
  const repositoryAId = nextId("repository-a");
  const repositoryBId = nextId("repository-b");
  const restoreGeneration = BigInt(Date.now()) * 1_000_000n + BigInt(process.pid) * 1_000n + BigInt(fixtureSequence);
  const runnerId = nextId("runner");
  const claimId = nextId("claim-c");
  const reservationId = nextId("reservation-c");
  const taskDefinitions: ReadonlyArray<{
    key: "a" | "b" | "c";
    repositoryId?: string;
    path?: string;
    mapVersionNumber?: number;
  }> = [
    { key: "a", repositoryId: repositoryAId, path: "src/a.ts", mapVersionNumber: 1 },
    { key: "b", repositoryId: repositoryAId, path: "src/b.ts", mapVersionNumber: 2 },
    { key: "c" },
  ];
  const tasks = taskDefinitions.map((definition) => ({
    ...definition,
    requestId: nextId(`request-${definition.key}`),
    contractRootId: nextId(`contract-root-${definition.key}`),
    contractVersionId: nextId(`contract-version-${definition.key}`),
    taskPlanId: nextId(`task-plan-${definition.key}`),
    taskId: nextId(`task-${definition.key}`),
    taskImpactId: nextId(`task-impact-${definition.key}`),
    evidenceId: nextId(`evidence-${definition.key}`),
    mapVersionId: nextId(`map-version-${definition.key}`),
    mapVersionNodeId: nextId(`map-version-node-${definition.key}`),
    mapNodeId: nextId(`map-node-${definition.key}`),
  }));
  fixture = {
    userId,
    projectId,
    repositoryAId,
    repositoryBId,
    restoreGeneration,
    runnerId,
    claimId,
    reservationId,
    tasks,
  };
  const now = new Date("2026-09-04T00:00:00.000Z");

  await database().$transaction(async (transaction) => {
    await transaction.user.create({
      data: { userId, githubNumericId: nextGithubId(), githubAccountName: userId },
    });
    await transaction.project.create({
      data: { projectId, name: "Conflict snapshot reservation scope test", createdByUserId: userId },
    });
    await transaction.repository.createMany({
      data: [
        {
          repositoryId: repositoryAId,
          projectId,
          normalizedIdentifier: `${projectId}/repository-a`,
          baseBranch: "main",
          currentCommitSha: "base-commit-a",
          status: "ACTIVE",
          createdByUserId: userId,
        },
        {
          repositoryId: repositoryBId,
          projectId,
          normalizedIdentifier: `${projectId}/repository-b`,
          baseBranch: "main",
          currentCommitSha: "base-commit-b",
          status: "ACTIVE",
          createdByUserId: userId,
        },
      ],
    });
    await transaction.restoreGeneration.create({
      data: {
        generation: restoreGeneration,
        isCurrent: false,
        activatedAt: now,
        reasonCode: "awop-07-02-r4-test",
      },
    });

    for (const task of tasks) {
      const scope = task.repositoryId === undefined || task.path === undefined
        ? []
        : [{ repositoryId: task.repositoryId, path: task.path }];
      await transaction.request.create({
        data: {
          requestId: task.requestId,
          projectId,
          requesterUserId: userId,
          status: "APPROVED",
        },
      });
      await transaction.contractRoot.create({
        data: {
          contractRootId: task.contractRootId,
          projectId,
          requestId: task.requestId,
          requesterUserId: userId,
        },
      });
      await transaction.contractVersion.create({
        data: {
          contractVersionId: task.contractVersionId,
          projectId,
          contractRootId: task.contractRootId,
          versionNumber: 1,
          goal: `Conflict snapshot reservation scope task ${task.key}`,
          acceptanceCriteria: [],
          scope,
          forbiddenScope: [],
          constraints: [],
          nonGoals: [],
          validationRequirements: [],
          knownRisks: [],
          humanGateConditions: [],
          evidenceRefs: [],
          contentDigest: `sha256:awop-07-02-r4-contract-${task.key}`,
          createdByUserId: userId,
        },
      });
      await transaction.taskPlan.create({
        data: {
          taskPlanId: task.taskPlanId,
          projectId,
          requestId: task.requestId,
          approvedContractVersionId: task.contractVersionId,
          revisionNumber: 1,
          status: "READY",
          scope,
          createdByUserId: userId,
        },
      });
      await transaction.task.create({
        data: {
          taskId: task.taskId,
          projectId,
          taskPlanId: task.taskPlanId,
          title: `Conflict snapshot reservation scope task ${task.key}`,
          taskKind: "IMPLEMENT",
          displayState: "READY",
          scope,
          createdByUserId: userId,
        },
      });
      if (task.repositoryId === undefined || task.path === undefined) continue;
      await transaction.taskRepository.create({
        data: {
          projectId,
          taskId: task.taskId,
          repositoryId: task.repositoryId,
          baseBranch: "main",
          baseCommitSha: `base-commit-${task.key}`,
          scope,
          scopeDigest: `sha256:awop-07-02-r4-scope-${task.key}`,
        },
      });
      await transaction.mapNode.create({
        data: {
          mapNodeId: task.mapNodeId,
          projectId,
          repositoryId: task.repositoryId,
          mapKind: "REPOSITORY_CODE_GRAPH",
          nodeKind: "FILE",
          identityKey: `file:${task.path}`,
        },
      });
      await transaction.mapVersion.create({
        data: {
          mapVersionId: task.mapVersionId,
          projectId,
          repositoryId: task.repositoryId,
          versionNumber: task.mapVersionNumber ?? 1,
          mapKind: "REPOSITORY_CODE_GRAPH",
          baseCommitSha: `base-commit-${task.key}`,
          sourceDigest: `sha256:awop-07-02-r4-map-${task.key}`,
          status: task.key === "b" ? "CURRENT" : "SUPERSEDED",
          restoreGeneration,
        },
      });
      await transaction.mapVersionNode.create({
        data: {
          mapVersionNodeId: task.mapVersionNodeId,
          projectId,
          mapVersionId: task.mapVersionId,
          mapNodeId: task.mapNodeId,
          status: "ACTIVE",
        },
      });
      await transaction.evidence.create({
        data: {
          evidenceId: task.evidenceId,
          projectId,
          taskId: task.taskId,
          contractVersionId: task.contractVersionId,
          mapVersionId: task.mapVersionId,
          evidenceKind: "CONFLICT",
          sourceKind: "SERVER",
          contentDigest: `sha256:awop-07-02-r4-evidence-${task.key}`,
          safeSummary: { task: task.key },
          status: "CONFIRMED",
          restoreGeneration,
          createdByUserId: userId,
        },
      });
      const semanticState = {
        semantic: {
          api: {
            identity: `reservation-scope.${task.key}.v1`,
            state: { response: task.key },
          },
        },
      };
      await transaction.taskImpact.create({
        data: {
          taskImpactId: task.taskImpactId,
          projectId,
          taskId: task.taskId,
          mapVersionId: task.mapVersionId,
          mapNodeId: task.mapNodeId,
          accessMode: "READ",
          operation: "INSPECT",
          beforeState: semanticState,
          afterState: semanticState,
          phase: "PLANNED",
          evidenceId: task.evidenceId,
        },
      });
    }

    const taskC = tasks.find((task) => task.key === "c");
    assert.ok(taskC);
    await transaction.runner.create({
      data: {
        runnerId,
        ownerUserId: userId,
        displayName: "Conflict reservation scope runner",
        platform: "MACOS",
        status: "AVAILABLE",
      },
    });
    await transaction.claim.create({
      data: {
        claimId,
        projectId,
        taskId: taskC.taskId,
        assigneeUserId: userId,
        runnerId,
        status: "ACTIVE",
        restoreGeneration,
        version: 5,
        claimedAt: now,
      },
    });
    await transaction.changeReservation.create({
      data: {
        changeReservationId: reservationId,
        projectId,
        taskId: taskC.taskId,
        claimId,
        repositoryId: repositoryBId,
        reservationKind: "WRITE",
        range: [{ path: "src/unrelated.ts" }],
        baseCommitSha: "base-commit-b",
        status: "HELD",
        version: 7,
      },
    });
  });
});

after(async () => {
  if (prisma === undefined) return;
  const current = fixture;
  if (current !== undefined) {
    await prisma.$transaction(async (transaction) => {
      const taskIds = current.tasks.map((task) => task.taskId);
      const requestIds = current.tasks.map((task) => task.requestId);
      const contractRootIds = current.tasks.map((task) => task.contractRootId);
      const contractVersionIds = current.tasks.map((task) => task.contractVersionId);
      const taskPlanIds = current.tasks.map((task) => task.taskPlanId);
      const taskImpactIds = current.tasks.map((task) => task.taskImpactId);
      const evidenceIds = current.tasks.map((task) => task.evidenceId);
      const mapVersionIds = current.tasks.map((task) => task.mapVersionId);
      const mapVersionNodeIds = current.tasks.map((task) => task.mapVersionNodeId);
      const mapNodeIds = current.tasks.map((task) => task.mapNodeId);
      await transaction.changeReservation.deleteMany({
        where: { projectId: current.projectId, changeReservationId: current.reservationId },
      });
      await transaction.claim.deleteMany({
        where: { projectId: current.projectId, claimId: current.claimId },
      });
      await transaction.runner.deleteMany({ where: { runnerId: current.runnerId } });
      await transaction.taskImpact.deleteMany({
        where: { projectId: current.projectId, taskImpactId: { in: taskImpactIds } },
      });
      await transaction.evidence.deleteMany({
        where: { projectId: current.projectId, evidenceId: { in: evidenceIds } },
      });
      await transaction.mapVersionNode.deleteMany({
        where: { projectId: current.projectId, mapVersionNodeId: { in: mapVersionNodeIds } },
      });
      await transaction.mapNode.deleteMany({
        where: { projectId: current.projectId, mapNodeId: { in: mapNodeIds } },
      });
      await transaction.mapVersion.deleteMany({
        where: { projectId: current.projectId, mapVersionId: { in: mapVersionIds } },
      });
      await transaction.taskRepository.deleteMany({
        where: { projectId: current.projectId, taskId: { in: taskIds } },
      });
      await transaction.task.deleteMany({
        where: { projectId: current.projectId, taskId: { in: taskIds } },
      });
      await transaction.taskPlan.deleteMany({
        where: { projectId: current.projectId, taskPlanId: { in: taskPlanIds } },
      });
      await transaction.contractVersion.deleteMany({
        where: { projectId: current.projectId, contractVersionId: { in: contractVersionIds } },
      });
      await transaction.contractRoot.deleteMany({
        where: { projectId: current.projectId, contractRootId: { in: contractRootIds } },
      });
      await transaction.request.deleteMany({
        where: { projectId: current.projectId, requestId: { in: requestIds } },
      });
      await transaction.repository.deleteMany({
        where: {
          projectId: current.projectId,
          repositoryId: { in: [current.repositoryAId, current.repositoryBId] },
        },
      });
      await transaction.project.deleteMany({ where: { projectId: current.projectId } });
      await transaction.restoreGeneration.deleteMany({ where: { generation: current.restoreGeneration } });
      await transaction.user.deleteMany({ where: { userId: current.userId } });
    });
  }
  await prisma.$disconnect();
  prisma = undefined;
  fixture = undefined;
});

test("keeps a held Reservation repository in context without widening the physical target", {
  skip: !integrationOptIn,
}, async () => {
  assert.ok(fixture);
  const taskA = fixture.tasks.find((task) => task.key === "a");
  const taskB = fixture.tasks.find((task) => task.key === "b");
  const taskC = fixture.tasks.find((task) => task.key === "c");
  assert.ok(taskA);
  assert.ok(taskB);
  assert.ok(taskC);

  const snapshotA = await readConflictSnapshot(database(), {
    projectId: fixture.projectId,
    taskId: taskA.taskId,
  });
  const snapshotB = await readConflictSnapshot(database(), {
    projectId: fixture.projectId,
    taskId: taskB.taskId,
  });
  const snapshotARepeat = await readConflictSnapshot(database(), {
    projectId: fixture.projectId,
    taskId: taskA.taskId,
  });

  assert.deepEqual(
    snapshotA.input.repositories.map((repository) => repository.repositoryId),
    [fixture.repositoryAId],
  );
  assert.deepEqual(
    snapshotA.input.analysisScopes.map((scope) => scope.repositoryId),
    [fixture.repositoryAId],
  );
  assert.deepEqual(
    snapshotA.input.taskImpacts.map((impact) => impact.taskId),
    [taskA.taskId],
  );
  assert.deepEqual(
    snapshotA.input.reservations,
    [{
      projectId: fixture.projectId,
      reservationId: fixture.reservationId,
      taskId: taskC.taskId,
      revision: 7,
    }],
  );
  assert.deepEqual(
    snapshotA.input.claims,
    [{
      projectId: fixture.projectId,
      claimId: fixture.claimId,
      taskId: taskC.taskId,
      revision: 5,
    }],
  );
  assert.ok(snapshotA.references.some((item) =>
    item.kind === "REPOSITORY" && item.referenceId === fixture.repositoryBId,
  ));
  assert.deepEqual(
    snapshotA.references.find((item) => item.kind === "RESERVATION"),
    {
      projectId: fixture.projectId,
      kind: "RESERVATION",
      referenceId: fixture.reservationId,
      revision: 7,
    },
  );
  assert.ok(snapshotA.references.some((item) =>
    item.kind === "CLAIM" && item.referenceId === fixture.claimId,
  ));

  assert.deepEqual(
    snapshotB.input.repositories.map((repository) => repository.repositoryId),
    [fixture.repositoryAId],
  );
  assert.deepEqual(snapshotA.inputHash, snapshotARepeat.inputHash);
  assert.deepEqual(snapshotA.references, snapshotARepeat.references);

  const physical = evaluatePhysicalOverlap(snapshotA, snapshotB);
  assert.equal(physical.decision, "NO_CONFLICT");
  assert.equal(physical.unknown, false);
  assert.deepEqual(physical.evidence, []);
  assert.deepEqual(physical.conflicts, []);
  assert.deepEqual(physical, evaluatePhysicalOverlap(snapshotB, snapshotA));
  assert.deepEqual(physical, evaluatePhysicalOverlap(snapshotA, snapshotB));
});
