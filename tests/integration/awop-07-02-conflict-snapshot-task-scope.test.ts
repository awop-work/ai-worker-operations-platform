import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { PrismaClient } from "@prisma/client";

import { evaluatePhysicalOverlap } from "@/src/control-server/conflict/conflict-physical-overlap.js";
import { evaluateSemanticImpact } from "@/src/control-server/conflict/conflict-semantic-impact.js";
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
  path: string;
  semanticId: string;
  mapVersionNumber: number;
}>;

type Fixture = Readonly<{
  userId: string;
  projectId: string;
  repositoryId: string;
  restoreGeneration: bigint;
  mapNodeIds: readonly string[];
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
  return `awop-07-02-r1-${process.pid}-${fixtureSequence}-${kind}`;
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
  const repositoryId = nextId("repository");
  const restoreGeneration = BigInt(Date.now()) * 1_000_000n + BigInt(process.pid) * 1_000n + BigInt(fixtureSequence);
  const mapNodeIds = [nextId("map-node-a"), nextId("map-node-b")];
  const taskDefinitions: ReadonlyArray<{
    key: "a" | "b" | "c";
    path: string;
    semanticId: string;
    mapNodeId: string;
    mapVersionNumber: number;
  }> = [
    { key: "a", path: "src/a.ts", semanticId: "payments.v1", mapNodeId: mapNodeIds[0]!, mapVersionNumber: 1 },
    { key: "b", path: "src/b.ts", semanticId: "orders.v1", mapNodeId: mapNodeIds[1]!, mapVersionNumber: 2 },
    { key: "c", path: "src/c.ts", semanticId: "orders.v1", mapNodeId: mapNodeIds[1]!, mapVersionNumber: 3 },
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
  }));
  fixture = {
    userId,
    projectId,
    repositoryId,
    restoreGeneration,
    mapNodeIds,
    tasks,
  };
  const now = new Date("2026-09-04T00:00:00.000Z");

  await database().$transaction(async (transaction) => {
    await transaction.user.create({
      data: { userId, githubNumericId: nextGithubId(), githubAccountName: userId },
    });
    await transaction.project.create({
      data: { projectId, name: "Conflict snapshot task scope test", createdByUserId: userId },
    });
    await transaction.repository.create({
      data: {
        repositoryId,
        projectId,
        normalizedIdentifier: `${projectId}/repository`,
        baseBranch: "main",
        currentCommitSha: "base-commit-r1",
        status: "ACTIVE",
        createdByUserId: userId,
      },
    });
    await transaction.restoreGeneration.create({
      data: {
        generation: restoreGeneration,
        isCurrent: false,
        activatedAt: now,
        reasonCode: "awop-07-02-r1-test",
      },
    });
    for (const task of tasks) {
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
          goal: `Conflict snapshot task ${task.key}`,
          acceptanceCriteria: [],
          scope: [{ repositoryId, path: task.path }],
          forbiddenScope: [],
          constraints: [],
          nonGoals: [],
          validationRequirements: [],
          knownRisks: [],
          humanGateConditions: [],
          evidenceRefs: [],
          contentDigest: `sha256:awop-07-02-r1-contract-${task.key}`,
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
          scope: [{ repositoryId, path: task.path }],
          createdByUserId: userId,
        },
      });
      await transaction.task.create({
        data: {
          taskId: task.taskId,
          projectId,
          taskPlanId: task.taskPlanId,
          title: `Conflict snapshot task ${task.key}`,
          taskKind: "IMPLEMENT",
          displayState: "READY",
          scope: [{ repositoryId, path: task.path }],
          createdByUserId: userId,
        },
      });
      await transaction.taskRepository.create({
        data: {
          projectId,
          taskId: task.taskId,
          repositoryId,
          baseBranch: "main",
          baseCommitSha: "base-commit-r1",
          scope: [{ repositoryId, path: task.path }],
          scopeDigest: `sha256:awop-07-02-r1-scope-${task.key}`,
        },
      });
    }
    await transaction.mapNode.createMany({
      data: [
        {
          mapNodeId: mapNodeIds[0]!,
          projectId,
          repositoryId,
          mapKind: "REPOSITORY_CODE_GRAPH",
          nodeKind: "FILE",
          identityKey: "file:src/a.ts",
        },
        {
          mapNodeId: mapNodeIds[1]!,
          projectId,
          repositoryId,
          mapKind: "REPOSITORY_CODE_GRAPH",
          nodeKind: "FILE",
          identityKey: "file:src/b.ts",
        },
      ],
    });
    for (const task of tasks) {
      await transaction.mapVersion.create({
        data: {
          mapVersionId: task.mapVersionId,
          projectId,
          repositoryId,
          versionNumber: task.mapVersionNumber,
          mapKind: "REPOSITORY_CODE_GRAPH",
          baseCommitSha: "base-commit-r1",
          sourceDigest: `sha256:awop-07-02-r1-map-${task.key}`,
          status: task.key === "c" ? "CURRENT" : "SUPERSEDED",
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
          contentDigest: `sha256:awop-07-02-r1-evidence-${task.key}`,
          safeSummary: { task: task.key },
          status: "CONFIRMED",
          restoreGeneration,
          createdByUserId: userId,
        },
      });
      const semanticState = {
        semantic: {
          api: {
            identity: task.semanticId,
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
          accessMode: "WRITE",
          operation: "MODIFY",
          beforeState: semanticState,
          afterState: semanticState,
          phase: "PLANNED",
          evidenceId: task.evidenceId,
        },
      });
    }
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
        where: { projectId: current.projectId, mapNodeId: { in: current.mapNodeIds } },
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
        where: { projectId: current.projectId, repositoryId: current.repositoryId },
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

test("keeps Task A and B snapshots free of Task C impact before C0 and C1", {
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
  const snapshotC = await readConflictSnapshot(database(), {
    projectId: fixture.projectId,
    taskId: taskC.taskId,
  });

  assert.deepEqual(snapshotA.input.taskImpacts.map((impact) => impact.taskId), [taskA.taskId]);
  assert.deepEqual(snapshotB.input.taskImpacts.map((impact) => impact.taskId), [taskB.taskId]);
  assert.deepEqual(snapshotC.input.taskImpacts.map((impact) => impact.taskId), [taskC.taskId]);
  assert.deepEqual(snapshotA.input.mapVersions.map((map) => map.mapVersionId), [taskA.mapVersionId]);
  assert.deepEqual(snapshotB.input.mapVersions.map((map) => map.mapVersionId), [taskB.mapVersionId]);
  assert.deepEqual(snapshotA.input.evidenceRefs.map((evidence) => evidence.evidenceId), [taskA.evidenceId]);
  assert.deepEqual(snapshotB.input.evidenceRefs.map((evidence) => evidence.evidenceId), [taskB.evidenceId]);
  assert.deepEqual(snapshotA.input.relatedTasks, []);
  assert.deepEqual(snapshotB.input.relatedTasks, []);
  assert.deepEqual(
    {
      mapKind: snapshotA.input.taskImpacts[0]?.mapKind,
      nodeKind: snapshotA.input.taskImpacts[0]?.nodeKind,
      identityKey: snapshotA.input.taskImpacts[0]?.identityKey,
    },
    {
      mapKind: "REPOSITORY_CODE_GRAPH",
      nodeKind: "FILE",
      identityKey: "file:src/a.ts",
    },
  );
  assert.deepEqual(
    {
      mapKind: snapshotB.input.taskImpacts[0]?.mapKind,
      nodeKind: snapshotB.input.taskImpacts[0]?.nodeKind,
      identityKey: snapshotB.input.taskImpacts[0]?.identityKey,
    },
    {
      mapKind: "REPOSITORY_CODE_GRAPH",
      nodeKind: "FILE",
      identityKey: "file:src/b.ts",
    },
  );

  const physical = evaluatePhysicalOverlap(snapshotA, snapshotB);
  assert.equal(physical.decision, "NO_CONFLICT");
  assert.deepEqual(physical.conflicts, []);
  const semantic = evaluateSemanticImpact(snapshotA, snapshotB);
  assert.equal(semantic.decision, "NO_CONFLICT");
  assert.equal(semantic.unknown, false);
  assert.deepEqual(semantic.evidence, []);
  assert.deepEqual(semantic.conflicts, []);
});
