import assert from "node:assert/strict";
import test from "node:test";
import type { PrismaClient } from "@prisma/client";

import {
  claimTaskInTransaction,
  CLAIM_RESERVATION_RESERVATION_CONFLICT_CODE,
  type ClaimReservationCommandInput,
  type ClaimReservationInput,
} from "@/src/control-server/task-assignment/claim-reservation/claim-reservation-transaction.js";
import { createProjectContext } from "@/src/control-server/persistence/project-context.js";
import {
  selectRunnerForTaskReceipt,
  type RunnerSelectionBinding,
} from "@/src/control-server/task-assignment/runner-selection/runner-selection.js";
import type { EligibilityInput } from "@/src/control-server/task-assignment/eligibility-input-predicate.js";

const PROJECT_ID = "project-c1-unit";
const TASK_ID = "task-c1-unit";
const USER_ID = "user-c1-unit";
const RUNNER_ID = "runner-c1-unit";
const SESSION_ID = "session-c1-unit";
const REPOSITORY_ID = "repository-c1-unit";
const DIGEST = `sha256:${"a".repeat(64)}`;

function command(): ClaimReservationCommandInput {
  return {
    commandId: "command-c1-unit",
    operationId: "operation-c1-unit",
    commandKind: "START",
    schemaVersion: 1,
    payloadDigest: DIGEST,
    safeParameters: { taskId: TASK_ID, executionId: "execution-c1-unit" },
    sequence: 0,
  };
}

function input(reservationKind: "READ" | "WRITE" = "WRITE"): ClaimReservationInput {
  return {
    projectContext: createProjectContext(PROJECT_ID),
    actorUserId: USER_ID,
    runnerSelectionBinding: selectionBinding(),
    claimId: "claim-c1-unit",
    leaseId: "lease-c1-unit",
    changeReservationId: "reservation-c1-unit",
    executionId: "execution-c1-unit",
    contractVersionId: "contract-c1-unit",
    attemptNumber: 1,
    reservationKind,
    range: [{ path: "src/c1.ts" }],
    baseCommitSha: "c1-base-commit",
    command: command(),
  };
}

function selectionBinding(): RunnerSelectionBinding {
  const selection = selectRunnerForTaskReceipt([
    eligibility() as unknown as EligibilityInput,
  ]);
  if (selection.outcome !== "SELECTED") {
    throw new Error("The unit fixture must select a Runner.");
  }
  return selection.binding;
}

function eligibility(): Record<string, unknown> {
  const versions = {
    membership: 0,
    permission: 0,
    task: 0,
    taskGroup: null,
    dependencies: 0,
    conflictDecision: 0,
    map: 0,
    queue: 0,
    runner: 0,
    runnerSession: 0,
    restoreGeneration: 4,
    binding: 0,
    adapter: 0,
    executionLimits: 0,
    executionSlots: 0,
  };
  const decision = {
    schemaVersion: 1,
    conflictDecisionId: "decision-c1-unit",
    projectId: PROJECT_ID,
    result: "NO_CONFLICT",
    reason: "No conflict",
    releaseCondition: "none",
    evidence: {},
    conflictingTaskIds: [],
    targetNodeIds: [],
    decidedBy: USER_ID,
    decidedAt: new Date("2026-09-06T00:00:00.000Z"),
    inputSnapshotId: "snapshot-c1-unit",
    inputSnapshotHash: "snapshot-hash-c1-unit",
    version: 0,
  };
  return {
    projectId: PROJECT_ID,
    actorUserId: USER_ID,
    inputVersion: versions,
    task: { projectId: PROJECT_ID, taskId: TASK_ID, displayState: "READY", assigneeUserId: USER_ID, taskGroupId: null, version: 0 },
    membership: { projectId: PROJECT_ID, userId: USER_ID, roleKey: "MEMBER", status: "ACTIVE", leftAt: null, version: 0 },
    permission: { projectId: PROJECT_ID, roleKey: "MEMBER", operationKey: "TASK_RECEIVE", enabled: true, version: 0 },
    dependencies: [],
    taskGroup: null,
    conflict: { eligible: true, state: "ELIGIBLE", reasonCode: "NO_CONFLICT", requiresReevaluation: false, decision, decisionResult: "NO_CONFLICT", conflictDecisionId: decision.conflictDecisionId, decisionVersion: 0, inputSnapshotId: decision.inputSnapshotId, inputSnapshotHash: decision.inputSnapshotHash, targetNodeIds: [], reason: decision.reason, releaseCondition: decision.releaseCondition },
    map: { mapVersionId: "map-c1-unit", projectId: PROJECT_ID, repositoryId: REPOSITORY_ID, versionNumber: 1, mapKind: "CODE", status: "CURRENT", version: 0 },
    repositoryId: REPOSITORY_ID,
    runner: {
      runnerId: RUNNER_ID,
      ownerUserId: USER_ID,
      availability: { runnerId: RUNNER_ID, status: "AVAILABLE", version: 0, taskReceiptAllowed: true },
      session: { runnerId: RUNNER_ID, sessionId: SESSION_ID, restoreGeneration: 4, active: true, version: 0 },
      binding: { projectId: PROJECT_ID, repositoryId: REPOSITORY_ID, runnerId: RUNNER_ID, ownerUserId: USER_ID, status: "ALLOWED", repositoryStatus: "ACTIVE", runnerStatus: "AVAILABLE", runnerBindingStatus: "ACTIVE", version: 0 },
      adapter: { projectId: PROJECT_ID, repositoryId: REPOSITORY_ID, runnerId: RUNNER_ID, available: true, version: 0 },
      executionLimits: { allowed: true, maxConcurrentExecutions: 1, version: 0 },
      executionSlots: { capacity: 1, inUse: 0, version: 0 },
    },
    queue: { projectId: PROJECT_ID, taskId: TASK_ID, status: "QUEUED", queueSequence: 1, queuePosition: 0, eligibleAtReached: true, isNext: true, version: 0 },
  };
}

test("receipt transaction writes a pending START command with the same execution identity", async () => {
  let leaseData: Record<string, unknown> | undefined;
  let executionData: Record<string, unknown> | undefined;
  let outboxData: Record<string, unknown> | undefined;
  const transaction = {
    $queryRaw: async () => [],
    changeReservation: { findMany: async () => [], create: async () => ({}) },
    task: { updateMany: async () => ({ count: 1 }) },
    taskQueueEntry: { updateMany: async () => ({ count: 1 }) },
    claim: { create: async () => ({}) },
    lease: { create: async ({ data }: { data: Record<string, unknown> }) => { leaseData = data; return data; } },
    execution: { create: async ({ data }: { data: Record<string, unknown> }) => { executionData = data; return data; } },
    commandOutbox: { create: async ({ data }: { data: Record<string, unknown> }) => { outboxData = data; return data; } },
  };
  const client = {
    $transaction: async (callback: (value: unknown) => Promise<unknown>) => callback(transaction),
  } as unknown as PrismaClient;

  const result = await claimTaskInTransaction(client, input(), {
    readEligibility: async () => eligibility(),
    now: () => new Date("2026-09-06T00:01:00.000Z"),
  });

  assert.equal(result.commandId, "command-c1-unit");
  assert.equal(result.operationId, "operation-c1-unit");
  assert.equal(result.binding.projectId, PROJECT_ID);
  assert.equal(result.binding.repositoryId, REPOSITORY_ID);
  assert.equal(result.binding.taskId, TASK_ID);
  assert.equal(result.binding.runnerId, RUNNER_ID);
  assert.equal(result.binding.runnerSessionId, SESSION_ID);
  assert.equal(result.binding.restoreGeneration, 4);
  assert.equal(result.binding.executionId, "execution-c1-unit");
  assert.equal(leaseData?.runnerId, RUNNER_ID);
  assert.equal(leaseData?.runnerSessionId, SESSION_ID);
  assert.equal(leaseData?.restoreGeneration, 4n);
  assert.equal(executionData?.runnerId, RUNNER_ID);
  assert.equal(executionData?.runnerSessionId, SESSION_ID);
  assert.equal(executionData?.restoreGeneration, 4n);
  assert.equal(executionData?.executionId, "execution-c1-unit");
  assert.deepEqual(outboxData, {
    commandId: "command-c1-unit",
    operationId: "operation-c1-unit",
    projectId: PROJECT_ID,
    taskId: TASK_ID,
    executionId: "execution-c1-unit",
    runnerSessionId: SESSION_ID,
    restoreGeneration: 4n,
    commandKind: "START",
    schemaVersion: 1,
    payloadDigest: DIGEST,
    safeParameters: { taskId: TASK_ID, executionId: "execution-c1-unit" },
    sequence: 0n,
    status: "PENDING",
    createdAt: new Date("2026-09-06T00:01:00.000Z"),
    sentAt: null,
    acknowledgedAt: null,
    version: 0,
  });
});

test("receipt rejects independently supplied Runner and Session identities", async () => {
  let transactionStarted = false;
  const client = {
    $transaction: async () => {
      transactionStarted = true;
      return undefined;
    },
  } as unknown as PrismaClient;
  for (const [field, value] of [
    ["runnerId", "runner-not-selected"],
    ["runnerSessionId", "session-not-selected"],
  ] as const) {
    const invalidInput = {
      ...input(),
      [field]: value,
    } as unknown as ClaimReservationInput;
    await assert.rejects(
      () => claimTaskInTransaction(client, invalidInput, { readEligibility: async () => eligibility() }),
      (error: unknown) => error instanceof Error && "code" in error && error.code === "CLAIM_RESERVATION_INVALID_INPUT",
    );
  }
  assert.equal(transactionStarted, false);
});

test("reservation overlap rejects only pairs containing WRITE", async () => {
  async function run(existingKind: "READ" | "WRITE", requestedKind: "READ" | "WRITE") {
    const transaction = {
      $queryRaw: async () => [],
      changeReservation: {
        findMany: async () => [{ range: [{ path: "src/c1.ts" }], reservationKind: existingKind }],
        create: async () => ({}),
      },
      task: { updateMany: async () => ({ count: 1 }) },
      taskQueueEntry: { updateMany: async () => ({ count: 1 }) },
      claim: { create: async () => ({}) },
      lease: { create: async () => ({}) },
      execution: { create: async () => ({}) },
      commandOutbox: { create: async () => ({}) },
    };
    const client = {
      $transaction: async (callback: (value: unknown) => Promise<unknown>) => callback(transaction),
    } as unknown as PrismaClient;
    return claimTaskInTransaction(client, input(requestedKind), {
      readEligibility: async () => eligibility(),
    });
  }

  const readRead = await run("READ", "READ");
  assert.equal(readRead.commandId, "command-c1-unit");
  for (const [existingKind, requestedKind] of [["READ", "WRITE"], ["WRITE", "READ"], ["WRITE", "WRITE"]] as const) {
    await assert.rejects(
      () => run(existingKind, requestedKind),
      (error: unknown) => error instanceof Error && "code" in error && error.code === CLAIM_RESERVATION_RESERVATION_CONFLICT_CODE,
    );
  }
});

test("command outbox rejects an invalid digest before opening the transaction", async () => {
  let transactionStarted = false;
  const client = {
    $transaction: async () => { transactionStarted = true; return undefined; },
  } as unknown as PrismaClient;

  await assert.rejects(
    () => claimTaskInTransaction(client, { ...input(), command: { ...command(), payloadDigest: "not-a-digest" } }, { readEligibility: async () => eligibility() }),
    (error: unknown) => error instanceof Error && "code" in error && error.code === "CLAIM_RESERVATION_INVALID_INPUT",
  );
  assert.equal(transactionStarted, false);
});

test("receipt rejects a missing command before opening the transaction", async () => {
  let transactionStarted = false;
  const client = {
    $transaction: async () => { transactionStarted = true; return undefined; },
  } as unknown as PrismaClient;
  const missingCommand = { ...input() };
  delete (missingCommand as { command?: ClaimReservationCommandInput }).command;

  await assert.rejects(
    () => claimTaskInTransaction(client, missingCommand as unknown as ClaimReservationInput, { readEligibility: async () => eligibility() }),
    (error: unknown) => error instanceof Error && "code" in error && error.code === "CLAIM_RESERVATION_INVALID_INPUT",
  );
  assert.equal(transactionStarted, false);
});

test("receipt rejects a non-START command before opening the transaction", async () => {
  let transactionStarted = false;
  const client = {
    $transaction: async () => { transactionStarted = true; return undefined; },
  } as unknown as PrismaClient;

  await assert.rejects(
    () => claimTaskInTransaction(client, { ...input(), command: { ...command(), commandKind: "STOP" } }, { readEligibility: async () => eligibility() }),
    (error: unknown) => error instanceof Error && "code" in error && error.code === "CLAIM_RESERVATION_INVALID_INPUT",
  );
  assert.equal(transactionStarted, false);
});
