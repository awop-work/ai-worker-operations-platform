import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { PrismaClient } from "@prisma/client";

import {
  createConflictDecision,
  type ConflictDecision,
} from "@/src/control-server/conflict/conflict-decision.js";
import {
  createConflictDecisionIdentity,
  validateConflictInput,
} from "@/src/control-server/conflict/conflict-input.js";
import type { ConflictSnapshot } from "@/src/control-server/conflict/conflict-snapshot.js";
import {
  ConflictDecisionRepositoryError,
  createConflictDecisionRepository,
} from "@/src/control-server/persistence/conflict-decision-repository.js";
import { GenerationFenceError } from "@/src/control-server/persistence/generation-fence.js";
import { createProjectContext, type ProjectContext } from "@/src/control-server/persistence/project-context.js";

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
      localHosts.has(hostname) &&
      databaseName === "awop_test";
  } catch {
    return false;
  }
}

const databaseEnabled = integrationOptIn && isDedicatedTestDatabaseUrl(testDatabaseUrl);
let prisma: PrismaClient | undefined;
let sequence = 0;
let fixture: Readonly<{
  userId: string;
  projectId: string;
  requestId: string;
  contractRootId: string;
  contractVersionId: string;
  taskPlanId: string;
  taskId: string;
  conflictingTaskId: string;
  restoreGeneration: bigint;
  staleRestoreGeneration: bigint;
  projectContext: ProjectContext;
}> | undefined;

function database(): PrismaClient {
  assert.ok(prisma, "Database integration is disabled.");
  return prisma;
}

function id(kind: string): string {
  sequence += 1;
  return `awop-07-03-c0-${process.pid}-${Date.now()}-${sequence}-${kind}`;
}

async function snapshot(projectId: string, taskId: string, conflictingTaskId: string): Promise<ConflictSnapshot> {
  const repositoryId = id("repository");
  const value = validateConflictInput({
    schemaVersion: 1,
    projectId,
    repositories: [{ projectId, repositoryId, baseCommitSha: "commit-1" }],
    taskContractVersion: { projectId, taskId, contractVersionId: id("contract-version-input"), versionNumber: 1 },
    taskImpacts: [{ projectId, taskImpactId: id("task-impact"), taskId, repositoryId, mapNodeId: id("map-node"), accessMode: "WRITE", operation: "MODIFY", beforeState: {}, afterState: {} }],
    mapVersions: [{ projectId, mapVersionId: id("map-version"), repositoryId, versionNumber: 1 }],
    analysisScopes: [{ projectId, repositoryId, mode: "INITIAL", kind: "REPOSITORY", paths: ["*"] }],
    evidenceRefs: [],
    relatedTasks: [{ projectId, taskId: conflictingTaskId, contractVersionId: id("contract-version-related"), versionNumber: 1, revision: 1 }],
    dependencies: [{ projectId, taskId, dependencyTaskId: conflictingTaskId, revision: 1 }],
    queue: { projectId, revision: 1 },
    claims: [],
    reservations: [],
  });
  const identity = await createConflictDecisionIdentity(value);
  return {
    projectId: projectId as ConflictSnapshot["projectId"],
    taskId: taskId as ConflictSnapshot["taskId"],
    input: value,
    inputHash: identity.inputHash,
    decisionIdentity: identity,
    references: [{ projectId: projectId as ConflictSnapshot["projectId"], kind: "TASK", referenceId: taskId, revision: 0 }],
  };
}

async function makeDecision(projectId: string, taskId: string, conflictingTaskId: string, userId: string): Promise<{ decision: ConflictDecision; inputSnapshot: ConflictSnapshot }> {
  const inputSnapshot = await snapshot(projectId, taskId, conflictingTaskId);
  const targetNodeId = inputSnapshot.input.taskImpacts[0]?.mapNodeId;
  assert.ok(targetNodeId);
  const decision = await createConflictDecision({
    projectId,
    result: "CONFIRMED_CONFLICT",
    reason: "The same target is modified by two Tasks.",
    releaseCondition: "The conflicting change is resolved and reviewed.",
    evidence: { target: "map-node" },
    conflictingTaskIds: [conflictingTaskId],
    targetNodeIds: [targetNodeId],
    decidedBy: userId,
    decidedAt: new Date("2026-09-05T00:00:00.000Z"),
    inputSnapshot,
  });
  return { decision, inputSnapshot };
}

before(async () => {
  if (!databaseEnabled) return;
  assert.ok(testDatabaseUrl);
  prisma = new PrismaClient({ datasources: { db: { url: testDatabaseUrl } } });
  await prisma.$connect();
  const userId = id("user");
  const projectId = id("project");
  const requestId = id("request");
  const contractRootId = id("contract-root");
  const contractVersionId = id("contract-version");
  const taskPlanId = id("task-plan");
  const taskId = id("task");
  const conflictingTaskId = id("conflicting-task");
  const now = new Date("2026-09-05T00:00:00.000Z");
  let restoreGeneration: bigint;
  let staleRestoreGeneration: bigint;
  await prisma.$transaction(async (transaction) => {
    const current = await transaction.restoreGeneration.findFirst({
      where: { isCurrent: true },
      select: { generation: true },
    });
    assert.ok(current, "dedicated database must have a current restore generation");
    restoreGeneration = current.generation;
    staleRestoreGeneration = restoreGeneration + 1n;
    while (
      (await transaction.restoreGeneration.findUnique({
        where: { generation: staleRestoreGeneration },
        select: { generation: true },
      })) !== null
    ) {
      staleRestoreGeneration += 1n;
    }

    await transaction.user.create({ data: { userId, githubNumericId: BigInt(Date.now()) * 1_000n + BigInt(process.pid) * 100n + BigInt(sequence), githubAccountName: userId } });
    await transaction.project.create({ data: { projectId, name: "Conflict Decision persistence", createdByUserId: userId } });
    await transaction.request.create({ data: { requestId, projectId, requesterUserId: userId, status: "APPROVED" } });
    await transaction.contractRoot.create({ data: { contractRootId, projectId, requestId, requesterUserId: userId } });
    await transaction.contractVersion.create({ data: {
      contractVersionId, projectId, contractRootId, versionNumber: 1, goal: "Conflict Decision fixture",
      acceptanceCriteria: [], scope: [{ repositoryId: "repository", path: "src" }], forbiddenScope: [], constraints: [], nonGoals: [], validationRequirements: [], knownRisks: [], humanGateConditions: [], evidenceRefs: [], contentDigest: `sha256:${id("digest")}`, createdByUserId: userId,
    } });
    await transaction.taskPlan.create({ data: { taskPlanId, projectId, requestId, approvedContractVersionId: contractVersionId, revisionNumber: 1, status: "READY", scope: [{ repositoryId: "repository", path: "src" }], createdByUserId: userId } });
    await transaction.task.create({ data: { taskId, projectId, taskPlanId, title: "Conflict Decision fixture", taskKind: "IMPLEMENT", displayState: "READY", scope: [{ repositoryId: "repository", path: "src" }], createdByUserId: userId } });
    await transaction.task.create({ data: { taskId: conflictingTaskId, projectId, taskPlanId, title: "Conflicting Task fixture", taskKind: "IMPLEMENT", displayState: "READY", scope: [{ repositoryId: "repository", path: "src" }], createdByUserId: userId } });
    await transaction.restoreGeneration.create({ data: { generation: staleRestoreGeneration, isCurrent: false, activatedAt: now, reasonCode: "AWOP_07_03_C0_TEST_STALE" } });
  });
  fixture = { userId, projectId, requestId, contractRootId, contractVersionId, taskPlanId, taskId, conflictingTaskId, restoreGeneration: restoreGeneration!, staleRestoreGeneration: staleRestoreGeneration!, projectContext: createProjectContext(projectId) };
});

after(async () => {
  if (prisma === undefined || fixture === undefined) return;
  await prisma.$executeRaw`DELETE FROM "conflict_decisions" WHERE "project_id" = ${fixture.projectId}`;
  await prisma.task.delete({ where: { taskId: fixture.conflictingTaskId } });
  await prisma.task.delete({ where: { taskId: fixture.taskId } });
  await prisma.taskPlan.delete({ where: { taskPlanId: fixture.taskPlanId } });
  await prisma.contractVersion.delete({ where: { contractVersionId: fixture.contractVersionId } });
  await prisma.contractRoot.delete({ where: { contractRootId: fixture.contractRootId } });
  await prisma.request.delete({ where: { requestId: fixture.requestId } });
  await prisma.restoreGeneration.delete({ where: { generation: fixture.staleRestoreGeneration } });
  await prisma.project.delete({ where: { projectId: fixture.projectId } });
  await prisma.user.delete({ where: { userId: fixture.userId } });
  await prisma.$disconnect();
});

test("persists and reads a Project-scoped Decision linked to its Snapshot", async (context) => {
  if (!databaseEnabled) return context.skip("Set RUN_DATABASE_INTEGRATION=1 for the dedicated local database.");
  assert.ok(fixture);
  const { decision, inputSnapshot } = await makeDecision(fixture.projectId, fixture.taskId, fixture.conflictingTaskId, fixture.userId);
  const repository = createConflictDecisionRepository(database());
  const record = await repository.create({ projectContext: fixture.projectContext, actorId: fixture.userId, decision, inputSnapshot, restoreGeneration: fixture.restoreGeneration });
  assert.equal(record.conflictDecisionId, decision.conflictDecisionId);
  assert.equal(record.taskId, fixture.taskId);
  assert.equal(record.inputSnapshot.inputHash, inputSnapshot.inputHash);
  assert.deepEqual((await repository.read({ projectContext: fixture.projectContext, conflictDecisionId: decision.conflictDecisionId }))?.inputSnapshotHash, decision.inputSnapshotHash);
  assert.equal((await repository.findBySnapshot({ projectContext: fixture.projectContext, inputSnapshotId: decision.inputSnapshotId }))?.result, "CONFIRMED_CONFLICT");
  assert.equal((await repository.list({ projectContext: fixture.projectContext })).length, 1);
});

test("rejects duplicate Snapshot persistence and cross-Project reads", async (context) => {
  if (!databaseEnabled) return context.skip("Set RUN_DATABASE_INTEGRATION=1 for the dedicated local database.");
  assert.ok(fixture);
  const { decision, inputSnapshot } = await makeDecision(fixture.projectId, fixture.taskId, fixture.conflictingTaskId, fixture.userId);
  const repository = createConflictDecisionRepository(database());
  await repository.create({ projectContext: fixture.projectContext, actorId: fixture.userId, decision, inputSnapshot, restoreGeneration: fixture.restoreGeneration });
  await assert.rejects(
    repository.create({ projectContext: fixture.projectContext, actorId: fixture.userId, decision, inputSnapshot, restoreGeneration: fixture.restoreGeneration }),
    (error: unknown) => error instanceof ConflictDecisionRepositoryError || error instanceof Error,
  );
  const otherContext = createProjectContext("different-project");
  const crossProject = await repository.read({ projectContext: otherContext, conflictDecisionId: decision.conflictDecisionId });
  const missing = await repository.read({ projectContext: otherContext, conflictDecisionId: id("missing") });
  assert.equal(crossProject, null);
  assert.equal(missing, null);
});

test("rejects a stale Restore Generation without persisting the Decision", async (context) => {
  if (!databaseEnabled) return context.skip("Set RUN_DATABASE_INTEGRATION=1 for the dedicated local database.");
  assert.ok(fixture);
  const { decision, inputSnapshot } = await makeDecision(fixture.projectId, fixture.taskId, fixture.conflictingTaskId, fixture.userId);
  const repository = createConflictDecisionRepository(database());

  await assert.rejects(
    repository.create({
      projectContext: fixture.projectContext,
      actorId: fixture.userId,
      decision,
      inputSnapshot,
      restoreGeneration: fixture.staleRestoreGeneration,
    }),
    (error: unknown) => error instanceof GenerationFenceError,
  );
  assert.equal(
    await repository.read({
      projectContext: fixture.projectContext,
      conflictDecisionId: decision.conflictDecisionId,
    }),
    null,
  );
});
