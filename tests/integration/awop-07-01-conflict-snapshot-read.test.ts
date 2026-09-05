import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { PrismaClient } from "@prisma/client";

import {
  CONFLICT_SNAPSHOT_REQUIRED_VERSION_MISSING_CODE,
  ConflictSnapshotReadError,
  compareConflictSnapshots,
  readConflictSnapshot,
} from "@/src/control-server/conflict/conflict-snapshot.js";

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

let prisma: PrismaClient | undefined;
let fixtureSequence = 0;
let fixture:
  | Readonly<{
      userId: string;
      projectId: string;
      repositoryId: string;
      requestId: string;
      contractRootId: string;
      contractVersionId: string;
      taskPlanId: string;
      taskId: string;
      mapVersionId: string;
      mapNodeId: string;
      mapVersionNodeId: string;
      taskImpactId: string;
      queueEntryId: string;
      runnerId: string;
      claimId: string;
      reservationId: string;
      restoreGeneration: bigint;
    }>
  | undefined;

function database(): PrismaClient {
  assert.ok(prisma, "Database integration is disabled.");
  return prisma;
}

function nextId(kind: string): string {
  fixtureSequence += 1;
  return `awop-07-01-c1-${process.pid}-${fixtureSequence}-${kind}`;
}

function nextGithubId(): bigint {
  fixtureSequence += 1;
  return BigInt(Date.now()) * 1000n + BigInt(process.pid % 1000) + BigInt(fixtureSequence);
}

before(async () => {
  if (!integrationOptIn) return;
  assert.ok(
    isDedicatedTestDatabaseUrl(testDatabaseUrl),
    "TEST_DATABASE_URL must point to the local awop_test database.",
  );
  prisma = new PrismaClient({ datasources: { db: { url: testDatabaseUrl } } });
  await prisma.$connect();

  const userId = nextId("user");
  const projectId = nextId("project");
  const repositoryId = nextId("repository");
  const requestId = nextId("request");
  const contractRootId = nextId("contract-root");
  const contractVersionId = nextId("contract-version");
  const taskPlanId = nextId("task-plan");
  const taskId = nextId("task");
  const mapVersionId = nextId("map-version");
  const mapNodeId = nextId("map-node");
  const mapVersionNodeId = nextId("map-version-node");
  const taskImpactId = nextId("task-impact");
  const queueEntryId = nextId("queue-entry");
  const runnerId = nextId("runner");
  const claimId = nextId("claim");
  const reservationId = nextId("reservation");
  const restoreGeneration = BigInt(Date.now()) * 1000n + BigInt(process.pid % 1000);
  const now = new Date("2026-09-02T00:00:00.000Z");

  fixture = {
    userId,
    projectId,
    repositoryId,
    requestId,
    contractRootId,
    contractVersionId,
    taskPlanId,
    taskId,
    mapVersionId,
    mapNodeId,
    mapVersionNodeId,
    taskImpactId,
    queueEntryId,
    runnerId,
    claimId,
    reservationId,
    restoreGeneration,
  };

  await database().$transaction(async (transaction) => {
    await transaction.user.create({
      data: { userId, githubNumericId: nextGithubId(), githubAccountName: userId },
    });
    await transaction.project.create({
      data: { projectId, name: "Conflict snapshot test", createdByUserId: userId },
    });
    await transaction.repository.create({
      data: {
        repositoryId,
        projectId,
        normalizedIdentifier: `${projectId}/repository`,
        baseBranch: "main",
        currentCommitSha: "base-commit-a",
        status: "ACTIVE",
        createdByUserId: userId,
      },
    });
    await transaction.request.create({
      data: { requestId, projectId, requesterUserId: userId, status: "APPROVED" },
    });
    await transaction.contractRoot.create({
      data: { contractRootId, projectId, requestId, requesterUserId: userId },
    });
    await transaction.contractVersion.create({
      data: {
        contractVersionId,
        projectId,
        contractRootId,
        versionNumber: 1,
        goal: "Conflict snapshot",
        acceptanceCriteria: [],
        scope: [{ repositoryId, path: "src" }],
        forbiddenScope: [],
        constraints: [],
        nonGoals: [],
        validationRequirements: [],
        knownRisks: [],
        humanGateConditions: [],
        evidenceRefs: [],
        contentDigest: "sha256:contract",
        createdByUserId: userId,
      },
    });
    await transaction.taskPlan.create({
      data: {
        taskPlanId,
        projectId,
        requestId,
        approvedContractVersionId: contractVersionId,
        revisionNumber: 1,
        status: "READY",
        scope: [{ repositoryId, path: "src" }],
        createdByUserId: userId,
      },
    });
    await transaction.task.create({
      data: {
        taskId,
        projectId,
        taskPlanId,
        title: "Conflict snapshot task",
        taskKind: "IMPLEMENT",
        displayState: "READY",
        scope: [{ repositoryId, path: "src" }],
        createdByUserId: userId,
      },
    });
    await transaction.taskRepository.create({
      data: {
        projectId,
        taskId,
        repositoryId,
        baseBranch: "main",
        baseCommitSha: "base-commit-a",
        scope: [{ repositoryId, path: "src" }],
        scopeDigest: "sha256:scope",
      },
    });
    await transaction.restoreGeneration.create({
      data: {
        generation: restoreGeneration,
        isCurrent: false,
        activatedAt: now,
        reasonCode: "awop-07-01-c1-test",
      },
    });
    await transaction.mapVersion.create({
      data: {
        mapVersionId,
        projectId,
        repositoryId,
        versionNumber: 3,
        mapKind: "REPOSITORY_CODE_GRAPH",
        baseCommitSha: "base-commit-a",
        sourceDigest: "sha256:tree",
        status: "CURRENT",
        restoreGeneration,
      },
    });
    await transaction.mapNode.create({
      data: {
        mapNodeId,
        projectId,
        repositoryId,
        mapKind: "REPOSITORY_CODE_GRAPH",
        nodeKind: "FILE",
        identityKey: "src/example.ts",
      },
    });
    await transaction.mapVersionNode.create({
      data: {
        mapVersionNodeId,
        projectId,
        mapVersionId,
        mapNodeId,
        status: "ACTIVE",
      },
    });
    await transaction.taskImpact.create({
      data: {
        taskImpactId,
        projectId,
        taskId,
        mapVersionId,
        mapNodeId,
        accessMode: "WRITE",
        operation: "MODIFY",
        beforeState: { exists: true },
        afterState: { exists: true, changed: true },
        phase: "PLANNED",
      },
    });
    await transaction.runner.create({
      data: {
        runnerId,
        ownerUserId: userId,
        displayName: "Conflict snapshot runner",
        platform: "MACOS",
        status: "AVAILABLE",
      },
    });
    await transaction.taskQueueEntry.create({
      data: {
        queueEntryId,
        projectId,
        taskId,
        queueSequence: BigInt(fixtureSequence),
        status: "QUEUED",
        eligibleAt: now,
        enqueuedAt: now,
        restoreGeneration,
      },
    });
    await transaction.claim.create({
      data: {
        claimId,
        projectId,
        taskId,
        assigneeUserId: userId,
        runnerId,
        status: "ACTIVE",
        restoreGeneration,
        claimedAt: now,
      },
    });
    await transaction.changeReservation.create({
      data: {
        changeReservationId: reservationId,
        projectId,
        taskId,
        claimId,
        repositoryId,
        reservationKind: "WRITE",
        range: [{ path: "src/example.ts" }],
        baseCommitSha: "base-commit-a",
        status: "HELD",
      },
    });
  });
});

after(async () => {
  if (prisma === undefined || fixture === undefined) return;
  const current = fixture;
  await prisma.$transaction(async (transaction) => {
    await transaction.changeReservation.deleteMany({
      where: { projectId: current.projectId, changeReservationId: current.reservationId },
    });
    await transaction.claim.deleteMany({
      where: { projectId: current.projectId, claimId: current.claimId },
    });
    await transaction.taskQueueEntry.deleteMany({
      where: { projectId: current.projectId, queueEntryId: current.queueEntryId },
    });
    await transaction.taskImpact.deleteMany({
      where: { projectId: current.projectId, taskImpactId: current.taskImpactId },
    });
    await transaction.mapVersionNode.deleteMany({ where: { projectId: current.projectId, mapVersionNodeId: current.mapVersionNodeId } });
    await transaction.mapNode.deleteMany({ where: { projectId: current.projectId, mapNodeId: current.mapNodeId } });
    await transaction.mapVersion.deleteMany({ where: { projectId: current.projectId, mapVersionId: current.mapVersionId } });
    await transaction.taskRepository.deleteMany({ where: { projectId: current.projectId, taskId: current.taskId, repositoryId: current.repositoryId } });
    await transaction.task.deleteMany({ where: { projectId: current.projectId, taskId: current.taskId } });
    await transaction.taskPlan.deleteMany({ where: { projectId: current.projectId, taskPlanId: current.taskPlanId } });
    await transaction.contractVersion.deleteMany({ where: { projectId: current.projectId, contractVersionId: current.contractVersionId } });
    await transaction.contractRoot.deleteMany({ where: { projectId: current.projectId, contractRootId: current.contractRootId } });
    await transaction.request.deleteMany({ where: { projectId: current.projectId, requestId: current.requestId } });
    await transaction.repository.deleteMany({ where: { projectId: current.projectId, repositoryId: current.repositoryId } });
    await transaction.runner.deleteMany({ where: { runnerId: current.runnerId } });
    await transaction.project.deleteMany({ where: { projectId: current.projectId } });
    await transaction.restoreGeneration.deleteMany({ where: { generation: current.restoreGeneration } });
    await transaction.user.deleteMany({ where: { userId: current.userId } });
  });
  await prisma.$disconnect();
  prisma = undefined;
  fixture = undefined;
});

test("reads one project-scoped Conflict snapshot with all revision references", {
  skip: !integrationOptIn,
}, async () => {
  assert.ok(fixture);
  const snapshot = await readConflictSnapshot(database(), {
    projectId: fixture.projectId,
    taskId: fixture.taskId,
  });

  assert.equal(snapshot.projectId, fixture.projectId);
  assert.equal(snapshot.input.taskContractVersion.contractVersionId, fixture.contractVersionId);
  assert.equal(snapshot.input.repositories[0]?.baseCommitSha, "base-commit-a");
  assert.equal(snapshot.input.mapVersions[0]?.versionNumber, 3);
  assert.equal(snapshot.input.queue.revision, 0);
  assert.equal(snapshot.input.claims[0]?.claimId, fixture.claimId);
  assert.equal(snapshot.input.reservations[0]?.reservationId, fixture.reservationId);
  assert.equal(snapshot.decisionIdentity.inputHash, snapshot.inputHash);
  assert.ok(snapshot.references.some((item) => item.kind === "MAP_VERSION" && item.revision === 0));
});

test("fails safely when a required Task version source is absent", {
  skip: !integrationOptIn,
}, async () => {
  assert.ok(fixture);
  await assert.rejects(
    readConflictSnapshot(database(), { projectId: fixture.projectId, taskId: nextId("missing-task") }),
    (error: unknown) => {
      assert.ok(error instanceof ConflictSnapshotReadError);
      assert.equal(error.code, CONFLICT_SNAPSHOT_REQUIRED_VERSION_MISSING_CODE);
      assert.equal(error.field, "task");
      return true;
    },
  );
});

test("compares a captured snapshot with a later repository revision", {
  skip: !integrationOptIn,
}, async () => {
  assert.ok(fixture);
  const beforeSnapshot = await readConflictSnapshot(database(), {
    projectId: fixture.projectId,
    taskId: fixture.taskId,
  });
  await database().repository.update({
    where: { projectId_repositoryId: { projectId: fixture.projectId, repositoryId: fixture.repositoryId } },
    data: { version: { increment: 1 } },
  });
  const afterSnapshot = await readConflictSnapshot(database(), {
    projectId: fixture.projectId,
    taskId: fixture.taskId,
  });
  const comparison = compareConflictSnapshots(beforeSnapshot, afterSnapshot);
  assert.equal(comparison.changed, true);
  assert.ok(comparison.changedReferences.some((item) => item.kind === "REPOSITORY"));
});

test("detects a TaskRepository base commit update through the input hash", {
  skip: !integrationOptIn,
}, async () => {
  assert.ok(fixture);
  const beforeSnapshot = await readConflictSnapshot(database(), {
    projectId: fixture.projectId,
    taskId: fixture.taskId,
  });
  await database().taskRepository.update({
    where: {
      projectId_taskId_repositoryId: {
        projectId: fixture.projectId,
        taskId: fixture.taskId,
        repositoryId: fixture.repositoryId,
      },
    },
    data: { baseCommitSha: "base-commit-b" },
  });
  const afterSnapshot = await readConflictSnapshot(database(), {
    projectId: fixture.projectId,
    taskId: fixture.taskId,
  });

  assert.deepEqual(afterSnapshot.references, beforeSnapshot.references);
  assert.notEqual(afterSnapshot.inputHash, beforeSnapshot.inputHash);
  const comparison = compareConflictSnapshots(beforeSnapshot, afterSnapshot);
  assert.equal(comparison.changed, true);
  assert.deepEqual(comparison.changedReferences, []);
  assert.deepEqual(comparison.missingReferences, []);
});

test("detects a TaskRepository scope update through the input hash", {
  skip: !integrationOptIn,
}, async () => {
  assert.ok(fixture);
  const beforeSnapshot = await readConflictSnapshot(database(), {
    projectId: fixture.projectId,
    taskId: fixture.taskId,
  });
  await database().taskRepository.update({
    where: {
      projectId_taskId_repositoryId: {
        projectId: fixture.projectId,
        taskId: fixture.taskId,
        repositoryId: fixture.repositoryId,
      },
    },
    data: { scope: [{ repositoryId: fixture.repositoryId, path: "src/changed" }] },
  });
  const afterSnapshot = await readConflictSnapshot(database(), {
    projectId: fixture.projectId,
    taskId: fixture.taskId,
  });

  assert.deepEqual(afterSnapshot.references, beforeSnapshot.references);
  assert.notEqual(afterSnapshot.inputHash, beforeSnapshot.inputHash);
  const comparison = compareConflictSnapshots(beforeSnapshot, afterSnapshot);
  assert.equal(comparison.changed, true);
  assert.deepEqual(comparison.changedReferences, []);
  assert.deepEqual(comparison.missingReferences, []);
});
