import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import { CheckpointStore } from "@/src/local-runner/checkpoint.js";
import { OperationJournal } from "@/src/local-runner/operation-journal.js";
import {
  RunnerReconnectReconcileError,
  createRunnerReconnectReconciler,
} from "@/src/local-runner/reconnect-reconcile.js";

const RUNNER_ID = "runner-reconnect-integration";
const TASK_ID = "task-reconnect-integration";
const OLD_SESSION_ID = "session-reconnect-integration-old";
const NEW_SESSION_ID = "session-reconnect-integration-new";
const OLD_EXECUTION_ID = "execution-reconnect-integration-old";
const NEW_EXECUTION_ID = "execution-reconnect-integration-new";
const E2_SESSION_ID = "session-reconnect-integration-e2";
const E2_EXECUTION_ID = "execution-reconnect-integration-e2";

function createCheckpointInput(gitState = {
  baseCommit: "base-reconnect-integration",
  branch: "task/reconnect-integration",
  worktree: "/runner/worktrees/reconnect-integration",
  status: "DIRTY" as const,
}) {
  return {
    taskId: TASK_ID,
    executionId: OLD_EXECUTION_ID,
    runnerId: RUNNER_ID,
    sessionId: OLD_SESSION_ID,
    restoreGeneration: 8,
    internalPhase: "RUNNING",
    taskContract: { kind: "IMPLEMENTATION", command: "npm" },
    evidence: [{ kind: "COMMAND", reference: "integration-evidence" }],
    gitState,
    commands: {
      completed: [],
      pending: [{ commandId: "command-integration-pending", kind: "COMMAND" }],
      unconfirmedExternal: [],
    },
    summary: "Integration checkpoint for a reconnecting Runner.",
    decisions: { resume: "reconcile-first" },
    nextAction: "Observe local state before resuming.",
  };
}

function session(sessionId: string, restoreGeneration = 8) {
  return Object.freeze({
    runnerId: RUNNER_ID,
    sessionId,
    protocol: "https" as const,
    schemaVersion: 1,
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
    schemaVersion: 1,
    restoreGeneration: sessionValue.restoreGeneration,
  });
}

function createTransport() {
  let current = session(OLD_SESSION_ID);
  let networkAvailable = false;
  return {
    transport: {
      runnerId: RUNNER_ID,
      get currentSession() {
        return current;
      },
      async connect() {
        if (!networkAvailable) throw new Error("network unavailable");
        current = session(NEW_SESSION_ID);
        return connected(current);
      },
    },
    restoreNetwork() {
      networkAvailable = true;
    },
  };
}

function worktreeRecord() {
  return {
    taskId: TASK_ID,
    binding: {
      projectId: "project-reconnect-integration",
      repositoryId: "repository-reconnect-integration",
      runnerId: RUNNER_ID,
      ownerUserId: "owner-reconnect-integration",
      normalizedRemote: "https://example.invalid/repository.git",
      baseBranch: "main",
    },
    projectId: "project-reconnect-integration",
    repositoryId: "repository-reconnect-integration",
    runnerId: RUNNER_ID,
    ownerUserId: "owner-reconnect-integration",
    normalizedRemote: "https://example.invalid/repository.git",
    baseBranch: "main",
    worktreeId: "worktree-reconnect-integration",
    branchName: "task/reconnect-integration",
    worktreeRoot: "/runner/worktrees",
    worktreePath: "/runner/worktrees/reconnect-integration",
    baseCommit: "base-reconnect-integration",
    status: "ACTIVE" as const,
    discardStatus: "NOT_TARGETED" as const,
    discardTarget: null,
    automaticDeletion: false as const,
    reuseCount: 0,
  };
}

function createTaskIngressPort() {
  let allowed = true;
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

function assertReconnectError(code: string) {
  return (error: unknown): boolean => {
    assert.ok(error instanceof RunnerReconnectReconcileError);
    assert.equal(error.code, code);
    return true;
  };
}

test("network cut recovers the persisted Checkpoint into the same Runner and new Session/Execution", async () => {
  const root = await mkdtemp(join(tmpdir(), "awop-reconnect-integration-"));
  try {
    const checkpointStore = new CheckpointStore({
      filePath: join(root, "checkpoint.json"),
      now: () => 2_000,
    });
    await checkpointStore.save(createCheckpointInput());
    const journal = new OperationJournal({
      filePath: join(root, "operation-journal.json"),
      now: () => 2_000,
    });
    const network = createTransport();
    const taskIngress = createTaskIngressPort();
    const reconciler = createRunnerReconnectReconciler({
      transport: network.transport,
      taskIngress,
      checkpointStore,
      operationJournal: journal,
      executionStopper: {
        stopAndConfirm: () => ({ stopped: true }),
      },
      worktree: {
        get: () => worktreeRecord(),
        cancel: () => worktreeRecord(),
      },
      localGit: {
        observe: () => createCheckpointInput().gitState,
      },
      createExecutionId: () => NEW_EXECUTION_ID,
    });

    await assert.rejects(
      () => reconciler.reconnect({
        taskId: TASK_ID,
        previousSessionId: OLD_SESSION_ID,
        previousExecutionId: OLD_EXECUTION_ID,
        restoreGeneration: 8,
      }),
      assertReconnectError("RECONNECT_RECONCILE_TRANSPORT_FAILED"),
    );
    assert.equal(taskIngress.isTaskReceiptAllowed(), false);
    assert.equal(reconciler.receiptBlocked, true);
    assert.equal(reconciler.taskReceiptAllowed, false);

    network.restoreNetwork();
    const resumed = await reconciler.reconnect({
      taskId: TASK_ID,
      previousSessionId: OLD_SESSION_ID,
      previousExecutionId: OLD_EXECUTION_ID,
      restoreGeneration: 8,
    });

    assert.equal(resumed.outcome, "RESUMED");
    if (resumed.outcome !== "RESUMED") return;
    assert.equal(resumed.runnerId, RUNNER_ID);
    assert.equal(resumed.sessionId, NEW_SESSION_ID);
    assert.equal(resumed.executionId, NEW_EXECUTION_ID);
    assert.equal(resumed.observations.checkpoint, "VALID");
    assert.equal(resumed.observations.worktree, "MATCH");
    assert.equal(resumed.observations.localGit, "MATCH");
    assert.equal(resumed.observations.journal, "EMPTY");
    assert.equal(resumed.observations.oldExecution, "STOPPED");
    assert.deepEqual(resumed.unconfirmedExternalOperations, []);
    assert.equal(taskIngress.isTaskReceiptAllowed(), true);
    assert.equal(reconciler.receiptBlocked, false);
    assert.equal(reconciler.taskReceiptAllowed, true);

    assert.throws(
      () => reconciler.acceptResult({
        taskId: TASK_ID,
        executionId: OLD_EXECUTION_ID,
        sessionId: OLD_SESSION_ID,
        restoreGeneration: 8,
      }),
      assertReconnectError("RECONNECT_RECONCILE_STALE_RESULT"),
    );
    assert.equal(
      reconciler.acceptResult({
        taskId: TASK_ID,
        executionId: NEW_EXECUTION_ID,
        sessionId: NEW_SESSION_ID,
        restoreGeneration: 8,
      }).outcome,
      "ACCEPTED",
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("ignores terminal E1 Journal history for E2 and keeps an unconfirmed Remote WAITING", async () => {
  const root = await mkdtemp(join(tmpdir(), "awop-reconnect-journal-history-"));
  try {
    const checkpointStore = new CheckpointStore({
      filePath: join(root, "checkpoint.json"),
      now: () => 2_000,
    });
    await checkpointStore.save({
      ...createCheckpointInput(),
      executionId: E2_EXECUTION_ID,
      sessionId: E2_SESSION_ID,
      commands: {
        completed: [],
        pending: [],
        unconfirmedExternal: [
          { operationId: "operation-reconnect-integration-remote", kind: "GIT_EXTERNAL" },
        ],
      },
    });
    const journal = new OperationJournal({
      filePath: join(root, "operation-journal.json"),
      now: () => 2_000,
    });
    await journal.receiveOperation({
      operationId: "operation-reconnect-integration-e1",
      payloadDigest: `sha256:${"a".repeat(64)}`,
      taskId: TASK_ID,
      executionId: OLD_EXECUTION_ID,
      sessionId: OLD_SESSION_ID,
      restoreGeneration: 8,
      status: "RECEIVED",
      operationKind: "COMMAND",
      intent: { command: "git", args: ["status"] },
      preState: { phase: "RUNNING" },
    }, {
      executionId: OLD_EXECUTION_ID,
      sessionId: OLD_SESSION_ID,
      restoreGeneration: 8,
    });
    await journal.recordResult("operation-reconnect-integration-e1", {
      status: "SUCCEEDED",
      result: { status: "COMPLETED" },
      postState: { phase: "COMPLETED" },
      notificationStatus: "NOTIFIED",
    });

    const network = createTransport();
    network.restoreNetwork();
    const taskIngress = createTaskIngressPort();
    const availability: string[] = [];
    let remoteStatus: "OBSERVED" | "UNCONFIRMED" = "UNCONFIRMED";
    let remoteCalls = 0;
    let executionFactoryCalls = 0;
    const reconciler = createRunnerReconnectReconciler({
      transport: network.transport,
      taskIngress,
      checkpointStore,
      operationJournal: journal,
      availability: {
        setAvailability: (status) => {
          availability.push(status);
        },
      },
      executionStopper: {
        stopAndConfirm: () => ({ stopped: true }),
      },
      worktree: {
        get: () => worktreeRecord(),
        cancel: () => worktreeRecord(),
      },
      localGit: {
        observe: () => createCheckpointInput().gitState,
      },
      remoteOperations: {
        observe: ({ operations }) => {
          remoteCalls += 1;
          assert.equal(operations.length, 1);
          return { status: remoteStatus };
        },
      },
      createExecutionId: () => {
        executionFactoryCalls += 1;
        return NEW_EXECUTION_ID;
      },
    });
    const request = {
      taskId: TASK_ID,
      previousSessionId: E2_SESSION_ID,
      previousExecutionId: E2_EXECUTION_ID,
      restoreGeneration: 8,
    };

    const unconfirmed = await reconciler.reconnect(request);
    assert.equal(unconfirmed.outcome, "WAITING");
    if (unconfirmed.outcome === "WAITING") {
      assert.equal(unconfirmed.reason, "REMOTE_OPERATION_UNCONFIRMED");
      assert.equal(unconfirmed.taskReceiptAllowed, false);
    }
    assert.equal(taskIngress.isTaskReceiptAllowed(), false);
    assert.equal(reconciler.receiptBlocked, true);
    assert.equal(reconciler.taskReceiptAllowed, false);
    assert.equal(remoteCalls, 1);
    assert.equal(executionFactoryCalls, 0);
    await assert.rejects(
      () => reconciler.setAvailability("AVAILABLE"),
      assertReconnectError("RECONNECT_RECONCILE_AVAILABILITY_BLOCKED"),
    );
    assert.deepEqual(availability, []);
    assert.equal(taskIngress.isTaskReceiptAllowed(), false);

    remoteStatus = "OBSERVED";
    const resumed = await reconciler.reconcile(request);
    assert.equal(resumed.outcome, "RESUMED");
    if (resumed.outcome !== "RESUMED") return;
    assert.equal(resumed.observations.journal, "EMPTY");
    assert.equal(resumed.executionId, NEW_EXECUTION_ID);
    assert.equal(executionFactoryCalls, 1);
    assert.equal(taskIngress.isTaskReceiptAllowed(), true);
    assert.equal(reconciler.receiptBlocked, false);
    assert.equal(reconciler.taskReceiptAllowed, true);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("a persisted Checkpoint with unknown Git state remains WAITING after reconnect", async () => {
  const root = await mkdtemp(join(tmpdir(), "awop-reconnect-unknown-git-"));
  try {
    const checkpointStore = new CheckpointStore({
      filePath: join(root, "checkpoint.json"),
      now: () => 2_000,
    });
    await checkpointStore.save(createCheckpointInput({
      baseCommit: "UNKNOWN",
      branch: "UNKNOWN",
      worktree: "UNKNOWN",
      status: "UNKNOWN",
    }));
    const network = createTransport();
    network.restoreNetwork();
    const taskIngress = createTaskIngressPort();
    let executionCreated = false;
    const reconciler = createRunnerReconnectReconciler({
      transport: network.transport,
      taskIngress,
      checkpointStore,
      worktree: {
        get: () => worktreeRecord(),
        cancel: () => worktreeRecord(),
      },
      createExecutionId: () => {
        executionCreated = true;
        return NEW_EXECUTION_ID;
      },
    });
    const result = await reconciler.reconnect({ taskId: TASK_ID });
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
    }
    assert.equal(executionCreated, false);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("a corrupt persisted Checkpoint exposes finite safe recovery steps", async () => {
  const root = await mkdtemp(join(tmpdir(), "awop-reconnect-corrupt-checkpoint-"));
  try {
    const checkpointPath = join(root, "checkpoint.json");
    const checkpointStore = new CheckpointStore({
      filePath: checkpointPath,
      now: () => 2_000,
    });
    await checkpointStore.save(createCheckpointInput());
    const persisted = JSON.parse(await readFile(checkpointPath, "utf8")) as Record<string, unknown>;
    persisted.summary = "tampered";
    await writeFile(checkpointPath, JSON.stringify(persisted), "utf8");

    const network = createTransport();
    network.restoreNetwork();
    const taskIngress = createTaskIngressPort();
    let executionCreated = false;
    const reconciler = createRunnerReconnectReconciler({
      transport: network.transport,
      taskIngress,
      checkpointStore,
      createExecutionId: () => {
        executionCreated = true;
        return NEW_EXECUTION_ID;
      },
    });
    const result = await reconciler.reconnect({ taskId: TASK_ID });
    assert.equal(result.outcome, "WAITING");
    if (result.outcome === "WAITING") {
      assert.equal(result.reason, "CHECKPOINT_CHECKSUM_MISMATCH");
      assert.deepEqual(result.recoverySteps?.map(({ code }) => code), [
        "KEEP_RUNNER_PAUSED",
        "RESTORE_LAST_KNOWN_GOOD_CHECKPOINT",
        "VERIFY_CHECKPOINT_INTEGRITY",
        "RETRY_RECONNECT_AFTER_VERIFICATION",
      ]);
      assert.ok(result.recoverySteps !== undefined);
      assert.equal(result.recoverySteps.length, 4);
      assert.ok(Object.isFrozen(result.recoverySteps));
      assert.equal(result.taskReceiptAllowed, false);
    }
    assert.equal(executionCreated, false);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("a persisted canceled Task remains paused and fences repeated reconciliation", async () => {
  const root = await mkdtemp(join(tmpdir(), "awop-reconnect-canceled-integration-"));
  try {
    const checkpointStore = new CheckpointStore({
      filePath: join(root, "checkpoint.json"),
      now: () => 2_000,
    });
    await checkpointStore.save(createCheckpointInput());
    const network = createTransport();
    network.restoreNetwork();
    const taskIngress = createTaskIngressPort();
    let worktree = worktreeRecord();
    let stopCalls = 0;
    let sleepCalls = 0;
    const reconciler = createRunnerReconnectReconciler({
      transport: network.transport,
      taskIngress,
      checkpointStore,
      worktree: {
        get: () => worktree,
        cancel: () => {
          worktree = {
            ...worktree,
            status: "CANCELED" as const,
            discardStatus: "DISCARD_PENDING" as const,
            discardTarget: {
              taskId: TASK_ID,
              worktreeId: worktree.worktreeId,
              branchName: worktree.branchName,
              worktreePath: worktree.worktreePath,
            },
          };
          return worktree;
        },
      },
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
        sleep: () => {
          sleepCalls += 1;
        },
      },
    });

    const failed = await reconciler.reconnect({
      taskId: TASK_ID,
      previousSessionId: OLD_SESSION_ID,
      previousExecutionId: OLD_EXECUTION_ID,
      restoreGeneration: 8,
      canceled: true,
    });
    assert.equal(failed.outcome, "PAUSED");
    if (failed.outcome !== "PAUSED") return;
    assert.equal(failed.reason, "CANCEL_CLEANUP_FAILED");
    assert.equal(failed.cleanup.attempts, 4);
    assert.equal(stopCalls, 4);
    assert.equal(sleepCalls, 3);

    const repeated = await reconciler.reconcile({
      taskId: TASK_ID,
      previousSessionId: OLD_SESSION_ID,
      previousExecutionId: OLD_EXECUTION_ID,
      restoreGeneration: 8,
      canceled: true,
    });
    assert.equal(repeated.outcome, "PAUSED");
    if (repeated.outcome !== "PAUSED") return;
    assert.equal(repeated.reason, "CANCEL_CLEANUP_FAILED");
    assert.equal(repeated.cleanup.attempts, 4);
    assert.equal(stopCalls, 4);
    assert.equal(sleepCalls, 3);
    assert.throws(
      () => reconciler.acceptResult({
        taskId: TASK_ID,
        executionId: OLD_EXECUTION_ID,
        sessionId: OLD_SESSION_ID,
        restoreGeneration: 8,
      }),
      assertReconnectError("RECONNECT_RECONCILE_CANCELED_TASK"),
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
