import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { createEgressPolicy } from "@/src/local-runner/egress-policy.js";
import { createRunnerExecutionSlotsQueue } from "@/src/local-runner/execution-slots-queue.js";
import { OperationJournal } from "@/src/local-runner/operation-journal.js";
import { createRunnerProviderPermissionGate } from "@/src/local-runner/provider-permission.js";
import {
  isProcessAlive,
} from "@/src/local-runner/process-group.js";
import {
  createResourceLimitGate,
  createResourcePolicy,
  startResourceLimitedProcessGroup,
} from "@/src/local-runner/resource-limits.js";
import {
  createTaskExecutionBoundary,
  type TaskExecutionProviderPermissionCurrentReadRequest,
  type TaskExecutionOsBoundary,
} from "@/src/local-runner/task-execution.js";
import { TaskWorktreeLifecycle } from "@/src/local-runner/task-worktree-lifecycle.js";
import {
  RunnerTaskIngress,
} from "@/src/local-runner/runner-task-ingress.js";
import type { RunnerTransportAcceptedMessage } from "@/src/local-runner/transport-session-contract.js";
import { createEnvelope, parseProjectId } from "@/src/awop-protocol/contracts";
import { computePayloadDigest } from "@/src/awop-protocol/operation-identity";

const macOnly = process.platform !== "darwin"
  ? "requires the macOS Runner process boundary"
  : false;

const PROJECT_ID = "project-r3-integration";
const REPOSITORY_ID = "repository-r3-integration";
const OWNER_ID = "owner-r3-integration";

type Fixture = Readonly<{
  sandbox: string;
  repositoryRoot: string;
  worktreeRoot: string;
}>;

function fixtureTempRoot(): string {
  try {
    const canonicalRoot = realpathSync(tmpdir());
    if (canonicalRoot === "/private/var") return "/var";
    if (canonicalRoot.startsWith("/private/var/")) {
      return `/var/${canonicalRoot.slice("/private/var/".length)}`;
    }
    return canonicalRoot;
  } catch {
    return tmpdir();
  }
}

function runGit(args: readonly string[], cwd: string): void {
  const result = spawnSync("git", args, {
    cwd,
    encoding: "utf8",
    env: {
      PATH: "/usr/bin:/bin:/usr/sbin:/sbin",
      GIT_CONFIG_GLOBAL: "/dev/null",
      GIT_CONFIG_NOSYSTEM: "1",
      GIT_TERMINAL_PROMPT: "0",
      LC_ALL: "C",
    },
    stdio: ["ignore", "pipe", "pipe"],
  });
  assert.equal(result.status, 0, result.stderr);
}

function createFixture(): Fixture {
  const sandbox = mkdtempSync(join(fixtureTempRoot(), "awop-09-06-r3-"));
  const repositoryRoot = join(sandbox, "repository");
  const worktreeRoot = join(sandbox, "worktrees");
  mkdirSync(repositoryRoot);
  mkdirSync(worktreeRoot);
  runGit(["init", "-q"], repositoryRoot);
  runGit(["checkout", "-qb", "main"], repositoryRoot);
  writeFileSync(join(repositoryRoot, "fixture.txt"), "fixture\n", "utf8");
  runGit(["add", "fixture.txt"], repositoryRoot);
  runGit(
    [
      "-c",
      "user.name=AWOP Test",
      "-c",
      "user.email=awop-test@example.invalid",
      "commit",
      "-qm",
      "fixture",
    ],
    repositoryRoot,
  );
  runGit(
    ["remote", "add", "origin", "git@github.com:acme/repository.git"],
    repositoryRoot,
  );
  return Object.freeze({ sandbox, repositoryRoot, worktreeRoot });
}

function prepareWorktree(
  fixture: Fixture,
  lifecycle: TaskWorktreeLifecycle,
  taskId: string,
): void {
  lifecycle.prepare({
    taskId,
    binding: {
      repositoryRunnerBindingId: "binding-r3-integration",
      projectId: PROJECT_ID,
      repositoryId: REPOSITORY_ID,
      runnerId: "runner-r3-integration",
      ownerUserId: OWNER_ID,
      authorizedByUserId: OWNER_ID,
      status: "ALLOWED",
      repositoryStatus: "ACTIVE",
      runnerStatus: "PAUSED",
      runnerBindingStatus: "ACTIVE",
    },
    repository: {
      projectId: PROJECT_ID,
      repositoryId: REPOSITORY_ID,
      normalizedIdentifier: "https://github.com/acme/repository.git",
      baseBranch: "main",
      status: "ACTIVE",
    },
    localRoot: fixture.repositoryRoot,
    worktreeRoot: fixture.worktreeRoot,
  });
}

function cleanupFixture(
  fixture: Fixture,
  lifecycle: TaskWorktreeLifecycle,
  taskIds: readonly string[],
): void {
  for (const taskId of taskIds) {
    const record = lifecycle.get(taskId);
    if (record === null) continue;
    try {
      runGit(["worktree", "remove", "--force", record.worktreePath], fixture.repositoryRoot);
    } catch {
      // Assertions have completed; cleanup cannot change their result.
    }
  }
  try {
    runGit(["worktree", "prune"], fixture.repositoryRoot);
  } catch {
    // Best effort cleanup only.
  }
  rmSync(fixture.sandbox, { force: true, recursive: true });
}

function providerPermissionEnvelope(
  projectId = PROJECT_ID,
): Record<string, unknown> {
  return Object.freeze({
    projectId,
    runnerOwnerUserId: OWNER_ID,
    providerId: "provider-r3-integration",
    adapterId: "adapter-r3-integration",
    accountId: "account-r3-integration",
    snapshot: Object.freeze({
      outcome: "ALLOWED",
      projectId,
      runnerOwnerUserId: OWNER_ID,
      providerId: "provider-r3-integration",
      adapterId: "adapter-r3-integration",
      accountId: "account-r3-integration",
      projectProviderPermissionId: "project-permission-r3-integration",
      runnerProviderAccountPermissionId: "owner-permission-r3-integration",
      policyVersion: Object.freeze({
        projectPermissionVersion: 3,
        runnerOwnerPermissionVersion: 5,
      }),
      policyVersionKey: "project:3;owner:5",
    }),
  });
}

function availableOsBoundary(
  startFailure?: { value: string | undefined },
  startCalls?: { value: number },
): TaskExecutionOsBoundary {
  const boundary: TaskExecutionOsBoundary = {
    status: "AVAILABLE",
    fileBoundary: "ENFORCED",
    credentialBoundary: "ENFORCED",
    egressBoundary: "ENFORCED",
    descendantBoundary: "INHERIT",
    assertValid: () => undefined,
    assertTaskStartAllowed: () => undefined,
    start: (request) => {
      try {
        if (startCalls !== undefined) startCalls.value += 1;
        return startResourceLimitedProcessGroup(
          request.command,
          request.args,
          request.resourceGate,
          request.options,
        );
      } catch (error: unknown) {
        if (startFailure !== undefined) {
          startFailure.value = error instanceof Error
            ? `${error.name}:${"code" in error ? String(error.code) : "unknown"}`
            : "unknown-error";
        }
        throw error;
      }
    },
    inheritForDescendant: () => boundary,
  };
  return Object.freeze(boundary);
}

function completeStopCapability() {
  return Object.freeze({
    observeDescendants: () => ({ status: "COMPLETE" as const, pids: [] }),
  });
}

function ownerPolicyResolver() {
  return {
    resolve: ({ kind }: { kind: "AI_CLI" | "REPOSITORY_COMMAND" }) => ({
      sourceEnvironment: { AWOP_ALLOWED: "allowed-value" },
      allowedEnvironmentKeys: ["AWOP_ALLOWED"],
      egressPolicy: kind === "AI_CLI"
        ? createEgressPolicy({
          channel: "provider",
          allowedOrigins: ["https://provider.invalid"],
        })
        : createEgressPolicy({ channel: "repository" }),
    }),
  };
}

function createQueueProbe(scopes: unknown[], callbacks: { value: number }) {
  const queue = createRunnerExecutionSlotsQueue({
    credentialLifecycle: {
      runnerId: "runner-r3-integration",
      inspect: async () => ({ status: "AVAILABLE", runnerId: "runner-r3-integration" }),
      authorizeOperation: async () => ({
        status: "AVAILABLE",
        runnerId: "runner-r3-integration",
        accepted: true,
      }),
    },
    projectScopeAuthorization: {
      authorize: async () => true,
    },
    restoreGeneration: 1,
    principal: Object.freeze({ principal: "r3-integration" }),
  });
  return {
    startHeavyExecution: async <Result>(
      scope: unknown,
      operation: () => Result | PromiseLike<Result>,
    ): Promise<Result> => {
      scopes.push(scope);
      return await queue.startHeavyExecution(scope, () => {
        callbacks.value += 1;
        return operation();
      });
    },
  };
}

function taskInput(
  taskId: string,
  executionId: string,
  worktree: unknown,
  envelope?: unknown,
): Record<string, unknown> {
  return {
    taskId,
    kind: "AI_CLI",
    command: process.execPath,
    args: ["-e", "process.exit(0)"],
    executionScope: {
      projectId: PROJECT_ID,
      repositoryId: REPOSITORY_ID,
      taskId,
      executionId,
      record: {
        projectId: PROJECT_ID,
        repositoryId: REPOSITORY_ID,
        taskId,
        executionId,
      },
    },
    ...(envelope === undefined ? {} : { providerPermissionEnvelope: envelope }),
    worktree,
  };
}

function idleProviderPermissionMonitor() {
  return Object.freeze({
    readCurrent: () => providerPermissionEnvelope().snapshot,
    waitForRevocation: () => new Promise<never>(() => undefined),
  });
}

function providerPermissionSnapshotVariant(
  changes: Readonly<Record<string, unknown>>,
): Record<string, unknown> {
  const envelope = providerPermissionEnvelope();
  return Object.freeze({
    ...envelope,
    snapshot: Object.freeze({
      ...(envelope.snapshot as Record<string, unknown>),
      ...changes,
    }),
  });
}

function revokedPolicySnapshot(): Record<string, unknown> {
  const envelope = providerPermissionEnvelope();
  return Object.freeze({
    ...(envelope.snapshot as Record<string, unknown>),
    policyVersion: Object.freeze({
      projectPermissionVersion: 4,
      runnerOwnerPermissionVersion: 5,
    }),
    policyVersionKey: "project:4;owner:5",
  });
}

function assertCurrentPermissionReadRequest(
  request: TaskExecutionProviderPermissionCurrentReadRequest,
): void {
  assert.deepEqual(request, {
    projectId: PROJECT_ID,
    runnerOwnerUserId: OWNER_ID,
    providerId: "provider-r3-integration",
    adapterId: "adapter-r3-integration",
    accountId: "account-r3-integration",
    policyVersion: {
      projectPermissionVersion: 3,
      runnerOwnerPermissionVersion: 5,
    },
    policyVersionKey: "project:3;owner:5",
  });
}

async function waitForActiveTask(
  boundary: ReturnType<typeof createTaskExecutionBoundary>,
  execution: Promise<unknown>,
  startFailure?: { value: string | undefined },
): Promise<void> {
  let completed: unknown;
  void execution.then((result) => {
    completed = result;
  });
  for (let attempt = 0; attempt < 100; attempt += 1) {
    if (boundary.activeTaskIds().length === 1) return;
    if (completed !== undefined) {
      assert.fail(
        `runner-task-finished-before-active:${JSON.stringify(completed)}:${startFailure?.value ?? "none"}`,
      );
    }
    await new Promise<void>((resolve) => setImmediate(resolve));
  }
  assert.fail("runner-task-did-not-become-active");
}

async function waitForPid(worktreePath: string, fileName: string): Promise<number> {
  const deadline = Date.now() + 2_000;
  while (Date.now() < deadline) {
    try {
      const pid = Number.parseInt(
        readFileSync(join(worktreePath, fileName), "utf8"),
        10,
      );
      if (Number.isSafeInteger(pid) && pid > 0) return pid;
    } catch {
      // The child writes the marker immediately before entering its wait loop.
    }
    await new Promise<void>((resolve) => setTimeout(resolve, 10));
  }
  assert.fail("runner-task-pid-marker-missing");
}

async function acceptedIngressCommand(
  providerPermissionEnvelope: unknown,
  taskId: string,
  executionId: string,
  operationId: string,
  args: readonly string[],
): Promise<RunnerTransportAcceptedMessage> {
  const payload = Object.freeze({
    kind: "AI_CLI" as const,
    command: process.execPath,
    args: Object.freeze([...args]),
    taskId,
    executionId,
    projectId: PROJECT_ID,
    repositoryId: REPOSITORY_ID,
    providerPermissionEnvelope,
  });
  const envelope = createEnvelope({
    operationId,
    payloadDigest: await computePayloadDigest(payload),
    restoreGeneration: 1,
    runnerId: "runner-r3-integration",
    commandId: `command-${operationId}`,
    projectId: PROJECT_ID,
    taskId,
    executionId,
    payload,
  });
  return Object.freeze({
    outcome: "ACCEPTED" as const,
    direction: "INBOUND" as const,
    sessionId: "session-r3-durable",
    kind: "command" as const,
    envelope,
    scope: Object.freeze({
      projectId: parseProjectId(PROJECT_ID),
      repositoryId: REPOSITORY_ID,
      operationKey: "TASK_EXECUTE",
      record: Object.freeze({
        projectId: PROJECT_ID,
        repositoryId: REPOSITORY_ID,
        taskId,
        executionId,
      }),
    }),
    providerPermissionEnvelope,
  });
}

function acceptedIngressTransport(
  accepted: RunnerTransportAcceptedMessage,
) {
  return {
    currentSession: Object.freeze({
      runnerId: "runner-r3-integration",
      sessionId: accepted.sessionId,
      protocol: "wss" as const,
      schemaVersion: 1,
      restoreGeneration: 1,
    }),
    receiveCommandAndDispatch: async <Result>(
      _value: unknown,
      dispatcher: (
        message: RunnerTransportAcceptedMessage,
      ) => Result | PromiseLike<Result>,
    ): Promise<Result> => await dispatcher(accepted),
  };
}

test("real Runner Queue rejects Project/provider/adapter/account/Version mismatches before Process start", {
  skip: macOnly,
}, async () => {
  const fixture = createFixture();
  const lifecycle = new TaskWorktreeLifecycle();
  const taskIds = [
    "task-r3-project-mismatch",
    "task-r3-provider-mismatch",
    "task-r3-adapter-mismatch",
    "task-r3-account-mismatch",
    "task-r3-version-mismatch",
  ] as const;
  try {
    const gate = await createResourceLimitGate(createResourcePolicy({
      executionTimeoutMs: 1_000,
    }));
    assert.equal(gate.status, "ENABLED");

    const cases: readonly Readonly<{
      taskId: string;
      envelope: unknown;
      currentSnapshot?: unknown;
    }>[] = [
      {
        taskId: taskIds[0],
        envelope: providerPermissionEnvelope("project-r3-other"),
      },
      {
        taskId: taskIds[1],
        envelope: providerPermissionSnapshotVariant({
          providerId: "provider-r3-other",
        }),
      },
      {
        taskId: taskIds[2],
        envelope: providerPermissionSnapshotVariant({
          adapterId: "adapter-r3-other",
        }),
      },
      {
        taskId: taskIds[3],
        envelope: providerPermissionSnapshotVariant({
          accountId: "account-r3-other",
        }),
      },
      {
        taskId: taskIds[4],
        envelope: providerPermissionEnvelope(),
        currentSnapshot: revokedPolicySnapshot(),
      },
    ];

    for (const testCase of cases) {
      prepareWorktree(fixture, lifecycle, testCase.taskId);
      const scopes: unknown[] = [];
      const queueCallbacks = { value: 0 };
      const startCalls = { value: 0 };
      const currentReadCalls = { value: 0 };
      const boundary = createTaskExecutionBoundary({
        resourceGate: gate,
        osBoundary: availableOsBoundary(undefined, startCalls),
        stopCapability: completeStopCapability(),
        runnerAvailability: { isTaskReceiptAllowed: () => true },
        executionSlotsQueue: createQueueProbe(scopes, queueCallbacks),
        ownerPolicyResolver: ownerPolicyResolver(),
        providerPermissionGate: createRunnerProviderPermissionGate(),
        providerPermissionRevocationMonitor: {
          readCurrent: (request: TaskExecutionProviderPermissionCurrentReadRequest) => {
            assertCurrentPermissionReadRequest(request);
            currentReadCalls.value += 1;
            return testCase.currentSnapshot ?? providerPermissionEnvelope().snapshot;
          },
          waitForRevocation: () => new Promise<never>(() => undefined),
        },
        providerPermissionStatePort: {
          applyProviderPermissionRevocation: () => Object.freeze({
            outcome: "STOP_WAITING",
            transaction: "COMMITTED",
          }),
        },
      });

      const result = await boundary.execute(
        taskInput(
          testCase.taskId,
          `execution-${testCase.taskId}`,
          lifecycle.getExecutionBoundary(testCase.taskId),
          testCase.envelope,
        ),
      );
      assert.equal(result.status, "DISABLED", testCase.taskId);
      assert.equal(result.reason, "execution-authorization-denied", testCase.taskId);
      assert.equal(result.started, false, testCase.taskId);
      assert.equal(scopes.length, 0, testCase.taskId);
      assert.equal(queueCallbacks.value, 0, testCase.taskId);
      assert.equal(startCalls.value, 0, testCase.taskId);
      if (testCase.currentSnapshot !== undefined) {
        assert.equal(currentReadCalls.value, 1, testCase.taskId);
      } else {
        assert.equal(currentReadCalls.value, 0, testCase.taskId);
      }
    }
  } finally {
    cleanupFixture(fixture, lifecycle, taskIds);
  }
});

test("requires the signed provider envelope, gate, revocation monitor, and State Port before Queue", {
  skip: macOnly,
}, async () => {
  const gate = await createResourceLimitGate(createResourcePolicy({
    executionTimeoutMs: 1_000,
  }));
  const cases: readonly Readonly<{
    name: string;
    envelope?: unknown;
    providerPermissionGate?: unknown;
    providerPermissionRevocationMonitor?: unknown;
    providerPermissionStatePort?: unknown;
  }>[] = [
    {
      name: "snapshot",
      providerPermissionGate: createRunnerProviderPermissionGate(),
      providerPermissionRevocationMonitor: idleProviderPermissionMonitor(),
      providerPermissionStatePort: {
        applyProviderPermissionRevocation: () => ({
          outcome: "STOP_WAITING",
          transaction: "COMMITTED",
        }),
      },
    },
    {
      name: "gate",
      envelope: providerPermissionEnvelope(),
      providerPermissionRevocationMonitor: idleProviderPermissionMonitor(),
      providerPermissionStatePort: {
        applyProviderPermissionRevocation: () => ({
          outcome: "STOP_WAITING",
          transaction: "COMMITTED",
        }),
      },
    },
    {
      name: "monitor",
      envelope: providerPermissionEnvelope(),
      providerPermissionGate: createRunnerProviderPermissionGate(),
      providerPermissionStatePort: {
        applyProviderPermissionRevocation: () => ({
          outcome: "STOP_WAITING",
          transaction: "COMMITTED",
        }),
      },
    },
    {
      name: "state-port",
      envelope: providerPermissionEnvelope(),
      providerPermissionGate: createRunnerProviderPermissionGate(),
      providerPermissionRevocationMonitor: idleProviderPermissionMonitor(),
    },
  ];

  for (const testCase of cases) {
    const scopes: unknown[] = [];
    const callbacks = { value: 0 };
    const startFailure = { value: undefined as string | undefined };
    const boundary = createTaskExecutionBoundary({
      resourceGate: gate,
      osBoundary: availableOsBoundary(startFailure),
      stopCapability: completeStopCapability(),
      runnerAvailability: { isTaskReceiptAllowed: () => true },
      executionSlotsQueue: createQueueProbe(scopes, callbacks),
      ownerPolicyResolver: ownerPolicyResolver(),
      ...(testCase.providerPermissionGate === undefined
        ? {}
        : { providerPermissionGate: testCase.providerPermissionGate }),
      ...(testCase.providerPermissionRevocationMonitor === undefined
        ? {}
        : {
          providerPermissionRevocationMonitor:
            testCase.providerPermissionRevocationMonitor,
        }),
      ...(testCase.providerPermissionStatePort === undefined
        ? {}
        : { providerPermissionStatePort: testCase.providerPermissionStatePort }),
    });
    const result = await boundary.execute(
      taskInput(`task-r3-${testCase.name}`, `execution-r3-${testCase.name}`, {} , testCase.envelope),
    );
    assert.equal(result.status, "DISABLED", testCase.name);
    assert.equal(result.reason, "execution-authorization-denied", testCase.name);
    assert.equal(result.started, false, testCase.name);
    assert.equal(scopes.length, 0, testCase.name);
    assert.equal(callbacks.value, 0, testCase.name);
  }
});

test("uses strict Queue scope and records one caller-owned WAITING transition on in-run revoke", {
  skip: macOnly,
}, async (t) => {
  const fixture = createFixture();
  const lifecycle = new TaskWorktreeLifecycle();
  const taskId = "task-r3-revocation";
  const executionId = "execution-r3-revocation";
  try {
    const gate = await createResourceLimitGate(createResourcePolicy({
      executionTimeoutMs: 1_000,
    }));
    if (gate.status !== "ENABLED") {
      t.skip("resource limit gate is disabled on this host");
      return;
    }
    prepareWorktree(fixture, lifecycle, taskId);
    const scopes: unknown[] = [];
    const callbacks = { value: 0 };
    const stateCalls: unknown[] = [];
    let revoke: (() => void) | undefined;
    const envelope = providerPermissionEnvelope();
    let currentSnapshot: unknown = envelope.snapshot;
    let currentReadCalls = 0;
    const monitor = {
      readCurrent: (request: TaskExecutionProviderPermissionCurrentReadRequest) => {
        assertCurrentPermissionReadRequest(request);
        currentReadCalls += 1;
        return currentSnapshot;
      },
      waitForRevocation: (watch: {
        snapshot: unknown;
        readCurrent: () => boolean | PromiseLike<boolean>;
      }) => {
        assert.deepEqual(watch.snapshot, envelope.snapshot);
        return new Promise<void>((resolve) => {
          revoke = () => {
            currentSnapshot = Object.freeze({
              ...(envelope.snapshot as Record<string, unknown>),
              policyVersion: Object.freeze({
                projectPermissionVersion: 4,
                runnerOwnerPermissionVersion: 5,
              }),
              policyVersionKey: "project:4;owner:5",
            });
            void Promise.resolve(watch.readCurrent()).then((allowed) => {
              assert.equal(allowed, false);
              resolve();
            });
          };
        });
      },
    };
    const startFailure = { value: undefined as string | undefined };
    const boundary = createTaskExecutionBoundary({
      resourceGate: gate,
      osBoundary: availableOsBoundary(startFailure),
      stopCapability: completeStopCapability(),
      runnerAvailability: { isTaskReceiptAllowed: () => true },
      executionSlotsQueue: createQueueProbe(scopes, callbacks),
      ownerPolicyResolver: ownerPolicyResolver(),
      providerPermissionGate: createRunnerProviderPermissionGate(),
      providerPermissionRevocationMonitor: monitor,
      providerPermissionStatePort: {
        applyProviderPermissionRevocation: (input: unknown) => {
          stateCalls.push(input);
          return Object.freeze({
            outcome: "STOP_WAITING",
            transaction: "COMMITTED",
          });
        },
      },
    });
    const worktree = lifecycle.getExecutionBoundary(taskId);
    const pidFile = "r3-revocation.pid";
    const input = taskInput(
      taskId,
      executionId,
      worktree,
      Object.freeze({
        ...envelope,
        snapshot: Object.freeze({ ...envelope.snapshot as Record<string, unknown> }),
      }),
    );
    input.args = ["-e", `require('node:fs').writeFileSync(${JSON.stringify(pidFile)}, String(process.pid)); setInterval(() => {}, 10_000)`];
    const execution = boundary.execute(input);
    await waitForActiveTask(boundary, execution, startFailure);
    const pid = await waitForPid(worktree.worktreePath, pidFile);
    assert.equal(scopes.length, 1);
    assert.equal(callbacks.value, 1);
    const queueScope = scopes[0];
    assert.ok(queueScope && typeof queueScope === "object");
    assert.deepEqual(Object.keys(queueScope).sort(), [
      "executionId",
      "projectId",
      "record",
      "repositoryId",
      "taskId",
    ]);
    assert.equal("providerId" in queueScope, false);
    assert.equal("providerPermissionEnvelope" in queueScope, false);
    assert.equal(JSON.stringify(queueScope).includes("provider-r3-integration"), false);

    assert.ok(revoke);
    revoke();
    const result = await execution;
    assert.ok(currentReadCalls >= 2);
    assert.equal(result.status, "INTERRUPTED");
    assert.equal(result.reason, "execution-authorization-denied");
    assert.notEqual(result.status, "COMPLETED");
    assert.equal(stateCalls.length, 1);
    const stateInput = stateCalls[0];
    assert.ok(stateInput && typeof stateInput === "object");
    assert.deepEqual(Object.keys(stateInput).sort(), [
      "executionId",
      "projectId",
      "providerPermissionEnvelope",
      "reason",
      "repositoryId",
      "taskId",
      "transition",
    ]);
    assert.equal("command" in stateInput, false);
    assert.equal("args" in stateInput, false);
    assert.equal("pid" in stateInput, false);
    assert.equal("path" in stateInput, false);
    assert.equal((stateInput as Record<string, unknown>).reason, "PROVIDER_PERMISSION_REVOKED");
    assert.deepEqual((stateInput as Record<string, unknown>).transition, {
      execution: "INVALIDATED",
      lease: "RELEASED",
      claim: "RETAINED",
      reservation: "RETAINED",
      status: "WAITING",
      autoResume: false,
    });
    assert.equal("command" in result, false);
    assert.equal("args" in result, false);
    assert.equal("pid" in result, false);
    assert.equal(JSON.stringify(result).includes(process.execPath), false);
    for (let attempt = 0; attempt < 100 && isProcessAlive(pid); attempt += 1) {
      await new Promise<void>((resolve) => setImmediate(resolve));
    }
    assert.equal(isProcessAlive(pid), false);
  } finally {
    cleanupFixture(fixture, lifecycle, [taskId]);
  }
});

test("fails closed and preserves the pre-revoke state when the atomic State Port rolls back", {
  skip: macOnly,
}, async () => {
  const fixture = createFixture();
  const lifecycle = new TaskWorktreeLifecycle();
  const taskId = "task-r3-state-rollback";
  const executionId = "execution-r3-state-rollback";
  try {
    const gate = await createResourceLimitGate(createResourcePolicy({
      executionTimeoutMs: 1_000,
    }));
    assert.equal(gate.status, "ENABLED");
    prepareWorktree(fixture, lifecycle, taskId);

    const scopes: unknown[] = [];
    const queueCallbacks = { value: 0 };
    const startCalls = { value: 0 };
    const state = {
      execution: "ACTIVE",
      lease: "HELD",
      claim: "HELD",
      reservation: "HELD",
      status: "RUNNING",
    };
    const initialState = Object.freeze({ ...state });
    let stateCalls = 0;
    let rollbackObserved = false;
    let currentSnapshot: unknown = providerPermissionEnvelope().snapshot;
    let revoke: (() => void) | undefined;
    const monitor = {
      readCurrent: (request: TaskExecutionProviderPermissionCurrentReadRequest) => {
        assertCurrentPermissionReadRequest(request);
        return currentSnapshot;
      },
      waitForRevocation: (watch: {
        snapshot: unknown;
        readCurrent: () => boolean | PromiseLike<boolean>;
      }) => {
        assert.deepEqual(watch.snapshot, providerPermissionEnvelope().snapshot);
        return new Promise<void>((resolve) => {
          revoke = () => {
            currentSnapshot = revokedPolicySnapshot();
            void Promise.resolve(watch.readCurrent()).then((allowed) => {
              assert.equal(allowed, false);
              resolve();
            });
          };
        });
      },
    };
    const boundary = createTaskExecutionBoundary({
      resourceGate: gate,
      osBoundary: availableOsBoundary(undefined, startCalls),
      stopCapability: completeStopCapability(),
      runnerAvailability: { isTaskReceiptAllowed: () => true },
      executionSlotsQueue: createQueueProbe(scopes, queueCallbacks),
      ownerPolicyResolver: ownerPolicyResolver(),
      providerPermissionGate: createRunnerProviderPermissionGate(),
      providerPermissionRevocationMonitor: monitor,
      providerPermissionStatePort: {
        applyProviderPermissionRevocation: (input: unknown) => {
          void input;
          state.execution = "INVALIDATED";
          state.lease = "RELEASED";
          state.status = "WAITING";
          Object.assign(state, initialState);
          rollbackObserved = true;
          stateCalls += 1;
          return Object.freeze({
            outcome: "FAILED",
            transaction: "ROLLED_BACK",
          });
        },
      },
    });
    const worktree = lifecycle.getExecutionBoundary(taskId);
    const pidFile = "r3-state-rollback.pid";
    const input = taskInput(
      taskId,
      executionId,
      worktree,
      providerPermissionEnvelope(),
    );
    input.args = [
      "-e",
      `require('node:fs').writeFileSync(${JSON.stringify(pidFile)}, String(process.pid)); setInterval(() => {}, 10_000)`,
    ];
    const execution = boundary.execute(input);
    await waitForActiveTask(boundary, execution);
    const pid = await waitForPid(worktree.worktreePath, pidFile);
    assert.ok(revoke);
    revoke();

    const result = await execution;
    assert.equal(result.status, "RELEASE_BLOCKER");
    assert.equal(result.reason, "execution-authorization-denied");
    assert.equal(result.started, true);
    assert.equal(scopes.length, 1);
    assert.equal(queueCallbacks.value, 1);
    assert.equal(startCalls.value, 1);
    assert.equal(stateCalls, 1);
    assert.equal(rollbackObserved, true);
    assert.deepEqual(state, initialState);
    assert.equal(JSON.stringify(result).includes(process.execPath), false);
    for (let attempt = 0; attempt < 100 && isProcessAlive(pid); attempt += 1) {
      await new Promise<void>((resolve) => setImmediate(resolve));
    }
    assert.equal(isProcessAlive(pid), false);
  } finally {
    cleanupFixture(fixture, lifecycle, [taskId]);
  }
});

test("Production Runner ingress rejects in-flight resend and durable replay after revoke", {
  skip: macOnly,
}, async () => {
  const fixture = createFixture();
  const lifecycle = new TaskWorktreeLifecycle();
  const taskId = "task-r3-durable-revoke";
  const executionId = "execution-r3-durable-revoke";
  const operationId = "operation-r3-durable-revoke";
  const journalRoot = mkdtempSync(join(fixtureTempRoot(), "awop-09-06-r3-journal-"));
  const journalPath = join(journalRoot, "operation-journal.json");
  try {
    const gate = await createResourceLimitGate(createResourcePolicy({
      executionTimeoutMs: 1_000,
    }));
    assert.equal(gate.status, "ENABLED");
    prepareWorktree(fixture, lifecycle, taskId);

    const scopes: unknown[] = [];
    const queueCallbacks = { value: 0 };
    const startCalls = { value: 0 };
    const stateCalls: unknown[] = [];
    const permissionEnvelope = providerPermissionEnvelope();
    let currentSnapshot: unknown = permissionEnvelope.snapshot;
    let currentReadCalls = 0;
    let revoke: (() => void) | undefined;
    const monitor = {
      readCurrent: (request: TaskExecutionProviderPermissionCurrentReadRequest) => {
        assertCurrentPermissionReadRequest(request);
        currentReadCalls += 1;
        return currentSnapshot;
      },
      waitForRevocation: (watch: {
        snapshot: unknown;
        readCurrent: () => boolean | PromiseLike<boolean>;
      }) => {
        assert.deepEqual(watch.snapshot, permissionEnvelope.snapshot);
        return new Promise<void>((resolve) => {
          revoke = () => {
            currentSnapshot = revokedPolicySnapshot();
            void Promise.resolve(watch.readCurrent()).then((allowed) => {
              assert.equal(allowed, false);
              resolve();
            });
          };
        });
      },
    };
    const statePort = {
      applyProviderPermissionRevocation: (input: unknown) => {
        stateCalls.push(input);
        return Object.freeze({
          outcome: "STOP_WAITING",
          transaction: "COMMITTED",
        });
      },
    };
    const worktree = lifecycle.getExecutionBoundary(taskId);
    const pidFile = "r3-durable-revoke.pid";
    const accepted = await acceptedIngressCommand(
      permissionEnvelope,
      taskId,
      executionId,
      operationId,
      [
        "-e",
        `require('node:fs').writeFileSync(${JSON.stringify(pidFile)}, String(process.pid)); setInterval(() => {}, 10_000)`,
      ],
    );

    const createIngress = (journal: OperationJournal): RunnerTaskIngress =>
      new RunnerTaskIngress({
        transport: acceptedIngressTransport(accepted),
        boundaryOptions: {
          resourceGate: gate,
          osBoundary: availableOsBoundary(undefined, startCalls),
          stopCapability: completeStopCapability(),
          runnerAvailability: { isTaskReceiptAllowed: () => true },
          executionSlotsQueue: createQueueProbe(scopes, queueCallbacks),
          ownerPolicyResolver: ownerPolicyResolver(),
          providerPermissionGate: createRunnerProviderPermissionGate(),
          providerPermissionRevocationMonitor: monitor,
          providerPermissionStatePort: statePort,
        },
        taskInputResolver: { resolve: () => worktree },
        operationJournal: journal,
      });

    const ingress = createIngress(new OperationJournal({ filePath: journalPath }));
    const firstExecution = ingress.receiveCommand(accepted);
    for (let attempt = 0; attempt < 100; attempt += 1) {
      if (ingress.activeTaskIds().length === 1) break;
      await new Promise<void>((resolve) => setImmediate(resolve));
    }
    assert.deepEqual(ingress.activeTaskIds(), [taskId]);
    const pid = await waitForPid(worktree.worktreePath, pidFile);
    const inFlightResend = ingress.receiveCommand(accepted);
    assert.ok(revoke);
    revoke();

    const [firstResult, inFlightResult] = await Promise.all([
      firstExecution,
      inFlightResend,
    ]);
    assert.equal(firstResult.status, "INTERRUPTED");
    assert.equal(firstResult.reason, "execution-authorization-denied");
    assert.equal(inFlightResult.status, "DISABLED");
    assert.equal(inFlightResult.started, false);
    assert.equal(inFlightResult.reason, "execution-authorization-denied");
    assert.equal(queueCallbacks.value, 1);
    assert.equal(startCalls.value, 1);
    assert.equal(stateCalls.length, 1);
    assert.ok(currentReadCalls >= 2);
    assert.ok(scopes[0] && typeof scopes[0] === "object");
    assert.equal("providerId" in (scopes[0] as Record<string, unknown>), false);
    for (let attempt = 0; attempt < 100 && isProcessAlive(pid); attempt += 1) {
      await new Promise<void>((resolve) => setImmediate(resolve));
    }
    assert.equal(isProcessAlive(pid), false);

    const replayIngress = createIngress(new OperationJournal({ filePath: journalPath }));
    const durableReplay = await replayIngress.receiveCommand(accepted);
    assert.equal(durableReplay.status, "DISABLED");
    assert.equal(durableReplay.started, false);
    assert.equal(durableReplay.reason, "execution-authorization-denied");
    assert.deepEqual(replayIngress.activeTaskIds(), []);
    assert.equal(queueCallbacks.value, 1);
    assert.equal(startCalls.value, 1);
  } finally {
    cleanupFixture(fixture, lifecycle, [taskId]);
    rmSync(journalRoot, { force: true, recursive: true });
  }
});
