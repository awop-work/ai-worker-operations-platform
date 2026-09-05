import assert from "node:assert/strict";
import { after, afterEach, before, test } from "node:test";
import { PrismaClient } from "@prisma/client";

import {
  CONFLICT_DECISION_APPLICATION_STALE_CODE,
  INITIAL_QUEUE_OR_RECEIPT,
  WAITING_RESUME,
  type ConflictDecisionSnapshotReadInput,
  recheckConflictDecisionApplicationInTransaction,
} from "@/src/control-server/conflict/conflict-decision-application.js";
import { createConflictDecision } from "@/src/control-server/conflict/conflict-decision.js";
import { createConflictDecisionIdentity } from "@/src/control-server/conflict/conflict-input.js";
import { readConflictSnapshot } from "@/src/control-server/conflict/conflict-snapshot.js";
import { createConflictDecisionRepository } from "@/src/control-server/persistence/conflict-decision-repository.js";
import { createProjectContext } from "@/src/control-server/persistence/project-context.js";

const integrationOptIn = process.env.RUN_DATABASE_INTEGRATION === "1";
const testDatabaseUrl = process.env.TEST_DATABASE_URL?.trim();
const localHosts = new Set(["localhost", "127.0.0.1", "::1"]);

function isDedicatedTestDatabaseUrl(value: string | undefined): value is string {
  if (value === undefined || value.length === 0) return false;
  try {
    const parsed = new URL(value);
    const hostname = parsed.hostname.replace(/^\[|\]$/gu, "");
    const databaseName = decodeURIComponent(parsed.pathname.slice(1));
    return ["postgres:", "postgresql:"].includes(parsed.protocol) &&
      localHosts.has(hostname) && databaseName === "awop_test";
  } catch {
    return false;
  }
}

const databaseEnabled = integrationOptIn && isDedicatedTestDatabaseUrl(testDatabaseUrl);
let prisma: PrismaClient | undefined;
let secondaryPrisma: PrismaClient | undefined;
let sequence = 0;
type Fixture = Readonly<{
  userId: string;
  projectId: string;
  repositoryId: string;
  requestId: string;
  contractRootId: string;
  contractVersionId: string;
  taskPlanId: string;
  taskId: string;
  mapNodeId: string;
  mapVersionId: string;
  mapVersionNodeId: string;
  taskImpactId: string;
  evidenceId: string;
  runnerId: string;
  claimId: string;
  reservationId: string;
  restoreGeneration: bigint;
}>;
let fixture: Fixture | undefined;

function id(kind: string): string {
  sequence += 1;
  return `awop-07-03-c1-${process.pid}-${Date.now()}-${sequence}-${kind}`;
}

function githubNumericId(): bigint {
  sequence += 1;
  return BigInt(Date.now()) * 1_000n + BigInt(process.pid % 1_000) + BigInt(sequence);
}

async function unusedRestoreGeneration(): Promise<bigint> {
  let candidate = BigInt(Date.now()) * 1_000n +
    BigInt(process.pid % 1_000) * 1_000n +
    BigInt(sequence + 1);
  while (await database().restoreGeneration.findUnique({ where: { generation: candidate } }) !== null) {
    candidate += 1n;
  }
  return candidate;
}

function database(): PrismaClient {
  assert.ok(prisma, "Database integration is disabled.");
  return prisma;
}

before(async () => {
  if (!databaseEnabled) return;
  assert.ok(testDatabaseUrl);
  prisma = new PrismaClient({ datasources: { db: { url: testDatabaseUrl } } });
  secondaryPrisma = new PrismaClient({ datasources: { db: { url: testDatabaseUrl } } });
  await Promise.all([prisma.$connect(), secondaryPrisma.$connect()]);
  const now = new Date("2026-09-05T00:00:00.000Z");
  await database().$transaction(async (transaction) => {
    const current = await transaction.restoreGeneration.findFirst({
      where: { isCurrent: true },
      select: { generation: true },
    });
    assert.ok(current, "dedicated database must have a current restore generation");
    const values: Fixture = {
      userId: id("user"), projectId: id("project"), repositoryId: id("repository"),
      requestId: id("request"), contractRootId: id("contract-root"), contractVersionId: id("contract-version"),
      taskPlanId: id("task-plan"), taskId: id("task"), mapNodeId: id("map-node"), mapVersionId: id("map-version"),
      mapVersionNodeId: id("map-version-node"), taskImpactId: id("task-impact"), evidenceId: id("evidence"),
      runnerId: id("runner"), claimId: id("claim"), reservationId: id("reservation"),
      restoreGeneration: current.generation,
    };
    fixture = values;
    await transaction.user.create({ data: { userId: values.userId, githubNumericId: githubNumericId(), githubAccountName: values.userId } });
    await transaction.project.create({ data: { projectId: values.projectId, name: "Conflict Decision apply", createdByUserId: values.userId } });
    await transaction.repository.create({ data: { repositoryId: values.repositoryId, projectId: values.projectId, normalizedIdentifier: `${values.projectId}/repository`, baseBranch: "main", currentCommitSha: "base-commit", status: "ACTIVE", createdByUserId: values.userId } });
    await transaction.request.create({ data: { requestId: values.requestId, projectId: values.projectId, requesterUserId: values.userId, status: "APPROVED" } });
    await transaction.contractRoot.create({ data: { contractRootId: values.contractRootId, projectId: values.projectId, requestId: values.requestId, requesterUserId: values.userId } });
    await transaction.contractVersion.create({ data: { contractVersionId: values.contractVersionId, projectId: values.projectId, contractRootId: values.contractRootId, versionNumber: 1, goal: "Conflict Decision apply", acceptanceCriteria: [], scope: [{ repositoryId: values.repositoryId, path: "src" }], forbiddenScope: [], constraints: [], nonGoals: [], validationRequirements: [], knownRisks: [], humanGateConditions: [], evidenceRefs: [], contentDigest: `sha256:${id("contract-digest")}`, createdByUserId: values.userId } });
    await transaction.taskPlan.create({ data: { taskPlanId: values.taskPlanId, projectId: values.projectId, requestId: values.requestId, approvedContractVersionId: values.contractVersionId, revisionNumber: 1, status: "READY", scope: [{ repositoryId: values.repositoryId, path: "src" }], createdByUserId: values.userId } });
    await transaction.task.create({ data: { taskId: values.taskId, projectId: values.projectId, taskPlanId: values.taskPlanId, title: "Conflict Decision apply", taskKind: "IMPLEMENT", displayState: "READY", scope: [{ repositoryId: values.repositoryId, path: "src" }], createdByUserId: values.userId } });
    await transaction.taskRepository.create({ data: { projectId: values.projectId, taskId: values.taskId, repositoryId: values.repositoryId, baseBranch: "main", baseCommitSha: "base-commit", scope: [{ repositoryId: values.repositoryId, path: "src" }], scopeDigest: `sha256:${id("scope-digest")}` } });
    await transaction.mapNode.create({ data: { mapNodeId: values.mapNodeId, projectId: values.projectId, mapKind: "REPOSITORY_CODE_GRAPH", nodeKind: "FILE", identityKey: "file:src/app.ts" } });
    await transaction.mapVersion.create({ data: { mapVersionId: values.mapVersionId, projectId: values.projectId, repositoryId: values.repositoryId, versionNumber: 1, mapKind: "REPOSITORY_CODE_GRAPH", baseCommitSha: "base-commit", sourceDigest: `sha256:${id("map-digest")}`, status: "CURRENT", restoreGeneration: values.restoreGeneration } });
    await transaction.mapVersionNode.create({ data: { mapVersionNodeId: values.mapVersionNodeId, projectId: values.projectId, mapVersionId: values.mapVersionId, mapNodeId: values.mapNodeId, status: "ACTIVE" } });
    await transaction.evidence.create({ data: { evidenceId: values.evidenceId, projectId: values.projectId, taskId: values.taskId, contractVersionId: values.contractVersionId, mapVersionId: values.mapVersionId, evidenceKind: "CONFLICT", sourceKind: "SERVER", contentDigest: `sha256:${id("evidence-digest")}`, safeSummary: { source: "C1" }, status: "CONFIRMED", restoreGeneration: values.restoreGeneration, createdByUserId: values.userId } });
    await transaction.taskImpact.create({ data: { taskImpactId: values.taskImpactId, projectId: values.projectId, taskId: values.taskId, mapVersionId: values.mapVersionId, mapNodeId: values.mapNodeId, accessMode: "WRITE", operation: "MODIFY", beforeState: { state: "old" }, afterState: { state: "new" }, phase: "PLANNED", evidenceId: values.evidenceId } });
    await transaction.runner.create({ data: { runnerId: values.runnerId, ownerUserId: values.userId, displayName: "Conflict Decision runner", platform: "MACOS", status: "AVAILABLE" } });
    await transaction.claim.create({ data: { claimId: values.claimId, projectId: values.projectId, taskId: values.taskId, assigneeUserId: values.userId, runnerId: values.runnerId, status: "ACTIVE", restoreGeneration: values.restoreGeneration, version: 1, claimedAt: now } });
    await transaction.changeReservation.create({ data: { changeReservationId: values.reservationId, projectId: values.projectId, taskId: values.taskId, claimId: values.claimId, repositoryId: values.repositoryId, reservationKind: "WRITE", range: [{ path: "src/app.ts" }], baseCommitSha: "base-commit", status: "HELD", version: 1 } });
  });
});

afterEach(async () => {
  const values = fixture;
  if (prisma === undefined || values === undefined) return;
  await prisma.$executeRaw`DELETE FROM "conflict_decisions" WHERE "project_id" = ${values.projectId}`;
});

after(async () => {
  const values = fixture;
  if (prisma === undefined || values === undefined) return;
  await prisma.$executeRaw`DELETE FROM "conflict_decisions" WHERE "project_id" = ${values.projectId}`;
  await prisma.$transaction(async (transaction) => {
    await transaction.changeReservation.delete({ where: { changeReservationId: values.reservationId as string } });
    await transaction.claim.delete({ where: { claimId: values.claimId as string } });
    await transaction.runner.delete({ where: { runnerId: values.runnerId as string } });
    await transaction.taskImpact.delete({ where: { taskImpactId: values.taskImpactId as string } });
    await transaction.evidence.delete({ where: { evidenceId: values.evidenceId as string } });
    await transaction.mapVersionNode.delete({ where: { mapVersionNodeId: values.mapVersionNodeId as string } });
    await transaction.mapVersion.delete({ where: { mapVersionId: values.mapVersionId as string } });
    await transaction.mapNode.delete({ where: { mapNodeId: values.mapNodeId as string } });
    await transaction.taskRepository.delete({ where: { projectId_taskId_repositoryId: { projectId: values.projectId as string, taskId: values.taskId as string, repositoryId: values.repositoryId as string } } });
    await transaction.task.delete({ where: { taskId: values.taskId as string } });
    await transaction.taskPlan.delete({ where: { taskPlanId: values.taskPlanId as string } });
    await transaction.contractVersion.delete({ where: { contractVersionId: values.contractVersionId as string } });
    await transaction.contractRoot.delete({ where: { contractRootId: values.contractRootId as string } });
    await transaction.request.delete({ where: { requestId: values.requestId as string } });
    await transaction.repository.delete({ where: { repositoryId: values.repositoryId as string } });
    await transaction.project.delete({ where: { projectId: values.projectId as string } });
    await transaction.user.delete({ where: { userId: values.userId as string } });
  });
  await prisma.$disconnect();
  await secondaryPrisma?.$disconnect();
  prisma = undefined;
  secondaryPrisma = undefined;
});

test("allows initial receipt without a Reservation and acquires it in the same transaction", async (context) => {
  if (!databaseEnabled) return context.skip("Set RUN_DATABASE_INTEGRATION=1 for the dedicated local database.");
  const values = fixture;
  assert.ok(values);

  await database().changeReservation.delete({ where: { changeReservationId: values.reservationId } });
  try {
    const original = await readConflictSnapshot(database(), { projectId: values.projectId, taskId: values.taskId });
    assert.equal(original.input.reservations.length, 0);
    const decision = await createConflictDecision({
      projectId: values.projectId,
      result: "NO_CONFLICT",
      reason: "No overlapping target was found.",
      releaseCondition: "The current inputs remain unchanged.",
      evidence: { source: "C1 initial receipt integration" },
      targetNodeIds: [values.mapNodeId],
      decidedBy: values.userId,
      decidedAt: new Date("2026-09-05T00:00:00.000Z"),
      inputSnapshot: original,
    });
    const repository = createConflictDecisionRepository(database());
    const record = await repository.create({
      projectContext: createProjectContext(values.projectId),
      actorId: values.userId,
      decision,
      inputSnapshot: original,
      restoreGeneration: values.restoreGeneration,
    });

    const applied = await database().$transaction(async (transaction) => {
      const result = await recheckConflictDecisionApplicationInTransaction(transaction, {
        phase: INITIAL_QUEUE_OR_RECEIPT,
        projectContext: createProjectContext(values.projectId),
        conflictDecisionId: record.conflictDecisionId,
        taskId: values.taskId,
      });
      assert.equal(result.status, "allowed");
      const reservation = await transaction.changeReservation.create({
        data: {
          changeReservationId: values.reservationId,
          projectId: values.projectId,
          taskId: values.taskId,
          claimId: values.claimId,
          repositoryId: values.repositoryId,
          reservationKind: "WRITE",
          range: [{ path: "src/app.ts" }],
          baseCommitSha: "base-commit",
          status: "HELD",
          version: 1,
        },
      });
      return { result, reservation };
    }, { isolationLevel: "Serializable" });

    assert.equal(applied.result.phase, INITIAL_QUEUE_OR_RECEIPT);
    assert.equal(applied.reservation.status, "HELD");
  } finally {
    const reservation = await database().changeReservation.findUnique({
      where: { changeReservationId: values.reservationId },
      select: { changeReservationId: true },
    });
    if (reservation === null) {
      await database().changeReservation.create({
        data: {
          changeReservationId: values.reservationId,
          projectId: values.projectId,
          taskId: values.taskId,
          claimId: values.claimId,
          repositoryId: values.repositoryId,
          reservationKind: "WRITE",
          range: [{ path: "src/app.ts" }],
          baseCommitSha: "base-commit",
          status: "HELD",
          version: 1,
        },
      });
    }
  }
});

test("uses the persisted Decision result instead of caller-supplied Decision data", async (context) => {
  if (!databaseEnabled) return context.skip("Set RUN_DATABASE_INTEGRATION=1 for the dedicated local database.");
  const values = fixture;
  assert.ok(values);
  const original = await readConflictSnapshot(database(), { projectId: values.projectId, taskId: values.taskId });
  const decision = await createConflictDecision({
    projectId: values.projectId,
    result: "CONFIRMED_CONFLICT",
    reason: "The same target is modified by two Tasks.",
    releaseCondition: "The conflicting change is resolved and reviewed.",
    evidence: { source: "C1 persisted result integration" },
    conflictingTaskIds: [values.taskId],
    targetNodeIds: [values.mapNodeId],
    decidedBy: values.userId,
    decidedAt: new Date("2026-09-05T00:00:00.000Z"),
    inputSnapshot: original,
  });
  const repository = createConflictDecisionRepository(database());
  const record = await repository.create({
    projectContext: createProjectContext(values.projectId),
    actorId: values.userId,
    decision,
    inputSnapshot: original,
    restoreGeneration: values.restoreGeneration,
  });

  const forgedInput = {
    phase: INITIAL_QUEUE_OR_RECEIPT,
    projectContext: createProjectContext(values.projectId),
    conflictDecisionId: record.conflictDecisionId,
    taskId: values.taskId,
    decision: { ...record, result: "NO_CONFLICT" },
    restoreGeneration: values.restoreGeneration,
  } as unknown as ConflictDecisionSnapshotReadInput;
  const result = await database().$transaction((transaction) =>
    recheckConflictDecisionApplicationInTransaction(transaction, forgedInput),
    { isolationLevel: "Serializable" },
  );
  assert.equal(result.status, "rejected");
  assert.equal(result.code, "CONFIRMED_CONFLICT");
  assert.equal(result.decision.result, "CONFIRMED_CONFLICT");
});

test("rejects a saved Decision from before restore even when its Snapshot still matches", async (context) => {
  if (!databaseEnabled) return context.skip("Set RUN_DATABASE_INTEGRATION=1 for the dedicated local database.");
  const values = fixture;
  assert.ok(values);
  const original = await readConflictSnapshot(database(), { projectId: values.projectId, taskId: values.taskId });
  const decision = await createConflictDecision({
    projectId: values.projectId,
    result: "NO_CONFLICT",
    reason: "No overlapping target was found.",
    releaseCondition: "The current inputs remain unchanged.",
    evidence: { source: "C1 restore generation integration" },
    targetNodeIds: [values.mapNodeId],
    decidedBy: values.userId,
    decidedAt: new Date("2026-09-05T00:00:00.000Z"),
    inputSnapshot: original,
  });
  const repository = createConflictDecisionRepository(database());
  const record = await repository.create({
    projectContext: createProjectContext(values.projectId),
    actorId: values.userId,
    decision,
    inputSnapshot: original,
    restoreGeneration: values.restoreGeneration,
  });
  const restoredGeneration = await unusedRestoreGeneration();

  await database().$transaction(async (transaction) => {
    await transaction.restoreGeneration.update({
      where: { generation: values.restoreGeneration },
      data: { isCurrent: false },
    });
    await transaction.restoreGeneration.create({
      data: {
        generation: restoredGeneration,
        isCurrent: true,
        activatedAt: new Date("2026-09-05T00:01:00.000Z"),
        activatedByUserId: null,
        reasonCode: "AWOP_07_03_C1_RESTORE_TEST",
      },
    });
  });

  try {
    for (const phase of [INITIAL_QUEUE_OR_RECEIPT, WAITING_RESUME] as const) {
      const rejected = await database().$transaction((transaction) =>
        recheckConflictDecisionApplicationInTransaction(transaction, {
          phase,
          projectContext: createProjectContext(values.projectId),
          conflictDecisionId: record.conflictDecisionId,
          taskId: values.taskId,
          decision: { ...record, restoreGeneration: restoredGeneration },
          restoreGeneration: restoredGeneration,
        } as unknown as ConflictDecisionSnapshotReadInput), { isolationLevel: "Serializable" });
      assert.equal(rejected.status, "rejected");
      assert.equal(rejected.code, CONFLICT_DECISION_APPLICATION_STALE_CODE);
      assert.equal(rejected.requiresReevaluation, true);
      assert.equal(rejected.recheck?.reason, "RESTORE_GENERATION_CHANGED");
      assert.deepEqual(rejected.recheck?.changedReferenceKinds, []);
    }
  } finally {
    await database().$transaction(async (transaction) => {
      await transaction.restoreGeneration.update({
        where: { generation: restoredGeneration },
        data: { isCurrent: false },
      });
      await transaction.restoreGeneration.update({
        where: { generation: values.restoreGeneration },
        data: { isCurrent: true },
      });
      await transaction.restoreGeneration.delete({ where: { generation: restoredGeneration } });
    });
  }
});

test("re-reads the DB Snapshot and rejects a Reservation optimistic race", async (context) => {
  if (!databaseEnabled) return context.skip("Set RUN_DATABASE_INTEGRATION=1 for the dedicated local database.");
  const values = fixture;
  assert.ok(values);
  const original = await readConflictSnapshot(database(), { projectId: values.projectId as string, taskId: values.taskId as string });
  const identity = await createConflictDecisionIdentity(original.input);
  assert.equal(identity.inputHash, original.inputHash);
  const decision = await createConflictDecision({ projectId: values.projectId as string, result: "NO_CONFLICT", reason: "No overlapping target was found.", releaseCondition: "The Reservation remains current.", evidence: { source: "C1 integration" }, targetNodeIds: [values.mapNodeId as string], decidedBy: values.userId as string, decidedAt: new Date("2026-09-05T00:00:00.000Z"), inputSnapshot: original });
  const repository = createConflictDecisionRepository(database());
  const record = await repository.create({ projectContext: createProjectContext(values.projectId), actorId: values.userId, decision, inputSnapshot: original, restoreGeneration: values.restoreGeneration });
  const allowed = await database().$transaction((transaction) => recheckConflictDecisionApplicationInTransaction(transaction, {
    phase: WAITING_RESUME,
    projectContext: createProjectContext(values.projectId),
    conflictDecisionId: record.conflictDecisionId,
    taskId: values.taskId,
  }), { isolationLevel: "Serializable" });
  assert.equal(allowed.status, "allowed");
  await database().changeReservation.update({ where: { changeReservationId: values.reservationId as string }, data: { version: { increment: 1 } } });
  const rejected = await database().$transaction((transaction) => recheckConflictDecisionApplicationInTransaction(transaction, {
    phase: WAITING_RESUME,
    projectContext: createProjectContext(values.projectId),
    conflictDecisionId: record.conflictDecisionId,
    taskId: values.taskId,
  }), { isolationLevel: "Serializable" });
  assert.equal(rejected.status, "rejected");
  assert.equal(rejected.code, CONFLICT_DECISION_APPLICATION_STALE_CODE);
  assert.equal(rejected.recheck?.changedReferenceKinds.includes("RESERVATION"), true);
});

test("rejects a released Reservation by status, not only by Snapshot revision", async (context) => {
  if (!databaseEnabled) return context.skip("Set RUN_DATABASE_INTEGRATION=1 for the dedicated local database.");
  const values = fixture;
  assert.ok(values);
  const original = await readConflictSnapshot(database(), { projectId: values.projectId, taskId: values.taskId });
  const decision = await createConflictDecision({
    projectId: values.projectId,
    result: "NO_CONFLICT",
    reason: "No overlapping target was found.",
    releaseCondition: "The Reservation remains held.",
    evidence: { source: "C1 status integration" },
    targetNodeIds: [values.mapNodeId],
    decidedBy: values.userId,
    decidedAt: new Date("2026-09-05T00:00:00.000Z"),
    inputSnapshot: original,
  });
  const repository = createConflictDecisionRepository(database());
  const record = await repository.create({
    projectContext: createProjectContext(values.projectId),
    actorId: values.userId,
    decision,
    inputSnapshot: original,
    restoreGeneration: values.restoreGeneration,
  });

  await database().changeReservation.update({
    where: { changeReservationId: values.reservationId },
    data: { status: "RELEASED", version: { increment: 1 } },
  });
  const rejected = await database().$transaction((transaction) => recheckConflictDecisionApplicationInTransaction(transaction, {
    phase: WAITING_RESUME,
    projectContext: createProjectContext(values.projectId),
    conflictDecisionId: record.conflictDecisionId,
    taskId: values.taskId,
  }), { isolationLevel: "Serializable" });
  assert.equal(rejected.status, "rejected");
  assert.equal(rejected.code, "RESERVATION_REQUIRED");
  assert.equal(rejected.recheck?.reason, "RESERVATION_NOT_AVAILABLE");

  await database().changeReservation.update({
    where: { changeReservationId: values.reservationId },
    data: { status: "HELD", version: { increment: 1 } },
  });
});

test("keeps a Reservation release from racing between recheck and apply", async (context) => {
  if (!databaseEnabled) return context.skip("Set RUN_DATABASE_INTEGRATION=1 for the dedicated local database.");
  const values = fixture;
  assert.ok(values);
  assert.ok(secondaryPrisma);
  const original = await readConflictSnapshot(database(), { projectId: values.projectId, taskId: values.taskId });
  const decision = await createConflictDecision({
    projectId: values.projectId,
    result: "NO_CONFLICT",
    reason: "No overlapping target was found.",
    releaseCondition: "The Reservation remains held.",
    evidence: { source: "C1 race integration" },
    targetNodeIds: [values.mapNodeId],
    decidedBy: values.userId,
    decidedAt: new Date("2026-09-05T00:00:00.000Z"),
    inputSnapshot: original,
  });
  const repository = createConflictDecisionRepository(database());
  const record = await repository.create({
    projectContext: createProjectContext(values.projectId),
    actorId: values.userId,
    decision,
    inputSnapshot: original,
    restoreGeneration: values.restoreGeneration,
  });

  let recheckComplete: () => void = () => undefined;
  const rechecked = new Promise<void>((resolve) => { recheckComplete = resolve; });
  let continueApply: () => void = () => undefined;
  const applyContinuation = new Promise<void>((resolve) => { continueApply = resolve; });
  let released = false;
  const applyPromise = database().$transaction(async (transaction) => {
    const result = await recheckConflictDecisionApplicationInTransaction(transaction, {
      phase: WAITING_RESUME,
      projectContext: createProjectContext(values.projectId),
      conflictDecisionId: record.conflictDecisionId,
      taskId: values.taskId,
    });
    assert.equal(result.status, "allowed");
    recheckComplete();
    await applyContinuation;
    await transaction.task.update({
      where: { taskId: values.taskId },
      data: { version: { increment: 1 } },
    });
    assert.equal(released, false);
    return result;
  }, { isolationLevel: "Serializable" });

  await rechecked;
  const releasePromise = secondaryPrisma.$transaction(async (transaction) => {
    await transaction.changeReservation.update({
      where: { changeReservationId: values.reservationId },
      data: { status: "RELEASED", version: { increment: 1 } },
    });
    released = true;
  }, { isolationLevel: "Serializable" });
  await new Promise((resolve) => setTimeout(resolve, 50));
  assert.equal(released, false);
  continueApply();
  const applied = await applyPromise;
  await releasePromise;
  assert.equal(applied.status, "allowed");
  assert.equal(released, true);
});
