import assert from "node:assert/strict";
import test from "node:test";

import {
  CANCEL_CLEANUP_FAILED_REASON,
  CANCEL_CLEANUP_MAX_ATTEMPTS,
  CANCEL_CLEANUP_RETRY_INTERVAL_MS,
  RunnerReconnectReconcileError,
  createRunnerReconnectReconciler,
} from "@/src/local-runner/reconnect-reconcile.js";
import {
  CheckpointError,
  createCheckpoint,
} from "@/src/local-runner/checkpoint.js";
import {
  parseRestoreGeneration,
  parseRunnerId,
  parseSchemaVersion,
} from "@/src/awop-protocol/contracts";

const RUNNER_ID = parseRunnerId("runner-reconnect-unit");
const TASK_ID = "task-reconnect-unit";
const OLD_SESSION_ID = "session-reconnect-old";
const NEW_SESSION_ID = "session-reconnect-new";
const SECOND_NEW_SESSION_ID = "session-reconnect-new-2";
const OLD_EXECUTION_ID = "execution-reconnect-old";
const NEW_EXECUTION_ID = "execution-reconnect-new";
const NEXT_EXECUTION_ID = "execution-reconnect-new-2";
const RESTORE_GENERATION = parseRestoreGeneration(3);
const NEXT_RESTORE_GENERATION = parseRestoreGeneration(RESTORE_GENERATION + 1);

const CHECKPOINT_INPUT = {
  taskId: TASK_ID,
  executionId: OLD_EXECUTION_ID,
  runnerId: RUNNER_ID,
  sessionId: OLD_SESSION_ID,
  restoreGeneration: RESTORE_GENERATION,
  internalPhase: "RUNNING",
  taskContract: {
    kind: "IMPLEMENTATION",
    command: "npm",
    args: ["test"],
  },
  evidence: [{ kind: "COMMAND", reference: "command-evidence" }],
  gitState: {
    baseCommit: "base-reconnect-unit",
    branch: "task/reconnect-unit",
    worktree: "/runner/worktrees/reconnect-unit",
    status: "DIRTY" as const,
  },
  commands: {
    completed: [{ commandId: "command-completed", kind: "COMMAND" }],
    pending: [
      { commandId: "command-pending", kind: "COMMAND" },
      { commandId: "test-pending", kind: "TEST" },
    ],
    unconfirmedExternal: [
      { operationId: "external-pending", kind: "GIT_EXTERNAL" },
    ],
  },
  summary: "Resume from a saved local checkpoint.",
  decisions: { resume: "reconcile-first" },
  nextAction: "Observe local state before creating an execution.",
};

function checkpoint() {
  return createCheckpoint(CHECKPOINT_INPUT, () => 1_000);
}

function session(sessionId: string, restoreGeneration = RESTORE_GENERATION) {
  return Object.freeze({
    runnerId: RUNNER_ID,
    sessionId,
    protocol: "https" as const,
    schemaVersion: parseSchemaVersion(1),
    restoreGeneration,
  });
}

function connected(sessionValue: ReturnType<typeof session>) {
  return Object.freeze({
    outcome: "CONNECTED" as const,
    session: sessionValue,
    runnerId: RUNNER_ID,
    sessionId: sessionValue.sessionId,
    protocol: "https" as const,
    schemaVersion: parseSchemaVersion(1),
    restoreGeneration: sessionValue.restoreGeneration,
  });
}

function createTransport(sessionIds = [NEW_SESSION_ID]) {
  let current = session(OLD_SESSION_ID);
  let next = 0;
  return {
    runnerId: RUNNER_ID,
    get currentSession() {
      return current;
    },
    async connect() {
      const sessionId = sessionIds[Math.min(next++, sessionIds.length - 1)] ?? NEW_SESSION_ID;
      current = session(sessionId);
      return connected(current);
    },
  };
}

function worktreeRecord(status: "ACTIVE" | "CANCELED" = "ACTIVE") {
  return {
    taskId: TASK_ID,
    binding: {
      projectId: "project-reconnect-unit",
      repositoryId: "repository-reconnect-unit",
      runnerId: RUNNER_ID,
      ownerUserId: "owner-reconnect-unit",
      normalizedRemote: "https://example.invalid/repository.git",
      baseBranch: "main",
    },
    projectId: "project-reconnect-unit",
    repositoryId: "repository-reconnect-unit",
    runnerId: RUNNER_ID,
    ownerUserId: "owner-reconnect-unit",
    normalizedRemote: "https://example.invalid/repository.git",
    baseBranch: "main",
    worktreeId: "worktree-reconnect-unit",
    branchName: "task/reconnect-unit",
    worktreeRoot: "/runner/worktrees",
    worktreePath: "/runner/worktrees/reconnect-unit",
    baseCommit: "base-reconnect-unit",
    status,
    discardStatus: status === "CANCELED"
      ? ("DISCARD_PENDING" as const)
      : ("NOT_TARGETED" as const),
    discardTarget: status === "CANCELED"
      ? {
          taskId: TASK_ID,
          worktreeId: "worktree-reconnect-unit",
          branchName: "task/reconnect-unit",
          worktreePath: "/runner/worktrees/reconnect-unit",
        }
      : null,
    automaticDeletion: false as const,
    reuseCount: 0,
  };
}

function createWorktreePort() {
  let current = worktreeRecord();
  return {
    get: () => current,
    cancel: () => {
      current = worktreeRecord("CANCELED");
      return current;
    },
  };
}

function createTaskIngressPort(initialAllowed = true) {
  let allowed = initialAllowed;
  return {
    blockTaskReceipt: () => {
      allowed = false;
    },
    allowTaskReceipt: () => {
      allowed = true;
    },
    isTaskReceiptAllowed: () => allowed,
  };
}

function journalRecord(overrides: Record<string, unknown> = {}) {
  return {
    operationId: "operation-reconnect-unit",
    payloadDigest: `sha256:${"a".repeat(64)}`,
    taskId: TASK_ID,
    executionId: OLD_EXECUTION_ID,
    sessionId: OLD_SESSION_ID,
    restoreGeneration: RESTORE_GENERATION,
    status: "STARTED",
    operationKind: "COMMAND",
    createdAt: 1_000,
    updatedAt: 1_000,
    ...overrides,
  };
}

function createReconciler(
  overrides: Record<string, unknown> = {},
) {
  const transport = createTransport();
  return createRunnerReconnectReconciler({
    transport,
    taskIngress: createTaskIngressPort(),
    checkpointStore: { read: async () => checkpoint() },
    executionStopper: {
      stopAndConfirm: () => ({ stopped: true }),
    },
    worktree: createWorktreePort(),
    localGit: {
      observe: () => ({
        baseCommit: "base-reconnect-unit",
        branch: "task/reconnect-unit",
        worktree: "/runner/worktrees/reconnect-unit",
        status: "DIRTY",
      }),
    },
    operationJournal: { list: async () => [] },
    remoteOperations: {
      observe: async () => ({ status: "OBSERVED" as const }),
    },
    createExecutionId: () => NEW_EXECUTION_ID,
    ...overrides,
  });
}

function assertReconnectCode(code: string) {
  return (error: unknown): boolean => {
    assert.ok(error instanceof RunnerReconnectReconcileError);
    assert.equal(error.code, code);
    return true;
  };
}

function reconnectRequest(overrides: Record<string, unknown> = {}) {
  return {
    taskId: TASK_ID,
    previousSessionId: OLD_SESSION_ID,
    previousExecutionId: OLD_EXECUTION_ID,
    restoreGeneration: RESTORE_GENERATION,
    ...overrides,
  };
}

test("requires the existing Task ingress reconciliation port", () => {
  assert.throws(
    () => createRunnerReconnectReconciler({
      transport: createTransport(),
    } as Parameters<typeof createRunnerReconnectReconciler>[0]),
    assertReconnectCode("RECONNECT_RECONCILE_INPUT_INVALID"),
  );
});

test("keeps a closed ingress fenced before reconciliation starts", async () => {
  const taskIngress = createTaskIngressPort(false);
  const availability: string[] = [];
  const reconciler = createRunnerReconnectReconciler({
    transport: createTransport(),
    taskIngress,
    availability: {
      setAvailability: (status: "PAUSED" | "AVAILABLE") => {
        availability.push(status);
      },
    },
  });

  assert.equal(reconciler.receiptBlocked, true);
  assert.equal(reconciler.taskReceiptAllowed, false);
  assert.equal(reconciler.isTaskReceiptAllowed(), false);
  await assert.rejects(
    () => reconciler.setAvailability("AVAILABLE"),
    assertReconnectCode("RECONNECT_RECONCILE_AVAILABILITY_BLOCKED"),
  );
  assert.deepEqual(availability, []);
  assert.equal(taskIngress.isTaskReceiptAllowed(), false);
});

test("keeps the required ingress blocked through transport failure and WAITING", async () => {
  let transportFailure = true;
  let current = session(OLD_SESSION_ID);
  let nextSessionIndex = 0;
  const sessionIds = [NEW_SESSION_ID, SECOND_NEW_SESSION_ID, "session-reconnect-new-3"] as const;
  const taskIngress = createTaskIngressPort();
  let remoteStatus: "OBSERVED" | "UNCONFIRMED" = "UNCONFIRMED";
  const availability: string[] = [];
  const reconciler = createReconciler({
    taskIngress,
    availability: {
      setAvailability: (status: "PAUSED" | "AVAILABLE") => {
        availability.push(status);
      },
    },
    transport: {
      runnerId: RUNNER_ID,
      get currentSession() {
        return current;
      },
      async connect() {
        if (transportFailure) throw new Error("transport unavailable");
        current = session(sessionIds[nextSessionIndex++] ?? NEW_SESSION_ID);
        return connected(current);
      },
    },
    remoteOperations: {
      observe: () => ({ status: remoteStatus }),
    },
  });
  const request = reconnectRequest();

  await assert.rejects(
    () => reconciler.reconnect(request),
    assertReconnectCode("RECONNECT_RECONCILE_TRANSPORT_FAILED"),
  );
  assert.equal(taskIngress.isTaskReceiptAllowed(), false);
  assert.equal(reconciler.receiptBlocked, true);
  assert.equal(reconciler.taskReceiptAllowed, false);
  await assert.rejects(
    () => reconciler.setAvailability("AVAILABLE"),
    assertReconnectCode("RECONNECT_RECONCILE_AVAILABILITY_BLOCKED"),
  );
  assert.deepEqual(availability, []);

  transportFailure = false;
  const waiting = await reconciler.reconnect(request);
  assert.equal(waiting.outcome, "WAITING");
  if (waiting.outcome === "WAITING") {
    assert.equal(waiting.reason, "REMOTE_OPERATION_UNCONFIRMED");
    assert.equal(waiting.taskReceiptAllowed, false);
  }
  assert.equal(taskIngress.isTaskReceiptAllowed(), false);
  assert.equal(reconciler.receiptBlocked, true);
  assert.equal(reconciler.taskReceiptAllowed, false);
  await assert.rejects(
    () => reconciler.setAvailability("AVAILABLE"),
    assertReconnectCode("RECONNECT_RECONCILE_AVAILABILITY_BLOCKED"),
  );
  assert.deepEqual(availability, []);

  remoteStatus = "OBSERVED";
  const resumed = await reconciler.reconnect(request);
  assert.equal(resumed.outcome, "RESUMED");
  if (resumed.outcome !== "RESUMED") return;
  assert.equal(resumed.taskReceiptAllowed, true);
  assert.equal(taskIngress.isTaskReceiptAllowed(), true);
  assert.equal(reconciler.receiptBlocked, false);
  assert.equal(reconciler.taskReceiptAllowed, true);
});

test("reconnect rotates Session and Execution only after complete observations match", async () => {
  const stopInputs: unknown[] = [];
  const reconciler = createReconciler({
    executionStopper: {
      stopAndConfirm: (input: unknown) => {
        stopInputs.push(input);
        return { stopped: true };
      },
    },
  });

  const result = await reconciler.reconnect(reconnectRequest());

  assert.equal(result.outcome, "RESUMED");
  if (result.outcome !== "RESUMED") return;
  assert.equal(result.runnerId, RUNNER_ID);
  assert.equal(result.previousSessionId, OLD_SESSION_ID);
  assert.equal(result.sessionId, NEW_SESSION_ID);
  assert.equal(result.previousExecutionId, OLD_EXECUTION_ID);
  assert.equal(result.executionId, NEW_EXECUTION_ID);
  assert.deepEqual(result.commandCandidates.map(({ kind }) => kind), ["COMMAND"]);
  assert.deepEqual(result.testCandidates.map(({ kind }) => kind), ["TEST"]);
  assert.equal(result.unconfirmedExternalOperations.length, 1);
  assert.equal(result.observations.remote, "OBSERVED");
  assert.equal(result.taskReceiptAllowed, true);
  assert.equal(stopInputs.length, 1);
  assert.throws(
    () => reconciler.acceptResult({
      taskId: TASK_ID,
      executionId: NEW_EXECUTION_ID,
      sessionId: NEW_SESSION_ID,
      restoreGeneration: NEXT_RESTORE_GENERATION,
    }),
    assertReconnectCode("RECONNECT_RECONCILE_STALE_RESULT"),
  );
  assert.deepEqual(reconciler.acceptResult({
    taskId: TASK_ID,
    executionId: NEW_EXECUTION_ID,
    sessionId: NEW_SESSION_ID,
    restoreGeneration: RESTORE_GENERATION,
  }), {
    outcome: "ACCEPTED",
    taskId: TASK_ID,
    executionId: NEW_EXECUTION_ID,
    sessionId: NEW_SESSION_ID,
    restoreGeneration: RESTORE_GENERATION,
  });
});

test("reconnect is fail-closed for stale identity, old generation, and Git mismatches", async () => {
  const stale = createReconciler();
  const staleResult = await stale.reconnect(reconnectRequest({ previousSessionId: "session-other" }));
  assert.equal(staleResult.outcome, "WAITING");
  if (staleResult.outcome === "WAITING") assert.equal(staleResult.reason, "STALE_SESSION");

  const mismatch = createReconciler({
    localGit: {
      observe: () => ({
        baseCommit: "different-base",
        branch: "task/reconnect-unit",
        worktree: "/runner/worktrees/reconnect-unit",
        status: "DIRTY",
      }),
    },
  });
  const mismatchResult = await mismatch.reconnect(reconnectRequest());
  assert.equal(mismatchResult.outcome, "WAITING");
  if (mismatchResult.outcome === "WAITING") assert.equal(mismatchResult.reason, "GIT_STATE_MISMATCH");

  const oldGeneration = createRunnerReconnectReconciler({
    transport: (() => {
      let current = session(OLD_SESSION_ID);
      return {
      runnerId: RUNNER_ID,
      get currentSession() {
        return current;
      },
      async connect() {
        current = session(NEW_SESSION_ID, NEXT_RESTORE_GENERATION);
        return connected(current);
      },
      };
    })(),
    taskIngress: createTaskIngressPort(),
    checkpointStore: { read: async () => checkpoint() },
  });
  const oldGenerationResult = await oldGeneration.reconnect(reconnectRequest());
  assert.equal(oldGenerationResult.outcome, "WAITING");
  if (oldGenerationResult.outcome === "WAITING") {
    assert.equal(oldGenerationResult.reason, "OLD_RESTORE_GENERATION");
  }
});

test("stale Execution and restore-generation requests wait before creating an Execution", async () => {
  for (const [overrides, reason] of [
    [{ previousExecutionId: "execution-other" }, "STALE_EXECUTION"],
    [{ restoreGeneration: NEXT_RESTORE_GENERATION }, "RESTORE_GENERATION_MISMATCH"],
  ] as const) {
    let executionFactoryCalls = 0;
    const reconciler = createReconciler({
      createExecutionId: () => {
        executionFactoryCalls += 1;
        return NEW_EXECUTION_ID;
      },
    });
    const result = await reconciler.reconnect(reconnectRequest(overrides));
    assert.equal(result.outcome, "WAITING");
    if (result.outcome === "WAITING") assert.equal(result.reason, reason);
    assert.equal(executionFactoryCalls, 0);
  }
});

test("partial Worktree observations and bare MATCH markers cannot prove identity", async () => {
  for (const observation of [
    { taskId: TASK_ID },
    { status: "MATCH" },
  ]) {
    const reconciler = createReconciler({
      worktree: { get: () => observation },
    });
    const result = await reconciler.reconnect(reconnectRequest());
    assert.equal(result.outcome, "WAITING");
    if (result.outcome === "WAITING") assert.equal(result.reason, "WORKTREE_MISMATCH");
  }

  const incompleteIdentity = createReconciler({
    worktree: {
      get: () => {
        const record = worktreeRecord();
        delete (record as { binding?: unknown }).binding;
        return record;
      },
      cancel: () => worktreeRecord("CANCELED"),
    },
  });
  const incompleteIdentityResult = await incompleteIdentity.reconnect(reconnectRequest());
  assert.equal(incompleteIdentityResult.outcome, "WAITING");
  if (incompleteIdentityResult.outcome === "WAITING") {
    assert.equal(incompleteIdentityResult.reason, "WORKTREE_MISMATCH");
  }
});

test("malformed and partial Journal identity is never treated as an empty match", async () => {
  const malformed = createReconciler({
    operationJournal: {
      list: async () => [{ taskId: TASK_ID, status: "STARTED" }],
    },
  });
  const malformedResult = await malformed.reconnect(reconnectRequest());
  assert.equal(malformedResult.outcome, "WAITING");
  if (malformedResult.outcome === "WAITING") assert.equal(malformedResult.reason, "JOURNAL_INVALID");

  const mismatched = createReconciler({
    operationJournal: {
      list: async () => [journalRecord({ executionId: "execution-other" })],
    },
  });
  const mismatchedResult = await mismatched.reconnect(reconnectRequest());
  assert.equal(mismatchedResult.outcome, "WAITING");
  if (mismatchedResult.outcome === "WAITING") assert.equal(mismatchedResult.reason, "JOURNAL_MISMATCH");

  const throwing = createReconciler({
    operationJournal: {
      list: async () => {
        throw new Error("journal read failed");
      },
    },
  });
  const throwingResult = await throwing.reconnect(reconnectRequest());
  assert.equal(throwingResult.outcome, "WAITING");
  if (throwingResult.outcome === "WAITING") assert.equal(throwingResult.reason, "JOURNAL_INVALID");
});

test("ignores a valid terminal Journal record from an older Execution", async () => {
  const e2Checkpoint = createCheckpoint({
    ...CHECKPOINT_INPUT,
    executionId: NEW_EXECUTION_ID,
    sessionId: "session-reconnect-e2",
  }, () => 1_000);
  const reconciler = createReconciler({
    checkpointStore: { read: async () => e2Checkpoint },
    operationJournal: {
      list: async () => [journalRecord({
        executionId: OLD_EXECUTION_ID,
        sessionId: OLD_SESSION_ID,
        status: "SUCCEEDED",
      })],
    },
    createExecutionId: () => NEXT_EXECUTION_ID,
  });

  const result = await reconciler.reconnect(reconnectRequest({
    previousExecutionId: NEW_EXECUTION_ID,
    previousSessionId: "session-reconnect-e2",
  }));

  assert.equal(result.outcome, "RESUMED");
  if (result.outcome !== "RESUMED") return;
  assert.equal(result.previousExecutionId, NEW_EXECUTION_ID);
  assert.equal(result.executionId, NEXT_EXECUTION_ID);
  assert.equal(result.observations.journal, "EMPTY");
  assert.deepEqual(result.rerunCandidates.map(({ source }) => source), [
    "CHECKPOINT_PENDING",
    "CHECKPOINT_PENDING",
  ]);
  assert.equal(result.unconfirmedExternalOperations.length, 1);
});

test("unavailable, throwing, and malformed Remote observations wait before creating an Execution", async () => {
  const cases: ReadonlyArray<Readonly<{
    overrides: Record<string, unknown>;
    reason: "REMOTE_OBSERVATION_UNAVAILABLE" | "REMOTE_OPERATION_UNCONFIRMED";
  }>> = [
    {
      overrides: { remoteOperations: undefined },
      reason: "REMOTE_OBSERVATION_UNAVAILABLE",
    },
    {
      overrides: {
        remoteOperations: {
          observe: () => {
            throw new Error("remote observation unavailable");
          },
        },
      },
      reason: "REMOTE_OBSERVATION_UNAVAILABLE",
    },
    {
      overrides: {
        remoteOperations: {
          observe: () => ({ status: "MALFORMED" }),
        },
      },
      reason: "REMOTE_OPERATION_UNCONFIRMED",
    },
    {
      overrides: {
        remoteOperations: {
          observe: () => ({ status: "UNCONFIRMED" as const }),
        },
      },
      reason: "REMOTE_OPERATION_UNCONFIRMED",
    },
  ];

  for (const testCase of cases) {
    let executionFactoryCalls = 0;
    const reconciler = createReconciler({
      ...testCase.overrides,
      createExecutionId: () => {
        executionFactoryCalls += 1;
        return NEW_EXECUTION_ID;
      },
    });
    const result = await reconciler.reconnect(reconnectRequest());
    assert.equal(result.outcome, "WAITING");
    if (result.outcome === "WAITING") assert.equal(result.reason, testCase.reason);
    assert.equal(executionFactoryCalls, 0);
  }
});

test("canceled cleanup fences repeated reconnects and permits only explicit retry", async () => {
  let current = worktreeRecord();
  let stopSucceeds = false;
  let stopCalls = 0;
  let cancelCalls = 0;
  let sleepCalls = 0;
  let availableFailures = 1;
  const delays: number[] = [];
  const availability: string[] = [];
  const reconciler = createRunnerReconnectReconciler({
    transport: createTransport([NEW_SESSION_ID, SECOND_NEW_SESSION_ID, "session-reconnect-new-3"]),
    taskIngress: createTaskIngressPort(),
    checkpointStore: { read: async () => checkpoint() },
    cancelCleanup: {
      stopAndConfirm: () => {
        stopCalls += 1;
        return { stopped: stopSucceeds };
      },
      recordFailure: () => undefined,
    },
    worktree: {
      get: () => current,
      cancel: () => {
        cancelCalls += 1;
        current = worktreeRecord("CANCELED");
        return current;
      },
    },
    availability: {
      setAvailability: (status) => {
        availability.push(status);
        if (status === "AVAILABLE" && availableFailures > 0) {
          availableFailures -= 1;
          throw new Error("availability transition unavailable");
        }
      },
    },
    clock: {
      sleep: (delayMs) => {
        sleepCalls += 1;
        delays.push(delayMs);
      },
    },
  });

  const failed = await reconciler.reconnect(reconnectRequest({ canceled: true }));
  assert.equal(failed.outcome, "PAUSED");
  if (failed.outcome !== "PAUSED") return;
  assert.equal(failed.reason, CANCEL_CLEANUP_FAILED_REASON);
  assert.equal(failed.cleanup.attempts, CANCEL_CLEANUP_MAX_ATTEMPTS);
  assert.equal(failed.cleanup.manualRetryAllowed, true);
  assert.equal(failed.cleanup.availableTransitionAllowed, false);
  assert.equal(failed.cleanup.failure?.stage, "STOP");
  assert.equal(stopCalls, CANCEL_CLEANUP_MAX_ATTEMPTS);
  assert.equal(sleepCalls, CANCEL_CLEANUP_MAX_ATTEMPTS - 1);
  assert.deepEqual(delays, [
    CANCEL_CLEANUP_RETRY_INTERVAL_MS,
    CANCEL_CLEANUP_RETRY_INTERVAL_MS,
    CANCEL_CLEANUP_RETRY_INTERVAL_MS,
  ]);

  const repeated = await reconciler.reconnect(reconnectRequest({ canceled: true }));
  assert.equal(repeated.outcome, "PAUSED");
  if (repeated.outcome !== "PAUSED") return;
  assert.equal(repeated.reason, CANCEL_CLEANUP_FAILED_REASON);
  assert.equal(repeated.cleanup.attempts, CANCEL_CLEANUP_MAX_ATTEMPTS);
  assert.equal(stopCalls, CANCEL_CLEANUP_MAX_ATTEMPTS);
  assert.equal(sleepCalls, CANCEL_CLEANUP_MAX_ATTEMPTS - 1);
  assert.equal(cancelCalls, 0);
  assert.equal(availability.length, 2);

  stopSucceeds = true;
  const retried = await reconciler.retryCancelCleanup(TASK_ID);
  assert.equal(retried.outcome, "CANCELED");
  if (retried.outcome !== "CANCELED") return;
  assert.equal(retried.cleanup.state, "COMPLETED");
  assert.equal(retried.cleanup.availableTransitionAllowed, false);
  assert.equal(retried.discardTargetRecorded, true);
  assert.equal(cancelCalls, 1);

  const completedRepeat = await reconciler.reconnect(reconnectRequest({ canceled: true }));
  assert.equal(completedRepeat.outcome, "CANCELED");
  assert.equal(stopCalls, CANCEL_CLEANUP_MAX_ATTEMPTS + 1);
  assert.equal(cancelCalls, 1);

  assert.deepEqual(reconciler.confirmCancelCleanup(TASK_ID), {
    taskId: TASK_ID,
    confirmed: true,
    availableTransitionAllowed: true,
  });
  assert.equal(reconciler.receiptBlocked, true);
  assert.equal(reconciler.taskReceiptAllowed, false);
  assert.equal(reconciler.isTaskReceiptAllowed(), false);
  assert.throws(
    () => reconciler.assertTaskReceiptAllowed(),
    assertReconnectCode("RECONNECT_RECONCILE_AVAILABILITY_BLOCKED"),
  );
  await assert.rejects(
    () => reconciler.setAvailability("AVAILABLE"),
    assertReconnectCode("RECONNECT_RECONCILE_AVAILABILITY_FAILED"),
  );
  assert.equal(reconciler.receiptBlocked, true);
  assert.equal(reconciler.taskReceiptAllowed, false);
  assert.deepEqual(await reconciler.setAvailability("AVAILABLE"), {
    status: "AVAILABLE",
    taskReceiptAllowed: true,
  });
  assert.equal(reconciler.receiptBlocked, false);
});

test("availability failures return a paused cleanup failure and never report success", async () => {
  let stopCalls = 0;
  const reconciler = createReconciler({
    availability: {
      setAvailability: () => {
        throw new Error("availability unavailable");
      },
    },
    cancelCleanup: {
      stopAndConfirm: () => {
        stopCalls += 1;
        return { stopped: true };
      },
    },
  });
  const result = await reconciler.reconnect(reconnectRequest({ canceled: true }));
  assert.equal(result.outcome, "PAUSED");
  if (result.outcome !== "PAUSED") return;
  assert.equal(result.cleanup.failure?.stage, "AVAILABILITY_PAUSE");
  assert.equal(result.cleanup.attempts, 0);
  assert.equal(stopCalls, 0);
  await assert.rejects(
    () => reconciler.setAvailability("PAUSED"),
    assertReconnectCode("RECONNECT_RECONCILE_AVAILABILITY_FAILED"),
  );
});

test("sleep failure stops before the next attempt instead of skipping the fixed interval", async () => {
  let stopCalls = 0;
  const delays: number[] = [];
  const reconciler = createReconciler({
    cancelCleanup: {
      stopAndConfirm: () => {
        stopCalls += 1;
        return { stopped: false };
      },
    },
    availability: {
      setAvailability: () => undefined,
    },
    clock: {
      sleep: (delayMs: number) => {
        delays.push(delayMs);
        throw new Error("clock unavailable");
      },
    },
  });
  const result = await reconciler.reconnect(reconnectRequest({ canceled: true }));
  assert.equal(result.outcome, "PAUSED");
  if (result.outcome !== "PAUSED") return;
  assert.equal(result.cleanup.attempts, 1);
  assert.equal(result.cleanup.failure?.stage, "RETRY_INTERVAL");
  assert.equal(stopCalls, 1);
  assert.deepEqual(delays, [CANCEL_CLEANUP_RETRY_INTERVAL_MS]);
});

test("unknown Checkpoint Git state never creates an Execution", async () => {
  let executionFactoryCalls = 0;
  const unknownCheckpoint = createCheckpoint({
    ...CHECKPOINT_INPUT,
    gitState: {
      baseCommit: "UNKNOWN",
      branch: "UNKNOWN",
      worktree: "UNKNOWN",
      status: "UNKNOWN" as const,
    },
  }, () => 1_000);
  const reconciler = createRunnerReconnectReconciler({
    transport: createTransport(),
    taskIngress: createTaskIngressPort(),
    checkpointStore: { read: async () => unknownCheckpoint },
    createExecutionId: () => {
      executionFactoryCalls += 1;
      return NEW_EXECUTION_ID;
    },
  });
  const result = await reconciler.reconnect(reconnectRequest());
  assert.equal(result.outcome, "WAITING");
  if (result.outcome === "WAITING") {
    assert.equal(result.reason, "CHECKPOINT_GIT_STATE_UNKNOWN");
    assert.deepEqual(result.recoverySteps?.map(({ code }) => code), [
      "KEEP_RUNNER_PAUSED",
      "VERIFY_LOCAL_GIT_AND_WORKTREE",
      "RETRY_RECONNECT_AFTER_VERIFICATION",
    ]);
    assert.ok(result.recoverySteps !== undefined);
    assert.equal(result.recoverySteps.length, 3);
    assert.ok(Object.isFrozen(result.recoverySteps));
    assert.ok(result.recoverySteps.every(({ label }) => label.length > 0));
  }
  assert.equal(executionFactoryCalls, 0);
});

test("corrupt Checkpoint results expose finite safe recovery steps", async () => {
  for (const [checkpointStore, reason] of [
    [
      {
        read: async () => ({ ...checkpoint(), summary: "tampered" }),
      },
      "CHECKPOINT_CHECKSUM_MISMATCH",
    ],
    [
      {
        read: async () => {
          throw new CheckpointError("CHECKPOINT_STORAGE_INVALID");
        },
      },
      "CHECKPOINT_INVALID",
    ],
  ] as const) {
    let executionFactoryCalls = 0;
    const reconciler = createReconciler({
      checkpointStore,
      createExecutionId: () => {
        executionFactoryCalls += 1;
        return NEW_EXECUTION_ID;
      },
    });
    const result = await reconciler.reconnect(reconnectRequest());
    assert.equal(result.outcome, "WAITING");
    if (result.outcome !== "WAITING") continue;
    assert.equal(result.reason, reason);
    assert.deepEqual(result.recoverySteps?.map(({ code }) => code), [
      "KEEP_RUNNER_PAUSED",
      "RESTORE_LAST_KNOWN_GOOD_CHECKPOINT",
      "VERIFY_CHECKPOINT_INTEGRITY",
      "RETRY_RECONNECT_AFTER_VERIFICATION",
    ]);
    assert.ok(result.recoverySteps !== undefined);
    assert.equal(result.recoverySteps.length, 4);
    assert.ok(Object.isFrozen(result.recoverySteps));
    assert.ok(result.recoverySteps.every(({ label }) => label.length > 0));
    assert.equal(result.taskReceiptAllowed, false);
    assert.equal(executionFactoryCalls, 0);
  }
});
