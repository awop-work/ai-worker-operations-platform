import assert from "node:assert/strict";
import test from "node:test";
import type { PrismaClient } from "@prisma/client";

import { createProjectContext } from "@/src/control-server/persistence/project-context.js";
import {
  claimTaskInTransaction,
  CLAIM_RESERVATION_INELIGIBLE_CODE,
  CLAIM_RESERVATION_PERSISTENCE_CODE,
  CLAIM_RESERVATION_VERSION_CONFLICT_CODE,
  type ClaimReservationInput,
} from "@/src/control-server/task-assignment/claim-reservation/claim-reservation-transaction.js";
import {
  selectRunnerForTaskReceipt,
  type RunnerSelectionBinding,
} from "@/src/control-server/task-assignment/runner-selection/runner-selection.js";
import type { EligibilityInput } from "@/src/control-server/task-assignment/eligibility-input-predicate.js";

const PROJECT_ID = "project-c2-unit";
const TASK_ID = "task-c2-unit";
const USER_ID = "user-c2-unit";
const RUNNER_ID = "runner-c2-unit";
const SESSION_ID = "session-c2-unit";
const REPOSITORY_ID = "repository-c2-unit";
const DIGEST = `sha256:${"c".repeat(64)}`;

type ReceiptState = {
  taskVersion: number;
  queueVersion: number;
  claims: number;
  leases: number;
  reservations: number;
  executions: number;
  outboxes: number;
  reservationRanges: unknown[];
};

type FailureMode = "execution" | "outbox";

type HarnessOptions = Readonly<{
  transactionConflicts?: number;
  failure?: FailureMode;
  taskUpdateCount?: number;
  replayInput?: ClaimReservationInput;
  replayExpiresAt?: Date;
}>;

type Harness = Readonly<{
  client: PrismaClient;
  state: ReceiptState;
  getTransactionCalls: () => number;
}>;

function initialState(): ReceiptState {
  return {
    taskVersion: 0,
    queueVersion: 0,
    claims: 0,
    leases: 0,
    reservations: 0,
    executions: 0,
    outboxes: 0,
    reservationRanges: [],
  };
}

function snapshot(state: ReceiptState): ReceiptState {
  return { ...state, reservationRanges: [...state.reservationRanges] };
}

function restore(state: ReceiptState, saved: ReceiptState): void {
  Object.assign(state, { ...saved, reservationRanges: [...saved.reservationRanges] });
}

function createHarness(options: HarnessOptions = {}): Harness {
  const state = initialState();
  const transactionConflicts = options.transactionConflicts ?? 0;
  let transactionCalls = 0;
  let queryCallsInTransaction = 0;
  let persistedReplay: Record<string, unknown> | undefined;

  const transaction = {
    $queryRaw: async () => {
      queryCallsInTransaction += 1;
      return queryCallsInTransaction === 6 && persistedReplay !== undefined ? [persistedReplay] : [];
    },
    changeReservation: {
      findMany: async () => state.reservationRanges.map((range) => ({ range })),
      create: async ({ data }: { data: { range: unknown } }) => {
        state.reservations += 1;
        state.reservationRanges.push(data.range);
        return data;
      },
    },
    task: {
      updateMany: async () => {
        if (options.taskUpdateCount === 0) return { count: 0 };
        state.taskVersion += 1;
        return { count: 1 };
      },
    },
    taskQueueEntry: {
      updateMany: async () => {
        state.queueVersion += 1;
        return { count: 1 };
      },
    },
    claim: {
      create: async () => {
        state.claims += 1;
        return {};
      },
    },
    lease: {
      create: async () => {
        state.leases += 1;
        return {};
      },
    },
    execution: {
      create: async () => {
        if (options.failure === "execution") throw new Error("synthetic execution write failure");
        state.executions += 1;
        return {};
      },
    },
    commandOutbox: {
      create: async () => {
        if (options.failure === "outbox") throw new Error("synthetic outbox write failure");
        state.outboxes += 1;
        if (options.replayInput !== undefined) {
          persistedReplay = persistedReplayRow(
            options.replayInput,
            options.replayExpiresAt ?? new Date("2026-09-06T00:01:00.000Z"),
          );
        }
        return {};
      },
    },
  };

  const client = {
    $transaction: async (
      callback: (value: unknown) => Promise<unknown>,
      _options?: unknown,
    ) => {
      void _options;
      transactionCalls += 1;
      queryCallsInTransaction = 0;
      const saved = snapshot(state);
      try {
        const result = await callback(transaction);
        if (transactionCalls <= transactionConflicts) {
          restore(state, saved);
          throw { code: "P2034" };
        }
        return result;
      } catch (error: unknown) {
        restore(state, saved);
        throw error;
      }
    },
  } as unknown as PrismaClient;

  return { client, state, getTransactionCalls: () => transactionCalls };
}

function claimInput(): ClaimReservationInput {
  return {
    projectContext: createProjectContext(PROJECT_ID),
    actorUserId: USER_ID,
    runnerSelectionBinding: selectionBinding(),
    claimId: "claim-c2-unit",
    leaseId: "lease-c2-unit",
    changeReservationId: "reservation-c2-unit",
    executionId: "execution-c2-unit",
    contractVersionId: "contract-c2-unit",
    attemptNumber: 1,
    reservationKind: "WRITE",
    range: [{ path: "src/c2.ts" }],
    baseCommitSha: "c2-base-commit",
    command: {
      commandId: "command-c2-unit",
      operationId: "operation-c2-unit",
      commandKind: "START",
      schemaVersion: 1,
      payloadDigest: DIGEST,
      safeParameters: { taskId: TASK_ID },
      sequence: 0,
    },
  };
}

function persistedReplayRow(request: ClaimReservationInput, expiresAt: Date): Record<string, unknown> {
  const command = request.command as Record<string, unknown>;
  const binding = request.runnerSelectionBinding as RunnerSelectionBinding;
  const generation = BigInt(binding.restoreGeneration);
  return {
    command_id: command.commandId,
    operation_id: command.operationId,
    project_id: PROJECT_ID,
    task_id: binding.taskId,
    execution_id: request.executionId,
    runner_session_id: binding.runnerSessionId,
    restore_generation: generation,
    command_kind: command.commandKind,
    schema_version: command.schemaVersion,
    payload_digest: command.payloadDigest,
    safe_parameters: command.safeParameters ?? null,
    expected_task_version: binding.inputVersion.task,
    expected_queue_version: binding.inputVersion.queue,
    result_task_version: binding.inputVersion.task + 1,
    result_queue_version: binding.inputVersion.queue + 1,
    result_lease_expires_at: expiresAt,
    sequence: BigInt(command.sequence as number),
    execution_row_id: request.executionId,
    execution_task_id: binding.taskId,
    execution_claim_id: request.claimId,
    execution_contract_version_id: request.contractVersionId,
    execution_runner_id: binding.runnerId,
    execution_runner_session_id: binding.runnerSessionId,
    execution_restore_generation: generation,
    execution_attempt_number: request.attemptNumber,
    claim_id: request.claimId,
    claim_task_id: binding.taskId,
    claim_assignee_user_id: USER_ID,
    claim_runner_id: binding.runnerId,
    claim_restore_generation: generation,
    lease_id: request.leaseId,
    lease_task_id: binding.taskId,
    lease_claim_id: request.claimId,
    lease_runner_id: binding.runnerId,
    lease_runner_session_id: binding.runnerSessionId,
    lease_restore_generation: generation,
    reservation_id: request.changeReservationId,
    reservation_task_id: binding.taskId,
    reservation_claim_id: request.claimId,
    reservation_repository_id: REPOSITORY_ID,
    reservation_kind: request.reservationKind,
    reservation_range: request.range,
    reservation_base_commit_sha: request.baseCommitSha,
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

type EligibilityChanges = Readonly<{
  task?: Readonly<Partial<{ assigneeUserId: string; version: number }>>;
  membership?: Readonly<Partial<{ roleKey: string; version: number }>>;
  permission?: Readonly<Partial<{ enabled: boolean; version: number }>>;
  queue?: Readonly<Partial<{ isNext: boolean; version: number }>>;
  conflict?: Readonly<Partial<{ eligible: boolean; state: string; reasonCode: string }>>;
  inputVersion?: Readonly<Partial<{ task: number; queue: number }>>;
}>;

function eligibility(changes: EligibilityChanges = {}): unknown {
  const task = {
    projectId: PROJECT_ID,
    taskId: TASK_ID,
    displayState: "READY",
    assigneeUserId: USER_ID,
    taskGroupId: null,
    version: 0,
    ...changes.task,
  };
  const membership = {
    projectId: PROJECT_ID,
    userId: USER_ID,
    roleKey: "MEMBER",
    status: "ACTIVE",
    leftAt: null,
    version: 0,
    ...changes.membership,
  };
  const permission = {
    projectId: PROJECT_ID,
    roleKey: "MEMBER",
    operationKey: "TASK_RECEIVE",
    enabled: true,
    version: 0,
    ...changes.permission,
  };
  const queue = {
    projectId: PROJECT_ID,
    taskId: TASK_ID,
    status: "QUEUED",
    queueSequence: 1,
    queuePosition: 0,
    eligibleAtReached: true,
    isNext: true,
    version: 0,
    ...changes.queue,
  };
  const decision = {
    schemaVersion: 1,
    conflictDecisionId: "decision-c2-unit",
    projectId: PROJECT_ID,
    result: "NO_CONFLICT",
    reason: "No conflict",
    releaseCondition: "none",
    evidence: {},
    conflictingTaskIds: [],
    targetNodeIds: [],
    decidedBy: USER_ID,
    decidedAt: new Date("2026-09-06T00:00:00.000Z"),
    inputSnapshotId: "snapshot-c2-unit",
    inputSnapshotHash: "snapshot-hash-c2-unit",
    version: 0,
  };
  const conflict = {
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
    ...changes.conflict,
  };

  return {
    projectId: PROJECT_ID,
    actorUserId: USER_ID,
    inputVersion: {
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
      ...changes.inputVersion,
    },
    task,
    membership,
    permission,
    dependencies: [],
    taskGroup: null,
    conflict,
    map: {
      mapVersionId: "map-c2-unit",
      projectId: PROJECT_ID,
      repositoryId: REPOSITORY_ID,
      versionNumber: 1,
      mapKind: "CODE",
      status: "CURRENT",
      version: 0,
    },
    queue,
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
  };
}

function hasCode(code: string): (error: unknown) => boolean {
  return (error: unknown) => error instanceof Error && Reflect.get(error, "code") === code;
}

function assertNoSideEffects(state: ReceiptState): void {
  assert.deepEqual(state, {
    taskVersion: 0,
    queueVersion: 0,
    claims: 0,
    leases: 0,
    reservations: 0,
    executions: 0,
    outboxes: 0,
    reservationRanges: [],
  });
}

const staleCases: ReadonlyArray<readonly [string, EligibilityChanges]> = [
  ["assignee", { task: { assigneeUserId: "different-user" } }],
  ["role", { membership: { roleKey: "VIEWER" } }],
  ["permission", { permission: { enabled: false } }],
  ["queue", { queue: { isNext: false } }],
  ["conflict", { conflict: { eligible: false, state: "BLOCKED", reasonCode: "CONFIRMED_CONFLICT" } }],
  ["task version", { task: { version: 1 }, inputVersion: { task: 1 } }],
];

for (const [label, changes] of staleCases) {
  test(`stale ${label} is returned as the latest ineligible reason without writes`, async () => {
    const harness = createHarness();

    await assert.rejects(
      () => claimTaskInTransaction(harness.client, claimInput(), { readEligibility: async () => eligibility(changes) }),
      hasCode(CLAIM_RESERVATION_INELIGIBLE_CODE),
    );
    assertNoSideEffects(harness.state);
  });
}

test("the guarded database update rejects a stale application precheck without creating a receipt", async () => {
  const harness = createHarness({ taskUpdateCount: 0 });

  await assert.rejects(
    () => claimTaskInTransaction(harness.client, claimInput(), { readEligibility: async () => eligibility() }),
    hasCode(CLAIM_RESERVATION_VERSION_CONFLICT_CODE),
  );
  assertNoSideEffects(harness.state);
});

test("an intermediate outbox failure rolls back every receipt record", async () => {
  const harness = createHarness({ failure: "outbox" });

  await assert.rejects(
    () => claimTaskInTransaction(harness.client, claimInput(), { readEligibility: async () => eligibility() }),
    hasCode(CLAIM_RESERVATION_PERSISTENCE_CODE),
  );
  assertNoSideEffects(harness.state);
});

test("a deadlock retries the whole transaction and creates each side effect once", async () => {
  const harness = createHarness({ transactionConflicts: 1 });
  let eligibilityCalls = 0;

  const result = await claimTaskInTransaction(harness.client, claimInput(), {
    readEligibility: async () => {
      eligibilityCalls += 1;
      return eligibility();
    },
  });

  assert.equal(harness.getTransactionCalls(), 2);
  assert.equal(eligibilityCalls, 2);
  assert.equal(result.operationId, "operation-c2-unit");
  assert.deepEqual(harness.state, {
    taskVersion: 1,
    queueVersion: 1,
    claims: 1,
    leases: 1,
    reservations: 1,
    executions: 1,
    outboxes: 1,
    reservationRanges: [[{ path: "src/c2.ts" }]],
  });
});

test("a retry observes the latest ineligible reason after the first transaction rolls back", async () => {
  const harness = createHarness({ transactionConflicts: 1 });
  let eligibilityCalls = 0;

  await assert.rejects(
    () => claimTaskInTransaction(harness.client, claimInput(), {
      readEligibility: async () => {
        eligibilityCalls += 1;
        return eligibilityCalls === 1 ? eligibility() : eligibility({ permission: { enabled: false } });
      },
    }),
    hasCode(CLAIM_RESERVATION_INELIGIBLE_CODE),
  );
  assert.equal(harness.getTransactionCalls(), 2);
  assertNoSideEffects(harness.state);
});

test("a duplicate request replays the persisted receipt without duplicating side effects", async () => {
  const input = claimInput();
  const harness = createHarness({
    replayInput: input,
    replayExpiresAt: new Date("2026-09-06T00:01:00.000Z"),
  });
  let eligibilityCalls = 0;
  const options = {
    readEligibility: async () => {
      eligibilityCalls += 1;
      return eligibility();
    },
    now: () => new Date("2026-09-06T00:00:00.000Z"),
  };

  const first = await claimTaskInTransaction(harness.client, input, options);
  const replay = await claimTaskInTransaction(harness.client, input, options);
  assert.deepEqual(replay, first);
  assert.equal(eligibilityCalls, 1);
  assert.deepEqual(harness.state, {
    taskVersion: 1,
    queueVersion: 1,
    claims: 1,
    leases: 1,
    reservations: 1,
    executions: 1,
    outboxes: 1,
    reservationRanges: [[{ path: "src/c2.ts" }]],
  });
});
