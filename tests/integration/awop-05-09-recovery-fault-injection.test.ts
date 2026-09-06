import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import {
  CheckpointError,
  CheckpointStore,
  createCheckpoint,
  type CheckpointFileSystem,
} from "@/src/local-runner/checkpoint.js";
import {
  RunnerHeartbeatLease,
  type RunnerHeartbeatLeaseClock,
  type RunnerHeartbeatLeaseTimer,
} from "@/src/local-runner/heartbeat-lease.js";
import {
  CANCEL_CLEANUP_FAILED_REASON,
  CANCEL_CLEANUP_MAX_ATTEMPTS,
  CANCEL_CLEANUP_RETRY_INTERVAL_MS,
  RunnerReconnectReconcileError,
  createRunnerReconnectReconciler,
} from "@/src/local-runner/reconnect-reconcile.js";
import {
  isProcessGroupAlive,
  startProcessGroup,
  stopProcessGroup,
  waitForProcessGroupExit,
} from "@/src/local-runner/process-group.js";
import { OperationJournal } from "@/src/local-runner/operation-journal.js";

const RUNNER_ID = "runner-recovery-fault-injection";
const TASK_ID = "task-recovery-fault-injection";
const OLD_SESSION_ID = "session-recovery-fault-injection-old";
const NEW_SESSION_ID = "session-recovery-fault-injection-new";
const OLD_EXECUTION_ID = "execution-recovery-fault-injection-old";
const NEW_EXECUTION_ID = "execution-recovery-fault-injection-new";
const RESTORE_GENERATION = 11;

function checkpointInput(overrides: Record<string, unknown> = {}) {
  return {
    taskId: TASK_ID,
    executionId: OLD_EXECUTION_ID,
    runnerId: RUNNER_ID,
    sessionId: OLD_SESSION_ID,
    restoreGeneration: RESTORE_GENERATION,
    internalPhase: "RUNNING",
    taskContract: { kind: "IMPLEMENTATION", command: "npm" },
    evidence: [{ kind: "COMMAND", reference: "recovery-fault-evidence" }],
    gitState: {
      baseCommit: "base-recovery-fault",
      branch: "task/recovery-fault",
      worktree: "/runner/worktrees/recovery-fault",
      status: "DIRTY" as const,
    },
    commands: {
      completed: [],
      pending: [],
      unconfirmedExternal: [],
    },
    summary: "Recovery checkpoint for fault injection.",
    decisions: { resume: "reconcile-first" },
    nextAction: "Reconcile local state before resuming.",
    ...overrides,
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

function session(sessionId: string, restoreGeneration = RESTORE_GENERATION) {
  return Object.freeze({
    runnerId: RUNNER_ID,
    sessionId,
    protocol: "https" as const,
    schemaVersion: 1,
    restoreGeneration,
  });
}

class RecoveryTransport {
  readonly runnerId = RUNNER_ID;
  currentSession = session(OLD_SESSION_ID);
  readonly heartbeatSessionIds: string[] = [];
  readonly leaseSessionIds: string[] = [];

  async connect(): Promise<unknown> {
    this.currentSession = session(NEW_SESSION_ID);
    return { outcome: "CONNECTED", session: this.currentSession };
  }

  sendHeartbeat(expectedSessionId?: unknown): Promise<unknown> {
    assert.equal(expectedSessionId, this.currentSession.sessionId);
    this.heartbeatSessionIds.push(this.currentSession.sessionId);
    return Promise.resolve({ status: "SENT" });
  }

  sendLease(
    _input: unknown,
    expectedSessionId?: unknown,
  ): Promise<unknown> {
    assert.equal(expectedSessionId, this.currentSession.sessionId);
    this.leaseSessionIds.push(this.currentSession.sessionId);
    return Promise.resolve({ status: "SENT" });
  }
}

class FaultCheckpointFileSystem implements CheckpointFileSystem {
  readonly files = new Map<string, string>();
  fault: "DISK_FULL" | "PARTIAL_WRITE" | "RENAME_FAILED" | null = null;

  async readFile(path: string): Promise<string> {
    const data = this.files.get(path);
    if (data === undefined) {
      throw Object.assign(new Error("checkpoint missing"), { code: "ENOENT" });
    }
    return data;
  }

  async writeFile(
    path: string,
    data: string,
    options: Readonly<{ encoding: "utf8"; flag: "wx"; mode: number }>,
  ): Promise<void> {
    assert.deepEqual(options, { encoding: "utf8", flag: "wx", mode: 0o600 });
    const fault = this.fault;
    if (fault === "DISK_FULL") {
      this.fault = null;
      throw new Error("simulated disk full");
    }
    if (fault === "PARTIAL_WRITE") {
      this.files.set(path, data.slice(0, Math.max(1, Math.floor(data.length / 2))));
      throw new Error("simulated partial checkpoint write");
    }
    this.files.set(path, data);
  }

  async mkdir(
    _path: string,
    _options: Readonly<{ recursive: true }>,
  ): Promise<void> {
    void _path;
    void _options;
  }

  async rename(oldPath: string, newPath: string): Promise<void> {
    if (this.fault === "RENAME_FAILED") {
      this.fault = null;
      throw new Error("simulated checkpoint rename failure");
    }
    const data = this.files.get(oldPath);
    if (data === undefined) throw new Error("temporary checkpoint missing");
    this.files.set(newPath, data);
    this.files.delete(oldPath);
  }

  async unlink(path: string): Promise<void> {
    this.files.delete(path);
  }

  temporaryFiles(): readonly string[] {
    return [...this.files.keys()].filter((path) => path !== "checkpoint.json");
  }
}

class RecoveryClock implements RunnerHeartbeatLeaseClock {
  nowValue = 0;
  readonly sleepCalls: number[] = [];
  #nextTimerId = 1;
  readonly #timers = new Map<number, { dueAt: number; callback: () => void }>();

  now(): number {
    return this.nowValue;
  }

  setTimeout(
    callback: () => void,
    delayMs: number,
  ): RunnerHeartbeatLeaseTimer {
    const id = this.#nextTimerId++;
    this.#timers.set(id, { dueAt: this.nowValue + delayMs, callback });
    return id;
  }

  clearTimeout(timer: RunnerHeartbeatLeaseTimer): void {
    if (typeof timer === "number") this.#timers.delete(timer);
  }

  sleep(delayMs: number): void {
    this.sleepCalls.push(delayMs);
  }

  advance(milliseconds: number): void {
    this.nowValue += milliseconds;
    while (true) {
      const next = [...this.#timers.entries()]
        .filter(([, timer]) => timer.dueAt <= this.nowValue)
        .sort((left, right) => left[1].dueAt - right[1].dueAt)[0];
      if (next === undefined) return;
      this.#timers.delete(next[0]);
      next[1].callback();
    }
  }
}

function worktreeRecord(status: "ACTIVE" | "CANCELED" = "ACTIVE") {
  const canceled = status === "CANCELED";
  return {
    taskId: TASK_ID,
    binding: {
      projectId: "project-recovery-fault",
      repositoryId: "repository-recovery-fault",
      runnerId: RUNNER_ID,
      ownerUserId: "owner-recovery-fault",
      normalizedRemote: "https://example.invalid/recovery.git",
      baseBranch: "main",
    },
    projectId: "project-recovery-fault",
    repositoryId: "repository-recovery-fault",
    runnerId: RUNNER_ID,
    ownerUserId: "owner-recovery-fault",
    normalizedRemote: "https://example.invalid/recovery.git",
    baseBranch: "main",
    worktreeId: "worktree-recovery-fault",
    branchName: "task/recovery-fault",
    worktreeRoot: "/runner/worktrees",
    worktreePath: "/runner/worktrees/recovery-fault",
    baseCommit: "base-recovery-fault",
    status,
    discardStatus: canceled ? "DISCARD_PENDING" as const : "NOT_TARGETED" as const,
    discardTarget: canceled
      ? {
          taskId: TASK_ID,
          worktreeId: "worktree-recovery-fault",
          branchName: "task/recovery-fault",
          worktreePath: "/runner/worktrees/recovery-fault",
        }
      : null,
    automaticDeletion: false as const,
    reuseCount: 0,
  };
}

function assertReconnectError(code: string) {
  return (error: unknown): boolean => {
    assert.ok(error instanceof RunnerReconnectReconcileError);
    assert.equal(error.code, code);
    return true;
  };
}

async function waitForRunnerReady(
  child: ReturnType<typeof startProcessGroup>,
): Promise<void> {
  const output = child.stdout;
  assert.ok(output);
  output.setEncoding("utf8");
  await new Promise<void>((resolve, reject) => {
    let buffer = "";
    const timer = setTimeout(() => {
      cleanup();
      reject(new Error("runner readiness timeout"));
    }, 2_000);
    const cleanup = () => {
      clearTimeout(timer);
      output.removeListener("data", onData);
      child.removeListener("error", onError);
      child.removeListener("exit", onExit);
    };
    const onData = (chunk: string | Buffer) => {
      buffer += chunk.toString();
      if (buffer.includes("AWOP_RUNNER_READY")) {
        cleanup();
        resolve();
      }
    };
    const onError = () => {
      cleanup();
      reject(new Error("runner readiness channel failed"));
    };
    const onExit = () => {
      cleanup();
      reject(new Error("runner exited before readiness"));
    };
    output.on("data", onData);
    child.once("error", onError);
    child.once("exit", onExit);
  });
}

test("partial-write and disk-full faults preserve the last complete Checkpoint", async () => {
  const fileSystem = new FaultCheckpointFileSystem();
  const store = new CheckpointStore({
    filePath: "checkpoint.json",
    fileSystem,
    now: () => 1_000,
  });
  const first = await store.save(checkpointInput());
  const persistedBeforeFault = fileSystem.files.get("checkpoint.json");
  assert.ok(persistedBeforeFault);

  for (const fault of ["PARTIAL_WRITE", "DISK_FULL", "RENAME_FAILED"] as const) {
    fileSystem.fault = fault;
    await assert.rejects(
      () => store.save(checkpointInput({ summary: `fault: ${fault}` })),
      (error: unknown) =>
        error instanceof CheckpointError && error.code === "CHECKPOINT_WRITE_FAILED",
    );
    assert.equal(fileSystem.files.get("checkpoint.json"), persistedBeforeFault);
    assert.deepEqual(fileSystem.temporaryFiles(), []);
    assert.deepEqual(await store.read(), first);
  }
});

test("corrupt Checkpoint, unknown Git, and lost notification remain WAITING or candidates", async () => {
  const root = await mkdtemp(join(tmpdir(), "awop-recovery-fault-checkpoint-"));
  try {
    const checkpointPath = join(root, "checkpoint.json");
    const checkpointStore = new CheckpointStore({
      filePath: checkpointPath,
      now: () => 2_000,
    });
    await checkpointStore.save(checkpointInput());
    const persisted = JSON.parse(await readFile(checkpointPath, "utf8")) as Record<string, unknown>;
    persisted.summary = "tampered without a new checksum";
    await writeFile(checkpointPath, JSON.stringify(persisted), "utf8");

    const corruptTransport = new RecoveryTransport();
    const corruptTaskIngress = createTaskIngressPort();
    const corruptReconciler = createRunnerReconnectReconciler({
      transport: corruptTransport,
      taskIngress: corruptTaskIngress,
      checkpointStore,
      createExecutionId: () => {
        throw new Error("must not create an Execution from corrupt state");
      },
    });
    const corrupt = await corruptReconciler.reconnect({ taskId: TASK_ID });
    assert.equal(corrupt.outcome, "WAITING");
    if (corrupt.outcome === "WAITING") {
      assert.equal(corrupt.reason, "CHECKPOINT_CHECKSUM_MISMATCH");
      assert.deepEqual(corrupt.recoverySteps?.map(({ code }) => code), [
        "KEEP_RUNNER_PAUSED",
        "RESTORE_LAST_KNOWN_GOOD_CHECKPOINT",
        "VERIFY_CHECKPOINT_INTEGRITY",
        "RETRY_RECONNECT_AFTER_VERIFICATION",
      ]);
      assert.ok(corrupt.recoverySteps !== undefined);
      assert.equal(corrupt.recoverySteps.length, 4);
      assert.ok(Object.isFrozen(corrupt.recoverySteps));
      assert.equal(corrupt.taskReceiptAllowed, false);
    }
    assert.equal(corruptTaskIngress.isTaskReceiptAllowed(), false);
    assert.equal(corruptReconciler.receiptBlocked, true);
    assert.equal(corruptReconciler.taskReceiptAllowed, false);

    const unknownGitStore = new CheckpointStore({
      filePath: join(root, "unknown-git-checkpoint.json"),
      now: () => 2_000,
    });
    await unknownGitStore.save(checkpointInput({
      gitState: {
        baseCommit: "UNKNOWN",
        branch: "UNKNOWN",
        worktree: "UNKNOWN",
        status: "UNKNOWN",
      },
    }));
    let executionCreated = false;
    const unknownGitTransport = new RecoveryTransport();
    const unknownGitTaskIngress = createTaskIngressPort();
    const unknownGitReconciler = createRunnerReconnectReconciler({
      transport: unknownGitTransport,
      taskIngress: unknownGitTaskIngress,
      checkpointStore: unknownGitStore,
      createExecutionId: () => {
        executionCreated = true;
        return NEW_EXECUTION_ID;
      },
    });
    const unknownGit = await unknownGitReconciler.reconnect({ taskId: TASK_ID });
    assert.deepEqual(unknownGit, {
      outcome: "WAITING",
      state: "WAITING",
      reason: "CHECKPOINT_GIT_STATE_UNKNOWN",
      reasonCode: "CHECKPOINT_GIT_STATE_UNKNOWN",
      recoverySteps: [
        {
          code: "KEEP_RUNNER_PAUSED",
          label: "Keep the Runner PAUSED and do not resume the Task.",
        },
        {
          code: "VERIFY_LOCAL_GIT_AND_WORKTREE",
          label: "Verify the local Git state and Task Worktree with the Owner.",
        },
        {
          code: "RETRY_RECONNECT_AFTER_VERIFICATION",
          label: "Retry reconnect only after the local state is confirmed.",
        },
      ],
      runnerId: RUNNER_ID,
      sessionId: NEW_SESSION_ID,
      previousSessionId: OLD_SESSION_ID,
      taskId: TASK_ID,
      restoreGeneration: RESTORE_GENERATION,
      taskReceiptAllowed: false,
    });
    assert.equal(executionCreated, false);
    assert.equal(unknownGitTaskIngress.isTaskReceiptAllowed(), false);
    assert.equal(unknownGitReconciler.receiptBlocked, true);
    assert.equal(unknownGitReconciler.taskReceiptAllowed, false);

    const journal = new OperationJournal({
      filePath: join(root, "operation-journal.json"),
      now: () => 2_000,
    });
    await journal.receiveOperation({
      operationId: "operation-recovery-fault-notification",
      payloadDigest: `sha256:${"a".repeat(64)}`,
      taskId: TASK_ID,
      executionId: OLD_EXECUTION_ID,
      sessionId: OLD_SESSION_ID,
      restoreGeneration: RESTORE_GENERATION,
      status: "RECEIVED",
      operationKind: "COMMAND",
      intent: { command: "npm", arguments: ["test"] },
      preState: { phase: "RUNNING" },
    }, {
      executionId: OLD_EXECUTION_ID,
      sessionId: OLD_SESSION_ID,
      restoreGeneration: RESTORE_GENERATION,
    });
    const notificationLossStore = new CheckpointStore({
      filePath: join(root, "notification-loss-checkpoint.json"),
      now: () => 2_000,
    });
    await notificationLossStore.save(checkpointInput());
    const notificationTransport = new RecoveryTransport();
    const notificationTaskIngress = createTaskIngressPort();
    const resumed = await createRunnerReconnectReconciler({
      transport: notificationTransport,
      taskIngress: notificationTaskIngress,
      checkpointStore: notificationLossStore,
      operationJournal: journal,
      executionStopper: { stopAndConfirm: () => ({ stopped: true }) },
      worktree: { get: () => worktreeRecord(), cancel: () => worktreeRecord("CANCELED") },
      localGit: { observe: () => checkpointInput().gitState },
      createExecutionId: () => NEW_EXECUTION_ID,
    }).reconnect({
      taskId: TASK_ID,
      previousSessionId: OLD_SESSION_ID,
      previousExecutionId: OLD_EXECUTION_ID,
      restoreGeneration: RESTORE_GENERATION,
    });
    assert.equal(resumed.outcome, "RESUMED");
    if (resumed.outcome === "RESUMED") {
      assert.deepEqual(resumed.commandCandidates.map(({ source, kind }) => ({ source, kind })), [
        { source: "JOURNAL_STARTED", kind: "COMMAND" },
      ]);
      assert.equal(resumed.taskReceiptAllowed, true);
    }
    assert.equal(notificationTaskIngress.isTaskReceiptAllowed(), true);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("a TERM-ignoring Runner process group is force-killed and reconnect stays fail-closed", {
  skip: process.platform === "win32",
}, async () => {
  const child = startProcessGroup(
    process.execPath,
    [
      "-e",
      "process.on('SIGTERM', () => {}); process.stdout.write('AWOP_RUNNER_READY\\n'); setInterval(() => {}, 1000)",
    ],
    { stdio: ["ignore", "pipe", "ignore"] },
  );
  try {
    await waitForRunnerReady(child);
    assert.equal(isProcessGroupAlive(child.pid), true);
    const stopped = await stopProcessGroup(child.pid, {
      graceMs: 20,
      forceMs: 1_000,
      stopCapability: {
        observeDescendants: () => ({ status: "COMPLETE", pids: [] }),
      },
    });
    assert.deepEqual(stopped, {
      status: "SAFE_STOP",
      signal: "SIGKILL",
      reason: "stopped-after-grace",
    });
    assert.equal(await waitForProcessGroupExit(child.pid, { timeoutMs: 500 }), true);
    assert.equal(isProcessGroupAlive(child.pid), false);

    let stopObservationCalls = 0;
    let executionCreated = false;
    const reconnectTransport = new RecoveryTransport();
    const taskIngress = createTaskIngressPort();
    const reconciler = createRunnerReconnectReconciler({
      transport: reconnectTransport,
      taskIngress,
      checkpointStore: {
        read: async () => createCheckpoint(checkpointInput(), () => 1_000),
      },
      worktree: {
        get: () => worktreeRecord(),
        cancel: () => worktreeRecord("CANCELED"),
      },
      executionStopper: {
        stopAndConfirm: () => {
          stopObservationCalls += 1;
          return { stopped: !isProcessGroupAlive(child.pid) };
        },
      },
      createExecutionId: () => {
        executionCreated = true;
        return NEW_EXECUTION_ID;
      },
    });
    const reconnectResult = await reconciler.reconnect({
      taskId: TASK_ID,
      previousSessionId: OLD_SESSION_ID,
      previousExecutionId: OLD_EXECUTION_ID,
      restoreGeneration: RESTORE_GENERATION,
    });
    assert.equal(stopObservationCalls, 1);
    assert.equal(reconnectResult.outcome, "WAITING");
    if (reconnectResult.outcome === "WAITING") {
      assert.equal(reconnectResult.reason, "GIT_STATE_MISMATCH");
      assert.equal(reconnectResult.taskReceiptAllowed, false);
    }
    assert.equal(taskIngress.isTaskReceiptAllowed(), false);
    assert.equal(reconciler.receiptBlocked, true);
    assert.equal(reconciler.taskReceiptAllowed, false);
    assert.equal(executionCreated, false);
  } finally {
    if (isProcessGroupAlive(child.pid)) {
      await stopProcessGroup(child.pid, {
        graceMs: 0,
        forceMs: 1_000,
        stopCapability: {
          observeDescendants: () => ({ status: "COMPLETE", pids: [] }),
        },
      });
    }
  }
});

test("offline Cancel reaches the cleanup cap while Heartbeat continues and AVAILABLE stays fenced", async () => {
  const root = await mkdtemp(join(tmpdir(), "awop-recovery-fault-cancel-"));
  try {
    const checkpointStore = new CheckpointStore({
      filePath: join(root, "checkpoint.json"),
      now: () => 3_000,
    });
    await checkpointStore.save(checkpointInput());
    const transport = new RecoveryTransport();
    const clock = new RecoveryClock();
    const taskIngress = createTaskIngressPort();
    const availability: string[] = [];
    let stopFailures = true;
    let currentWorktree = worktreeRecord();
    let worktreeCancelCalls = 0;
    const reconciler = createRunnerReconnectReconciler({
      transport,
      taskIngress,
      checkpointStore,
      worktree: {
        get: () => currentWorktree,
        cancel: () => {
          worktreeCancelCalls += 1;
          currentWorktree = worktreeRecord("CANCELED");
          return currentWorktree;
        },
      },
      cancelCleanup: {
        stopAndConfirm: () => ({ stopped: !stopFailures }),
      },
      availability: {
        setAvailability: (status) => {
          availability.push(status);
        },
      },
      clock,
      createExecutionId: () => NEW_EXECUTION_ID,
    });
    const heartbeat = new RunnerHeartbeatLease({ transport, clock });
    heartbeat.start();
    heartbeat.startLease({
      projectId: "project-recovery-fault",
      repositoryId: "repository-recovery-fault",
      taskId: TASK_ID,
      executionId: OLD_EXECUTION_ID,
    });

    const failed = await reconciler.reconnect({
      taskId: TASK_ID,
      previousSessionId: OLD_SESSION_ID,
      previousExecutionId: OLD_EXECUTION_ID,
      restoreGeneration: RESTORE_GENERATION,
      canceled: true,
    });
    assert.equal(failed.outcome, "PAUSED");
    if (failed.outcome !== "PAUSED") return;
    assert.equal(failed.reason, CANCEL_CLEANUP_FAILED_REASON);
    assert.equal(failed.cleanup.attempts, CANCEL_CLEANUP_MAX_ATTEMPTS);
    assert.equal(failed.cleanup.retryIntervalMs, CANCEL_CLEANUP_RETRY_INTERVAL_MS);
    assert.equal(failed.cleanup.manualRetryAllowed, true);
    assert.deepEqual(clock.sleepCalls, [
      CANCEL_CLEANUP_RETRY_INTERVAL_MS,
      CANCEL_CLEANUP_RETRY_INTERVAL_MS,
      CANCEL_CLEANUP_RETRY_INTERVAL_MS,
    ]);
    assert.equal(worktreeCancelCalls, 0);
    assert.equal(reconciler.taskReceiptAllowed, false);
    assert.equal(taskIngress.isTaskReceiptAllowed(), false);
    assert.equal(reconciler.receiptBlocked, true);
    assert.equal(heartbeat.activeLease, undefined);
    assert.throws(
      () => reconciler.assertTaskReceiptAllowed(),
      assertReconnectError("RECONNECT_RECONCILE_AVAILABILITY_BLOCKED"),
    );
    await assert.rejects(
      () => reconciler.setAvailability("AVAILABLE"),
      assertReconnectError("RECONNECT_RECONCILE_AVAILABILITY_BLOCKED"),
    );

    clock.advance(10_000);
    await Promise.resolve();
    assert.deepEqual(transport.heartbeatSessionIds, [NEW_SESSION_ID]);
    assert.deepEqual(transport.leaseSessionIds, []);
    assert.equal(heartbeat.activeLease, undefined);
    heartbeat.dispose();

    stopFailures = false;
    const retried = await reconciler.retryCancelCleanup(TASK_ID);
    assert.equal(retried.outcome, "CANCELED");
    assert.equal(retried.cleanup.attempts, 1);
    assert.equal(retried.discardTargetRecorded, true);
    assert.equal(retried.taskReceiptAllowed, false);
    assert.equal(worktreeCancelCalls, 1);

    assert.deepEqual(reconciler.confirmCancelCleanup(TASK_ID), {
      taskId: TASK_ID,
      confirmed: true,
      availableTransitionAllowed: true,
    });
    const available = await reconciler.setAvailability("AVAILABLE");
    assert.deepEqual(available, { status: "AVAILABLE", taskReceiptAllowed: true });
    assert.equal(availability.at(-1), "AVAILABLE");
    assert.equal(taskIngress.isTaskReceiptAllowed(), true);
    assert.equal(reconciler.receiptBlocked, false);
    assert.throws(
      () => reconciler.acceptResult({
        taskId: TASK_ID,
        executionId: OLD_EXECUTION_ID,
        sessionId: OLD_SESSION_ID,
        restoreGeneration: RESTORE_GENERATION,
      }),
      assertReconnectError("RECONNECT_RECONCILE_CANCELED_TASK"),
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
