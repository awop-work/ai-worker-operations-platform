import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { PrismaClient } from "@prisma/client";

import {
  CONFLICT_SNAPSHOT_REFERENCE_DELETED_CODE,
  CONFLICT_SNAPSHOT_REQUIRED_VERSION_MISSING_CODE,
  ConflictSnapshotReadError,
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
      foreignProjectId: string;
      repositoryId: string;
      requestId: string;
      contractRootId: string;
      contractVersionId: string;
      taskPlanId: string;
      taskId: string;
      foreignRequestId: string;
      foreignContractRootId: string;
      foreignContractVersionId: string;
      foreignTaskPlanId: string;
      foreignTaskId: string;
      mapVersionId: string;
      mapNodeId: string;
      mapVersionNodeId: string;
      taskImpactId: string;
      evidenceId: string;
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
  return `awop-07-01-c2-${process.pid}-${fixtureSequence}-${kind}`;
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
  try {
    await prisma.$connect();
  } catch {
    throw new Error("Dedicated local awop_test PostgreSQL is unavailable.");
  }

  const userId = nextId("user");
  const projectId = nextId("project");
  const foreignProjectId = nextId("foreign-project");
  const repositoryId = nextId("repository");
  const requestId = nextId("request");
  const contractRootId = nextId("contract-root");
  const contractVersionId = nextId("contract-version");
  const taskPlanId = nextId("task-plan");
  const taskId = nextId("task");
  const foreignRequestId = nextId("foreign-request");
  const foreignContractRootId = nextId("foreign-contract-root");
  const foreignContractVersionId = nextId("foreign-contract-version");
  const foreignTaskPlanId = nextId("foreign-task-plan");
  const foreignTaskId = nextId("foreign-task");
  const mapVersionId = nextId("map-version");
  const mapNodeId = nextId("map-node");
  const mapVersionNodeId = nextId("map-version-node");
  const taskImpactId = nextId("task-impact");
  const evidenceId = nextId("evidence");
  const queueEntryId = nextId("queue-entry");
  const runnerId = nextId("runner");
  const claimId = nextId("claim");
  const reservationId = nextId("reservation");
  const restoreGeneration = BigInt(Date.now()) * 1000n + BigInt(process.pid % 1000);
  const now = new Date("2026-09-02T00:00:00.000Z");

  fixture = {
    userId,
    projectId,
    foreignProjectId,
    repositoryId,
    requestId,
    contractRootId,
    contractVersionId,
    taskPlanId,
    taskId,
    foreignRequestId,
    foreignContractRootId,
    foreignContractVersionId,
    foreignTaskPlanId,
    foreignTaskId,
    mapVersionId,
    mapNodeId,
    mapVersionNodeId,
    taskImpactId,
    evidenceId,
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
      data: { projectId, name: "Conflict input scope test", createdByUserId: userId },
    });
    await transaction.project.create({
      data: { projectId: foreignProjectId, name: "Foreign project", createdByUserId: userId },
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
        goal: "Conflict input scope",
        acceptanceCriteria: [],
        scope: [{ repositoryId, path: "src" }],
        forbiddenScope: [],
        constraints: [],
        nonGoals: [],
        validationRequirements: [],
        knownRisks: [],
        humanGateConditions: [],
        evidenceRefs: [],
        contentDigest: "sha256:contract-c2",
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
        title: "Conflict input scope task",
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
        scopeDigest: "sha256:scope-c2",
      },
    });
    await transaction.request.create({
      data: {
        requestId: foreignRequestId,
        projectId: foreignProjectId,
        requesterUserId: userId,
        status: "APPROVED",
      },
    });
    await transaction.contractRoot.create({
      data: {
        contractRootId: foreignContractRootId,
        projectId: foreignProjectId,
        requestId: foreignRequestId,
        requesterUserId: userId,
      },
    });
    await transaction.contractVersion.create({
      data: {
        contractVersionId: foreignContractVersionId,
        projectId: foreignProjectId,
        contractRootId: foreignContractRootId,
        versionNumber: 1,
        goal: "Foreign task",
        acceptanceCriteria: [],
        scope: [],
        forbiddenScope: [],
        constraints: [],
        nonGoals: [],
        validationRequirements: [],
        knownRisks: [],
        humanGateConditions: [],
        evidenceRefs: [],
        contentDigest: "sha256:foreign-contract-c2",
        createdByUserId: userId,
      },
    });
    await transaction.taskPlan.create({
      data: {
        taskPlanId: foreignTaskPlanId,
        projectId: foreignProjectId,
        requestId: foreignRequestId,
        approvedContractVersionId: foreignContractVersionId,
        revisionNumber: 1,
        status: "READY",
        scope: [],
        createdByUserId: userId,
      },
    });
    await transaction.task.create({
      data: {
        taskId: foreignTaskId,
        projectId: foreignProjectId,
        taskPlanId: foreignTaskPlanId,
        title: "Foreign task",
        taskKind: "IMPLEMENT",
        displayState: "READY",
        scope: [],
        createdByUserId: userId,
      },
    });
    await transaction.restoreGeneration.create({
      data: {
        generation: restoreGeneration,
        isCurrent: false,
        activatedAt: now,
        reasonCode: "awop-07-01-c2-test",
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
        sourceDigest: "sha256:tree-c2",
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
        identityKey: "src/conflict-input-scope.ts",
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
    await transaction.evidence.create({
      data: {
        evidenceId,
        projectId,
        taskId,
        contractVersionId,
        mapVersionId,
        evidenceKind: "CONFLICT",
        sourceKind: "SERVER",
        contentDigest: "sha256:evidence-c2",
        safeSummary: { result: "synthetic" },
        status: "CONFIRMED",
        restoreGeneration,
        createdByUserId: userId,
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
        evidenceId,
      },
    });
    await transaction.runner.create({
      data: {
        runnerId,
        ownerUserId: userId,
        displayName: "Conflict input scope runner",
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
        range: [{ path: "src/conflict-input-scope.ts" }],
        baseCommitSha: "base-commit-a",
        status: "HELD",
      },
    });
  });
});

after(async () => {
  if (prisma === undefined) return;
  if (fixture === undefined) {
    await prisma.$disconnect();
    prisma = undefined;
    return;
  }
  const current = fixture;
  try {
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
      await transaction.evidence.deleteMany({
        where: { projectId: current.projectId, evidenceId: current.evidenceId },
      });
      await transaction.mapVersionNode.deleteMany({
        where: { projectId: current.projectId, mapVersionNodeId: current.mapVersionNodeId },
      });
      await transaction.mapNode.deleteMany({
        where: { projectId: current.projectId, mapNodeId: current.mapNodeId },
      });
      await transaction.mapVersion.deleteMany({
        where: { projectId: current.projectId, mapVersionId: current.mapVersionId },
      });
      await transaction.taskRepository.deleteMany({
        where: {
          projectId: current.projectId,
          taskId: current.taskId,
          repositoryId: current.repositoryId,
        },
      });
      await transaction.task.deleteMany({
        where: { projectId: current.projectId, taskId: current.taskId },
      });
      await transaction.task.deleteMany({
        where: { projectId: current.foreignProjectId, taskId: current.foreignTaskId },
      });
      await transaction.taskPlan.deleteMany({
        where: { projectId: current.projectId, taskPlanId: current.taskPlanId },
      });
      await transaction.taskPlan.deleteMany({
        where: { projectId: current.foreignProjectId, taskPlanId: current.foreignTaskPlanId },
      });
      await transaction.contractVersion.deleteMany({
        where: { projectId: current.projectId, contractVersionId: current.contractVersionId },
      });
      await transaction.contractVersion.deleteMany({
        where: {
          projectId: current.foreignProjectId,
          contractVersionId: current.foreignContractVersionId,
        },
      });
      await transaction.contractRoot.deleteMany({
        where: { projectId: current.projectId, contractRootId: current.contractRootId },
      });
      await transaction.contractRoot.deleteMany({
        where: {
          projectId: current.foreignProjectId,
          contractRootId: current.foreignContractRootId,
        },
      });
      await transaction.request.deleteMany({
        where: { projectId: current.projectId, requestId: current.requestId },
      });
      await transaction.request.deleteMany({
        where: { projectId: current.foreignProjectId, requestId: current.foreignRequestId },
      });
      await transaction.repository.deleteMany({
        where: { projectId: current.projectId, repositoryId: current.repositoryId },
      });
      await transaction.runner.deleteMany({ where: { runnerId: current.runnerId } });
      await transaction.project.deleteMany({ where: { projectId: current.projectId } });
      await transaction.project.deleteMany({ where: { projectId: current.foreignProjectId } });
      await transaction.restoreGeneration.deleteMany({
        where: { generation: current.restoreGeneration },
      });
      await transaction.user.deleteMany({ where: { userId: current.userId } });
    });
  } finally {
    await prisma.$disconnect();
    prisma = undefined;
    fixture = undefined;
  }
});

test("accepts a complete same-Project Conflict input only after relation checks", {
  skip: !integrationOptIn,
}, async () => {
  assert.ok(fixture);
  const snapshot = await readConflictSnapshot(database(), {
    projectId: fixture.projectId,
    taskId: fixture.taskId,
  });

  assert.equal(snapshot.projectId, fixture.projectId);
  assert.equal(snapshot.input.projectId, fixture.projectId);
  assert.equal(snapshot.input.taskContractVersion.taskId, fixture.taskId);
  assert.equal(snapshot.input.taskImpacts[0]?.mapNodeId, fixture.mapNodeId);
  assert.equal(snapshot.input.mapVersions[0]?.repositoryId, fixture.repositoryId);
  assert.equal(snapshot.input.evidenceRefs[0]?.evidenceId, fixture.evidenceId);
  assert.equal(snapshot.decisionIdentity.inputHash, snapshot.inputHash);
});

test("rejects a Task from another Project before creating a Decision input", {
  skip: !integrationOptIn,
}, async () => {
  assert.ok(fixture);
  await assert.rejects(
    readConflictSnapshot(database(), {
      projectId: fixture.projectId,
      taskId: fixture.foreignTaskId,
    }),
    (error: unknown) => {
      assert.ok(error instanceof ConflictSnapshotReadError);
      assert.equal(error.code, CONFLICT_SNAPSHOT_REQUIRED_VERSION_MISSING_CODE);
      assert.equal(error.field, "task");
      assert.equal(error.message, "Conflict snapshot required version is missing.");
      return true;
    },
  );
});

test("rejects a retired Map Node before hashing the Conflict input", {
  skip: !integrationOptIn,
}, async () => {
  assert.ok(fixture);
  await database().mapVersionNode.update({
    where: {
      projectId_mapVersionNodeId: {
        projectId: fixture.projectId,
        mapVersionNodeId: fixture.mapVersionNodeId,
      },
    },
    data: { status: "RETIRED" },
  });
  try {
    await assert.rejects(
      readConflictSnapshot(database(), {
        projectId: fixture.projectId,
        taskId: fixture.taskId,
      }),
      (error: unknown) => {
        assert.ok(error instanceof ConflictSnapshotReadError);
        assert.equal(error.code, CONFLICT_SNAPSHOT_REFERENCE_DELETED_CODE);
        assert.equal(error.field, "mapNode");
        assert.equal(error.message, "Conflict snapshot reference is no longer active.");
        return true;
      },
    );
  } finally {
    await database().mapVersionNode.update({
      where: {
        projectId_mapVersionNodeId: {
          projectId: fixture.projectId,
          mapVersionNodeId: fixture.mapVersionNodeId,
        },
      },
      data: { status: "ACTIVE" },
    });
  }
});
