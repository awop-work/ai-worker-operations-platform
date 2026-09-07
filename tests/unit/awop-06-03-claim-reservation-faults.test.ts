import assert from "node:assert/strict";
import test from "node:test";
import type { PrismaClient } from "@prisma/client";

import { createProjectContext } from "@/src/control-server/persistence/project-context.js";
import {
  ClaimReservationError,
  CLAIM_RESERVATION_INELIGIBLE_CODE,
  claimTaskInTransaction,
  CLAIM_RESERVATION_PERSISTENCE_CODE,
  CLAIM_RESERVATION_REPLAY_CONFLICT_CODE,
  CLAIM_RESERVATION_VERSION_CONFLICT_CODE,
  type ClaimReservationInput,
} from "@/src/control-server/task-assignment/claim-reservation/claim-reservation-transaction.js";
import type { EligibilityInput } from "@/src/control-server/task-assignment/eligibility-input-predicate.js";
import {
  selectRunnerForTaskReceipt,
  type RunnerSelectionBinding,
} from "@/src/control-server/task-assignment/runner-selection/runner-selection.js";

const projectId = "c1-fault-project";
const taskId = "c1-fault-task";
const repositoryId = "c1-fault-repository";
const runnerId = "c1-fault-runner";
const runnerSessionId = "c1-fault-session";
const actorUserId = "c1-fault-user";
const restoreGeneration = 1;

function eligibility(): unknown {
  const inputVersion = {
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
    restoreGeneration,
    binding: 0,
    adapter: 0,
    executionLimits: 0,
    executionSlots: 0,
  };
  const decision = {
    schemaVersion: 1,
    conflictDecisionId: "c1-fault-decision",
    projectId,
    result: "NO_CONFLICT" as const,
    reason: "No conflict",
    releaseCondition: "none",
    evidence: {},
    conflictingTaskIds: [],
    targetNodeIds: [],
    decidedBy: actorUserId,
    decidedAt: new Date("2026-09-07T00:00:00.000Z"),
    inputSnapshotId: "c1-fault-snapshot",
    inputSnapshotHash: "c1-fault-snapshot-hash",
    version: 0,
  };
  return {
    projectId,
    actorUserId,
    inputVersion,
    task: { projectId, taskId, displayState: "READY", assigneeUserId: actorUserId, taskGroupId: null, version: 0 },
    membership: { projectId, userId: actorUserId, roleKey: "MEMBER", status: "ACTIVE", leftAt: null, version: 0 },
    permission: { projectId, roleKey: "MEMBER", operationKey: "TASK_RECEIVE", enabled: true, version: 0 },
    dependencies: [],
    taskGroup: null,
    conflict: {
      eligible: true,
      state: "ELIGIBLE",
      reasonCode: "NO_CONFLICT",
      requiresReevaluation: false,
      decision,
      decisionResult: "NO_CONFLICT",
      conflictDecisionId: decision.conflictDecisionId,
      decisionVersion: 0,
      inputSnapshotId: decision.inputSnapshotId,
      inputSnapshotHash: decision.inputSnapshotHash,
      targetNodeIds: [],
      reason: decision.reason,
      releaseCondition: decision.releaseCondition,
    },
    map: { mapVersionId: "c1-fault-map", projectId, repositoryId, versionNumber: 1, mapKind: "IMPACT", status: "CURRENT", version: 0 },
    queue: { projectId, taskId, status: "QUEUED", queueSequence: 1, queuePosition: 0, eligibleAtReached: true, isNext: true, version: 0 },
    repositoryId,
    runner: {
      runnerId,
      ownerUserId: actorUserId,
      availability: { runnerId, status: "AVAILABLE", version: 0, taskReceiptAllowed: true },
      session: { runnerId, sessionId: runnerSessionId, restoreGeneration, active: true, version: 0 },
      binding: { projectId, repositoryId, runnerId, ownerUserId: actorUserId, status: "ALLOWED", repositoryStatus: "ACTIVE", runnerStatus: "AVAILABLE", runnerBindingStatus: "ACTIVE", version: 0 },
      adapter: { projectId, repositoryId, runnerId, available: true, version: 0 },
      executionLimits: { allowed: true, maxConcurrentExecutions: 1, version: 0 },
      executionSlots: { capacity: 1, inUse: 0, version: 0 },
    },
  };
}

function input(): ClaimReservationInput {
  const selection = selectRunnerForTaskReceipt([eligibility() as EligibilityInput]);
  if (selection.outcome !== "SELECTED") throw new Error("the fixture must select a Runner");
  const binding: RunnerSelectionBinding = selection.binding;
  return {
    projectContext: createProjectContext(projectId),
    actorUserId,
    runnerSelectionBinding: binding,
    claimId: "c1-fault-claim",
    leaseId: "c1-fault-lease",
    changeReservationId: "c1-fault-reservation",
    executionId: "c1-fault-execution",
    contractVersionId: "c1-fault-contract",
    attemptNumber: 1,
    reservationKind: "WRITE",
    range: [{ path: "src/c1-fault.ts" }],
    baseCommitSha: "c1-fault-base",
    command: {
      commandId: "c1-fault-command",
      operationId: "c1-fault-operation",
      commandKind: "START",
      schemaVersion: 1,
      payloadDigest: `sha256:${"f".repeat(64)}`,
      safeParameters: { taskId },
      sequence: 0,
    },
  };
}

function errorCode(error: unknown): unknown {
  return error instanceof Error ? Reflect.get(error, "code") : undefined;
}

function clientThatFailsBeforeCommit(failure: unknown): { client: PrismaClient; calls: () => number } {
  let calls = 0;
  const client = {
    $transaction: async (callback: (transaction: unknown) => Promise<unknown>) => {
      calls += 1;
      return callback({ $queryRaw: async () => { throw failure; } });
    },
  } as unknown as PrismaClient;
  return { client, calls: () => calls };
}

function persistedReplayRow(request: ClaimReservationInput): Record<string, unknown> {
  const command = request.command as Record<string, unknown>;
  const binding = request.runnerSelectionBinding as RunnerSelectionBinding;
  const restoreGeneration = BigInt(binding.restoreGeneration);
  return {
    command_id: command.commandId,
    operation_id: command.operationId,
    project_id: projectId,
    task_id: binding.taskId,
    execution_id: request.executionId,
    runner_session_id: binding.runnerSessionId,
    restore_generation: restoreGeneration,
    command_kind: command.commandKind,
    schema_version: command.schemaVersion,
    payload_digest: command.payloadDigest,
    safe_parameters: command.safeParameters ?? null,
    expected_task_version: binding.inputVersion.task,
    expected_queue_version: binding.inputVersion.queue,
    result_task_version: binding.inputVersion.task + 1,
    result_queue_version: binding.inputVersion.queue + 1,
    result_lease_expires_at: new Date("2026-09-07T00:01:00.000Z"),
    sequence: BigInt(command.sequence as number),
    execution_row_id: request.executionId,
    execution_task_id: binding.taskId,
    execution_claim_id: request.claimId,
    execution_contract_version_id: request.contractVersionId,
    execution_runner_id: binding.runnerId,
    execution_runner_session_id: binding.runnerSessionId,
    execution_restore_generation: restoreGeneration,
    execution_attempt_number: request.attemptNumber,
    claim_id: request.claimId,
    claim_task_id: binding.taskId,
    claim_assignee_user_id: actorUserId,
    claim_runner_id: binding.runnerId,
    claim_restore_generation: restoreGeneration,
    lease_id: request.leaseId,
    lease_task_id: binding.taskId,
    lease_claim_id: request.claimId,
    lease_runner_id: binding.runnerId,
    lease_runner_session_id: binding.runnerSessionId,
    lease_restore_generation: restoreGeneration,
    reservation_id: request.changeReservationId,
    reservation_task_id: binding.taskId,
    reservation_claim_id: request.claimId,
    reservation_repository_id: repositoryId,
    reservation_kind: request.reservationKind,
    reservation_range: request.range,
    reservation_base_commit_sha: request.baseCommitSha,
  };
}

function clientWithPersistedReplay(row: Record<string, unknown>): PrismaClient {
  let queryCount = 0;
  const transaction = {
    $queryRaw: async () => {
      queryCount += 1;
      return queryCount === 6 ? [row] : [];
    },
  };
  return {
    $transaction: async (callback: (transaction: unknown) => Promise<unknown>) => callback(transaction),
  } as unknown as PrismaClient;
}

function clientWithReplayOnFirstTransactionRead(
  row: Record<string, unknown>,
): { client: PrismaClient; transactionReads: () => number } {
  let transactionReads = 0;
  const client = {
    $queryRaw: async () => [],
    $transaction: async (callback: (transaction: unknown) => Promise<unknown>) =>
      callback({
        $queryRaw: async () => {
          transactionReads += 1;
          return [row];
        },
      }),
  } as unknown as PrismaClient;
  return { client, transactionReads: () => transactionReads };
}

test("reads Eligibility before an ABSENT preflight can establish the transaction snapshot", async () => {
  const events: string[] = [];
  const transaction = {
    $queryRaw: async () => {
      events.push("transaction-read");
      return [];
    },
    $executeRaw: async () => {
      events.push("transaction-write");
      return 1;
    },
    changeReservation: {
      findMany: async () => [],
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
    $queryRaw: async () => {
      events.push("replay-preflight");
      return [];
    },
    $transaction: async (callback: (value: unknown) => Promise<unknown>) => callback(transaction),
  } as unknown as PrismaClient;

  await claimTaskInTransaction(client, input(), {
    readEligibility: async (transactionClient) => {
      assert.equal(transactionClient, transaction);
      events.push("eligibility");
      return eligibility();
    },
  });

  assert.deepEqual(events.slice(0, 3), ["replay-preflight", "eligibility", "transaction-read"]);
});

test("evaluates Eligibility before replaying a receipt found after an ABSENT root preflight", async () => {
  const request = input();
  let eligibilityCalls = 0;
  const client = {
    $queryRaw: async () => [],
    $transaction: async (callback: (transaction: unknown) => Promise<unknown>) => callback({
      $queryRaw: async () => [persistedReplayRow(request)],
    }),
  } as unknown as PrismaClient;

  const result = await claimTaskInTransaction(client, request, {
    readEligibility: async () => {
      eligibilityCalls += 1;
      return eligibility();
    },
  });

  assert.equal(eligibilityCalls, 1);
  assert.equal(result.operationId, request.command.operationId);
  assert.equal(result.executionId, request.executionId);
});

test("rechecks replay before returning an Eligibility rejection", async () => {
  const request = input();
  const currentEligibility = eligibility() as EligibilityInput;
  let transactionReads = 0;
  let eligibilityCalls = 0;
  const client = {
    $queryRaw: async () => [],
    $transaction: async (callback: (transaction: unknown) => Promise<unknown>) => callback({
      $queryRaw: async () => {
        transactionReads += 1;
        return [persistedReplayRow(request)];
      },
    }),
  } as unknown as PrismaClient;

  const result = await claimTaskInTransaction(client, request, {
    readEligibility: async () => {
      eligibilityCalls += 1;
      return {
        ...currentEligibility,
        task: { ...currentEligibility.task, displayState: "IN_PROGRESS" },
      };
    },
  });

  assert.equal(eligibilityCalls, 1);
  assert.equal(transactionReads, 1);
  assert.equal(result.operationId, request.command.operationId);
  assert.equal(result.executionId, request.executionId);
});

test("rechecks replay when the Eligibility reader rejects after an ABSENT preflight", async () => {
  const request = input();
  const readerError = new ClaimReservationError(CLAIM_RESERVATION_INELIGIBLE_CODE);
  const { client, transactionReads } = clientWithReplayOnFirstTransactionRead(
    persistedReplayRow(request),
  );

  const result = await claimTaskInTransaction(client, request, {
    readEligibility: async () => {
      throw readerError;
    },
  });

  assert.equal(transactionReads(), 1);
  assert.equal(result.operationId, request.command.operationId);
  assert.equal(result.executionId, request.executionId);
});

test("returns a replay conflict when the Eligibility reader rejects for a changed operation payload", async () => {
  const request = input();
  const changedRequest: ClaimReservationInput = {
    ...request,
    command: {
      ...request.command,
      payloadDigest: `sha256:${"a".repeat(64)}`,
    },
  };
  const readerError = new ClaimReservationError(CLAIM_RESERVATION_INELIGIBLE_CODE);
  const { client, transactionReads } = clientWithReplayOnFirstTransactionRead(
    persistedReplayRow(request),
  );

  await assert.rejects(
    () => claimTaskInTransaction(client, changedRequest, {
      readEligibility: async () => {
        throw readerError;
      },
    }),
    (error: unknown) => errorCode(error) === CLAIM_RESERVATION_REPLAY_CONFLICT_CODE,
  );
  assert.equal(transactionReads(), 1);
});

test("preserves the original Eligibility reader error when replay is absent", async () => {
  const request = input();
  const readerError = new ClaimReservationError(CLAIM_RESERVATION_INELIGIBLE_CODE);
  const client = {
    $queryRaw: async () => [],
    $transaction: async (callback: (transaction: unknown) => Promise<unknown>) =>
      callback({ $queryRaw: async () => [] }),
  } as unknown as PrismaClient;

  await assert.rejects(
    () => claimTaskInTransaction(client, request, {
      readEligibility: async () => {
        throw readerError;
      },
    }),
    (error: unknown) => error === readerError,
  );
});

test("rechecks replay on a serialization retry after the initial receipt snapshot is absent", async () => {
  const request = input();
  let transactionCalls = 0;
  let eligibilityCalls = 0;
  const client = {
    $queryRaw: async () => [],
    $transaction: async (callback: (transaction: unknown) => Promise<unknown>) => {
      transactionCalls += 1;
      if (transactionCalls === 1) {
        return callback({
          $queryRaw: async () => {
            throw { code: "P2034" };
          },
        });
      }
      return callback({
        $queryRaw: async () => [persistedReplayRow(request)],
      });
    },
  } as unknown as PrismaClient;

  const result = await claimTaskInTransaction(client, request, {
    readEligibility: async () => {
      eligibilityCalls += 1;
      return eligibility();
    },
  });

  assert.equal(transactionCalls, 2);
  assert.equal(eligibilityCalls, 2);
  assert.equal(result.operationId, request.command.operationId);
  assert.equal(result.executionId, request.executionId);
});

test("replays a durable receipt before eligibility is evaluated", async () => {
  const request = input();
  let eligibilityCalls = 0;
  const result = await claimTaskInTransaction(
    clientWithPersistedReplay(persistedReplayRow(request)),
    request,
    {
      readEligibility: async () => {
        eligibilityCalls += 1;
        return eligibility();
      },
    },
  );

  assert.equal(eligibilityCalls, 0);
  assert.equal(result.claimId, request.claimId);
  assert.equal(result.leaseId, request.leaseId);
  assert.equal(result.changeReservationId, request.changeReservationId);
  assert.equal(result.executionId, request.executionId);
  assert.equal(result.commandId, request.command.commandId);
  assert.equal(result.operationId, request.command.operationId);
  assert.equal(result.taskVersion, 1);
  assert.equal(result.queueVersion, 1);
  assert.equal(result.expiresAt.getTime(), new Date("2026-09-07T00:01:00.000Z").getTime());
});

test("rejects a durable replay when the operation payload changes", async () => {
  const request = input();
  const changedRequest = {
    ...request,
    command: {
      ...request.command,
      payloadDigest: `sha256:${"a".repeat(64)}`,
    },
  };

  await assert.rejects(
    () => claimTaskInTransaction(
      clientWithPersistedReplay(persistedReplayRow(request)),
      changedRequest,
      { readEligibility: async () => eligibility() },
    ),
    (error: unknown) => errorCode(error) === CLAIM_RESERVATION_REPLAY_CONFLICT_CODE,
  );
});

test("rejects a durable replay when the expected Task version changes", async () => {
  const request = input();
  const binding = request.runnerSelectionBinding as RunnerSelectionBinding;
  const changedRequest: ClaimReservationInput = {
    ...request,
    runnerSelectionBinding: {
      ...binding,
      inputVersion: {
        ...binding.inputVersion,
        task: binding.inputVersion.task + 1,
      },
    },
  };

  await assert.rejects(
    () => claimTaskInTransaction(
      clientWithPersistedReplay(persistedReplayRow(request)),
      changedRequest,
      { readEligibility: async () => eligibility() },
    ),
    (error: unknown) => errorCode(error) === CLAIM_RESERVATION_REPLAY_CONFLICT_CODE,
  );
});

test("retries only serialization and deadlock failures, then reports a version conflict", async () => {
  for (const failure of [
    { code: "P2034" },
    { code: "P2010", meta: { code: "40001" } },
    { code: "P2010", meta: { code: "40P01" } },
  ]) {
    const { client, calls } = clientThatFailsBeforeCommit(failure);
    await assert.rejects(
      claimTaskInTransaction(client, input(), { readEligibility: async () => eligibility() }),
      (error: unknown) => errorCode(error) === CLAIM_RESERVATION_VERSION_CONFLICT_CODE,
    );
    assert.equal(calls(), 3);
  }
});

test("does not retry unrelated database errors or expose their details", async () => {
  for (const failure of [
    { code: "P2010", meta: { code: "23505", message: "private" } },
    { code: "P2028", meta: { error: "connection closed" } },
    new Error("commit response was lost"),
  ]) {
    const { client, calls } = clientThatFailsBeforeCommit(failure);
    await assert.rejects(
      claimTaskInTransaction(client, input(), { readEligibility: async () => eligibility() }),
      (error: unknown) => errorCode(error) === CLAIM_RESERVATION_PERSISTENCE_CODE &&
        error instanceof Error &&
        !error.message.includes("private") &&
        !error.message.includes("connection closed") &&
        !error.message.includes("response was lost"),
    );
    assert.equal(calls(), 1);
  }
});
