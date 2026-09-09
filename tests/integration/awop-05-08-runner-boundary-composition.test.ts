import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  existsSync,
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
import { createRunnerProviderPermissionGate } from "@/src/local-runner/provider-permission.js";
import {
  CheckpointStore,
  type CheckpointFileSystem,
} from "@/src/local-runner/checkpoint.js";
import type {
  RunnerHeartbeatLeaseClock,
  RunnerHeartbeatLeaseTimer,
} from "@/src/local-runner/heartbeat-lease.js";
import {
  OperationJournal,
  OperationJournalError,
} from "@/src/local-runner/operation-journal.js";
import { isProcessAlive } from "@/src/local-runner/process-group.js";
import { createRunnerReconnectReconciler } from "@/src/local-runner/reconnect-reconcile.js";
import {
  createLocalRunnerComposition,
  executeLocalRunnerTask,
  runRunnerMain,
  type RunnerLeaseLossCheckpointInput,
  type RunnerLeaseLossCheckpointWriter,
  type RunnerMainLifecycleAdapter,
  type RunnerTaskIngress,
  type TaskExecutionResult,
  type TaskExecutionOsBoundary,
} from "@/src/local-runner/main.js";
import type {
  RunnerLeaseLossCheckpointContext,
  RunnerLeaseLossCheckpointInputFactory,
} from "@/src/local-runner/runner-task-ingress.js";
import {
  createResourceLimitGate,
  createResourcePolicy,
  startResourceLimitedProcessGroup,
  type ResourceLimitGate,
} from "@/src/local-runner/resource-limits.js";
import { RunnerAvailability } from "@/src/local-runner/runner-availability.js";
import { TaskWorktreeLifecycle } from "@/src/local-runner/task-worktree-lifecycle.js";
import {
  RunnerTransportError,
  RunnerTransportSession,
  type RunnerTransportChannel,
  type RunnerTransportConnectRequest,
  type RunnerTransportConnectResponse,
  type RunnerTransportConnector,
  type RunnerTransportCredentialGate,
  type RunnerTransportMessage,
  type RunnerTransportProjectScopeAuthorizationPort,
} from "@/src/local-runner/transport-session.js";
import {
  createEnvelope,
  parseRunnerId,
} from "@/src/awop-protocol/contracts";
import { computePayloadDigest } from "@/src/awop-protocol/operation-identity";

function createMemoryOperationJournal(): OperationJournal {
  let persisted: string | undefined;
  return new OperationJournal({
    filePath: "runner-boundary-operation-journal.json",
    fileSystem: {
      async readFile(path: string): Promise<string> {
        void path;
        if (persisted === undefined) {
          throw Object.assign(new Error("missing"), { code: "ENOENT" });
        }
        return persisted;
      },
      async writeFile(_path: string, data: string): Promise<void> {
        persisted = data;
      },
      async mkdir(): Promise<void> {},
      async rename(): Promise<void> {},
      async unlink(): Promise<void> {},
    },
    now: () => 1_000,
  });
}

class MemoryCheckpointFileSystem implements CheckpointFileSystem {
  readonly files = new Map<string, string>();

  async readFile(path: string): Promise<string> {
    const data = this.files.get(path);
    if (data === undefined) {
      throw Object.assign(new Error("missing"), { code: "ENOENT" });
    }
    return data;
  }

  async writeFile(
    path: string,
    data: string,
    options: Readonly<{ encoding: "utf8"; flag: "wx"; mode: number }>,
  ): Promise<void> {
    void options;
    this.files.set(path, data);
  }

  async mkdir(
    path: string,
    options: Readonly<{ recursive: true }>,
  ): Promise<void> {
    void path;
    void options;
  }

  async rename(oldPath: string, newPath: string): Promise<void> {
    const data = this.files.get(oldPath);
    if (data === undefined) throw new Error("temporary checkpoint is missing");
    this.files.set(newPath, data);
    this.files.delete(oldPath);
  }

  async unlink(path: string): Promise<void> {
    this.files.delete(path);
  }
}

function createMemoryCheckpointStore(): CheckpointStore {
  const fileSystem = new MemoryCheckpointFileSystem();
  return new CheckpointStore({
    filePath: "runner-boundary-checkpoint.json",
    fileSystem,
    now: () => 0,
  });
}

function createLeaseLossCheckpointInput(
  context: RunnerLeaseLossCheckpointContext,
): RunnerLeaseLossCheckpointInput {
  return Object.freeze({
    taskId: context.taskId,
    executionId: context.executionId,
    runnerId: context.runnerId,
    sessionId: context.sessionId,
    restoreGeneration: context.restoreGeneration,
    internalPhase: "STOPPING",
    taskContract: Object.freeze({
      kind: context.kind,
      command: context.command,
      args: Object.freeze([...context.args]),
    }),
    evidence: Object.freeze([
      Object.freeze({
        kind: "LEASE_LOSS",
        reason: context.reason,
        deadlineAt: context.deadlineAt,
      }),
    ]),
    gitState: Object.freeze({
      baseCommit: "UNKNOWN",
      branch: "UNKNOWN",
      worktree: "UNKNOWN",
      status: "UNKNOWN" as const,
    }),
    commands: Object.freeze({
      completed: Object.freeze([]),
      pending: Object.freeze([
        Object.freeze({
          kind: context.kind,
          command: context.command,
          args: Object.freeze([...context.args]),
        }),
      ]),
      unconfirmedExternal: Object.freeze([]),
    }),
    summary: "Lease was lost while the task was running.",
    decisions: Object.freeze({
      stopReason: context.reason,
      shutdownDeadlineAt: context.deadlineAt,
    }),
    nextAction: "Reconcile the checkpoint before resuming.",
  });
}

const macOnly = process.platform !== "darwin"
  ? "requires macOS resource and OS boundaries"
  : false;

const GIT_ENV = {
  PATH: "/usr/bin:/bin:/usr/sbin:/sbin",
  GIT_CONFIG_GLOBAL: "/dev/null",
  GIT_CONFIG_NOSYSTEM: "1",
  GIT_TERMINAL_PROMPT: "0",
  LC_ALL: "C",
};

type Fixture = Readonly<{
  sandbox: string;
  repositoryRoot: string;
  worktreeRoot: string;
}>;

type OsBoundaryCalls = {
  start: number;
  ownedStart: number;
  inheritance: number;
};

type ProcessTreePids = Readonly<{
  childPid: number;
  grandchildPid: number;
}>;

function fixtureTempRoot(): string {
  const temporaryRoot = tmpdir();
  if (process.platform !== "darwin") return temporaryRoot;
  try {
    const canonicalRoot = realpathSync(temporaryRoot);
    if (canonicalRoot === "/private/var") return "/var";
    if (canonicalRoot.startsWith("/private/var/")) {
      return `/var/${canonicalRoot.slice("/private/var/".length)}`;
    }
  } catch {
    // Let mkdtempSync report an unavailable temporary directory.
  }
  return temporaryRoot;
}

function runGit(args: readonly string[], cwd: string): string {
  const result = spawnSync("git", args, {
    cwd,
    encoding: "utf8",
    env: GIT_ENV,
    stdio: ["ignore", "pipe", "pipe"],
  });
  assert.equal(result.status, 0, result.stderr);
  return result.stdout.trim();
}

function createFixture(): Fixture {
  const sandbox = mkdtempSync(join(fixtureTempRoot(), "awop-05-08-i1-"));
  const repositoryRoot = join(sandbox, "repository");
  const worktreeRoot = join(sandbox, "task-worktrees");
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

function binding(): Record<string, unknown> {
  return {
    repositoryRunnerBindingId: "binding-i1",
    projectId: "project-i1",
    repositoryId: "repository-i1",
    runnerId: "runner-i1",
    ownerUserId: "owner-i1",
    authorizedByUserId: "owner-i1",
    status: "ALLOWED",
    repositoryStatus: "ACTIVE",
    runnerStatus: "PAUSED",
    runnerBindingStatus: "ACTIVE",
  };
}

function repository(): Record<string, unknown> {
  return {
    projectId: "project-i1",
    repositoryId: "repository-i1",
    normalizedIdentifier: "https://github.com/acme/repository.git",
    baseBranch: "main",
    status: "ACTIVE",
  };
}

function prepareWorktree(
  fixture: Fixture,
  lifecycle: TaskWorktreeLifecycle,
  taskId: string,
) {
  lifecycle.prepare({
    taskId,
    binding: binding(),
    repository: repository(),
    localRoot: fixture.repositoryRoot,
    worktreeRoot: fixture.worktreeRoot,
  });
  return lifecycle.getExecutionBoundary(taskId);
}

function availableOsBoundary(calls?: OsBoundaryCalls): TaskExecutionOsBoundary {
  const boundary: TaskExecutionOsBoundary = {
    status: "AVAILABLE",
    fileBoundary: "ENFORCED",
    credentialBoundary: "ENFORCED",
    egressBoundary: "ENFORCED",
    descendantBoundary: "INHERIT",
    assertValid: () => undefined,
    assertTaskStartAllowed: () => {
      if (calls !== undefined) calls.start += 1;
    },
    start: (request) => {
      if (calls !== undefined) calls.ownedStart += 1;
      return startResourceLimitedProcessGroup(
        request.command,
        request.args,
        request.resourceGate,
        request.options,
      );
    },
    inheritForDescendant: () => {
      if (calls !== undefined) calls.inheritance += 1;
      return boundary;
    },
  };
  return Object.freeze(boundary);
}

function completeStopCapability() {
  return Object.freeze({
    observeDescendants: () => ({ status: "COMPLETE" as const, pids: [] }),
  });
}

function availableRunner(): RunnerAvailability {
  const availability = new RunnerAvailability({
    runnerId: "runner-i1",
    runnerName: "I1 fixture",
    ownerUserId: "owner-i1",
    ownerDisplayName: "I1 owner",
  });
  availability.applyCommand({
    commandId: "availability-i1",
    runnerId: "runner-i1",
    actorUserId: "owner-i1",
    expectedVersion: 0,
    toStatus: "AVAILABLE",
  });
  return availability;
}

function executionQueue() {
  return createRunnerExecutionSlotsQueue({
    credentialLifecycle: {
      runnerId: "runner-i1",
      inspect: async () => ({
        status: "AVAILABLE",
        runnerId: "runner-i1",
      }),
      authorizeOperation: async () => ({
        status: "AVAILABLE",
        runnerId: "runner-i1",
        accepted: true,
      }),
    },
    projectScopeAuthorization: {
      authorize: async () => true,
    },
    restoreGeneration: 1,
    principal: Object.freeze({ principal: "i1-fixture" }),
  });
}

function ownerPolicyResolver(
  overrides: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    resolve: (request: { kind: "AI_CLI" | "REPOSITORY_COMMAND" }) => ({
      sourceEnvironment: {
        AWOP_ALLOWED: "allowed-value",
        AWOP_SECRET: "secret-value",
        OPENAI_API_KEY: "provider-secret",
        HOME: "runner-owner-home",
        GIT_ASKPASS: "credential-helper",
        SSH_AUTH_SOCK: "runner-owner-agent",
      },
      allowedEnvironmentKeys: request.kind === "AI_CLI"
        ? ["AWOP_ALLOWED", "OPENAI_API_KEY"]
        : ["AWOP_ALLOWED"],
      egressPolicy: request.kind === "AI_CLI"
        ? createEgressPolicy({
          channel: "provider",
          allowedOrigins: ["https://provider.invalid"],
        })
        : createEgressPolicy({ channel: "repository" }),
      ...overrides,
    }),
  };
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
      // Cleanup is best effort after assertions have completed.
    }
  }
  try {
    runGit(["worktree", "prune"], fixture.repositoryRoot);
  } catch {
    // A failed cleanup must not hide the boundary assertion.
  }
  rmSync(fixture.sandbox, { force: true, recursive: true });
}

function inheritanceScript(): string {
  const grandchildScript = [
    "const fs = require('node:fs');",
    "fs.writeFileSync('grandchild.json', JSON.stringify({ cwd: process.cwd(), allowed: process.env.AWOP_ALLOWED ?? null, secretPresent: Object.hasOwn(process.env, 'AWOP_SECRET'), providerCredentialPresent: Object.hasOwn(process.env, 'OPENAI_API_KEY'), homePresent: Object.hasOwn(process.env, 'HOME') }));",
  ].join(" ");
  return [
    "const { spawnSync } = require('node:child_process');",
    "const fs = require('node:fs');",
    `const grandchild = spawnSync(process.execPath, ['-e', ${JSON.stringify(grandchildScript)}], { stdio: 'ignore' });`,
    "fs.writeFileSync('child.json', JSON.stringify({ cwd: process.cwd(), allowed: process.env.AWOP_ALLOWED ?? null, secretPresent: Object.hasOwn(process.env, 'AWOP_SECRET'), providerCredentialPresent: Object.hasOwn(process.env, 'OPENAI_API_KEY'), homePresent: Object.hasOwn(process.env, 'HOME'), grandchildStatus: grandchild.status }));",
    "process.exit(grandchild.status === 0 ? 0 : 1);",
  ].join(" ");
}

function processTreeScript(markerName: string): string {
  const grandchildScript = "setInterval(() => {}, 10_000);";
  return [
    "const { spawn } = require('node:child_process');",
    "const fs = require('node:fs');",
    `const markerName = ${JSON.stringify(markerName)};`,
    `const grandchild = spawn(process.execPath, ['-e', ${JSON.stringify(grandchildScript)}], { stdio: 'ignore' });`,
    "if (typeof grandchild.pid !== 'number') process.exit(2);",
    "fs.writeFileSync(markerName, JSON.stringify({ childPid: process.pid, grandchildPid: grandchild.pid }));",
    "setInterval(() => {}, 10_000);",
  ].join(" ");
}

function termIgnoringProcessTreeScript(markerName: string): string {
  const grandchildScript = [
    "process.on('SIGTERM', () => undefined);",
    "setInterval(() => {}, 10_000);",
  ].join(" ");
  return [
    "const { spawn } = require('node:child_process');",
    "const fs = require('node:fs');",
    "process.on('SIGTERM', () => undefined);",
    `const markerName = ${JSON.stringify(markerName)};`,
    `const grandchild = spawn(process.execPath, ['-e', ${JSON.stringify(grandchildScript)}], { stdio: 'ignore' });`,
    "if (typeof grandchild.pid !== 'number') process.exit(2);",
    "fs.writeFileSync(markerName, JSON.stringify({ childPid: process.pid, grandchildPid: grandchild.pid }));",
    "setInterval(() => {}, 10_000);",
  ].join(" ");
}

function isProcessTreePids(value: unknown): value is ProcessTreePids {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  const record = value as Record<string, unknown>;
  return (
    typeof record.childPid === "number" &&
    Number.isSafeInteger(record.childPid) &&
    record.childPid > 0 &&
    typeof record.grandchildPid === "number" &&
    Number.isSafeInteger(record.grandchildPid) &&
    record.grandchildPid > 0
  );
}

async function waitForProcessTreeMarker(
  worktreePath: string,
  markerName: string,
): Promise<ProcessTreePids> {
  const deadline = Date.now() + 2_000;
  while (Date.now() < deadline) {
    try {
      const marker: unknown = JSON.parse(
        readFileSync(join(worktreePath, markerName), "utf8"),
      );
      if (isProcessTreePids(marker)) return marker;
    } catch {
      // The marker is written only after both processes have been spawned.
    }
    await new Promise<void>((resolveResult) => setTimeout(resolveResult, 10));
  }
  assert.fail("process-tree-fixture-did-not-start");
}

async function assertProcessTreeGone(
  processes: ProcessTreePids,
): Promise<void> {
  const deadline = Date.now() + 2_000;
  while (
    (isProcessAlive(processes.childPid) || isProcessAlive(processes.grandchildPid)) &&
    Date.now() < deadline
  ) {
    await new Promise<void>((resolveResult) => setTimeout(resolveResult, 20));
  }
  assert.equal(isProcessAlive(processes.childPid), false);
  assert.equal(isProcessAlive(processes.grandchildPid), false);
}

async function flushAsyncWork(): Promise<void> {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    await new Promise<void>((resolveResult) => setImmediate(resolveResult));
  }
}

function assertSafeTaskResult(result: unknown, fixture: Fixture): void {
  const serialized = JSON.stringify(result) ?? "";
  assert.equal(serialized.includes(fixture.sandbox), false);
  assert.equal(serialized.includes("childPid"), false);
  assert.equal(serialized.includes("grandchildPid"), false);
}

let defaultGatePromise: Promise<ResourceLimitGate> | undefined;

function defaultGate(): Promise<ResourceLimitGate> {
  defaultGatePromise ??= createResourceLimitGate(createResourcePolicy({
    executionTimeoutMs: 1_000,
  }));
  return defaultGatePromise;
}

class IngressCredentialGate implements RunnerTransportCredentialGate {
  readonly runnerId = parseRunnerId("runner-i1");
  available = true;

  async inspect(restoreGeneration: unknown): Promise<unknown> {
    assert.equal(restoreGeneration, 1);
    return Object.freeze({
      status: this.available ? "AVAILABLE" : "PAUSED",
      runnerId: this.runnerId,
      reauthenticationRequired: !this.available,
    });
  }

  async authorizeOperation(
    operation: unknown,
    restoreGeneration: unknown,
  ): Promise<unknown> {
    assert.equal(operation, "TASK");
    assert.equal(restoreGeneration, 1);
    return Object.freeze({
      status: this.available ? "AVAILABLE" : "PAUSED",
      runnerId: this.runnerId,
      accepted: this.available,
      reauthenticationRequired: !this.available,
    });
  }
}

class IngressChannel implements RunnerTransportChannel {
  readonly sent: RunnerTransportMessage[] = [];
  closed = false;

  send(message: RunnerTransportMessage): void {
    if (this.closed) throw new Error("closed-channel");
    this.sent.push(message);
  }

  close(): void {
    this.closed = true;
  }
}

class IngressConnector implements RunnerTransportConnector {
  readonly channels: IngressChannel[] = [];

  async connect(
    input: RunnerTransportConnectRequest,
  ): Promise<RunnerTransportConnectResponse> {
    assert.equal(input.runnerId, "runner-i1");
    const channel = new IngressChannel();
    this.channels.push(channel);
    return Object.freeze({
      channel,
      schemaVersion: 1,
      principal: Symbol("ingress-server-principal"),
    });
  }
}

class IngressProjectScope
  implements RunnerTransportProjectScopeAuthorizationPort
{
  allowed = true;
  readonly requests: unknown[] = [];

  async authorize(value: unknown): Promise<unknown> {
    this.requests.push(value);
    if (!this.allowed || typeof value !== "object" || value === null) {
      return Object.freeze({ outcome: "DENIED" });
    }
    const projectId = Reflect.get(value, "projectId");
    const operationKey = Reflect.get(value, "operationKey");
    return Object.freeze({
      outcome: "ALLOWED",
      recordProjectId: projectId,
      operationKey,
      restoreGeneration: 1,
    });
  }
}

type IngressScheduledTimer = Readonly<{
  dueAt: number;
  callback: () => void;
}>;

class IngressClock implements RunnerHeartbeatLeaseClock {
  nowValue = 0;
  #nextTimerId = 1;
  readonly #timers = new Map<number, IngressScheduledTimer>();

  now(): number {
    return this.nowValue;
  }

  setTimeout(
    callback: () => void,
    delayMs: number,
  ): RunnerHeartbeatLeaseTimer {
    const timerId = this.#nextTimerId++;
    this.#timers.set(timerId, {
      dueAt: this.nowValue + delayMs,
      callback,
    });
    return timerId;
  }

  clearTimeout(timer: RunnerHeartbeatLeaseTimer): void {
    if (typeof timer === "number") this.#timers.delete(timer);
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

let ingressCommandSequence = 0;

type IngressCommandKind = "AI_CLI" | "REPOSITORY_COMMAND";

type AuthenticatedTaskCommandOptions = Readonly<{
  projectId?: string;
  repositoryId?: string;
  command?: string;
  operationId?: string;
  providerPermissionEnvelope?: unknown;
}>;

type RunnerTaskHarness = Readonly<{
  ingress: RunnerTaskIngress;
  session: RunnerTransportSession;
  credential: IngressCredentialGate;
  projectScope: IngressProjectScope;
  checkpointWrites: readonly RunnerLeaseLossCheckpointInput[];
  checkpointStore: CheckpointStore;
}>;

async function authenticatedTaskCommand(
  session: RunnerTransportSession,
  taskId: string,
  executionId: string,
  kind: IngressCommandKind | "CANCEL",
  args: readonly string[] = ["-e", "process.exit(0)"],
  options: AuthenticatedTaskCommandOptions = {},
): Promise<Record<string, unknown>> {
  const projectId = options.projectId ?? "project-i1";
  const repositoryId = options.repositoryId ?? "repository-i1";
  const command = options.command ?? process.execPath;
  const providerPermissionEnvelope = options.providerPermissionEnvelope ?? (
    kind === "AI_CLI"
      ? Object.freeze({
        projectId,
        runnerOwnerUserId: "owner-i1",
        providerId: "provider-i1",
        adapterId: "adapter-i1",
        accountId: "account-i1",
        snapshot: Object.freeze({
          outcome: "ALLOWED",
          projectId,
          runnerOwnerUserId: "owner-i1",
          providerId: "provider-i1",
          adapterId: "adapter-i1",
          accountId: "account-i1",
          projectProviderPermissionId: "project-permission-i1",
          runnerProviderAccountPermissionId: "account-permission-i1",
          policyVersion: Object.freeze({
            projectPermissionVersion: 1,
            runnerOwnerPermissionVersion: 1,
          }),
          policyVersionKey: "project:1;owner:1",
        }),
      })
      : undefined
  );
  const payload = kind === "CANCEL"
    ? Object.freeze({ kind })
    : Object.freeze({
      kind,
      command,
      args: Object.freeze([...args]),
      ...(providerPermissionEnvelope === undefined
        ? {}
        : { providerPermissionEnvelope }),
  });
  ingressCommandSequence += 1;
  const operationId = options.operationId ?? `operation-i1-${ingressCommandSequence}`;
  const commandId = `command-i1-${ingressCommandSequence}`;
  const envelope = createEnvelope({
    operationId,
    payloadDigest: await computePayloadDigest(payload),
    restoreGeneration: 1,
    runnerId: "runner-i1",
    commandId,
    projectId,
    taskId,
    executionId,
    payload,
  });
  const currentSession = session.currentSession;
  assert.ok(currentSession);
  return Object.freeze({
    sessionId: currentSession.sessionId,
    kind: "command",
    envelope,
    scope: Object.freeze({
      projectId,
      repositoryId,
      operationKey: "TASK_EXECUTE",
      record: Object.freeze({
        projectId,
        repositoryId,
        taskId,
        executionId,
      }),
    }),
  });
}

async function createExecutor(
  gate: unknown,
  lifecycle: TaskWorktreeLifecycle,
  overrides: Record<string, unknown> = {},
  worktreeOverrides: ReadonlyMap<string, unknown> = new Map(),
  taskInputResolver: unknown = {
    resolve: ({ taskId }: { taskId: string }) => worktreeOverrides.has(taskId)
      ? worktreeOverrides.get(taskId)
      : lifecycle.getExecutionBoundary(taskId),
  },
  heartbeatClock?: RunnerHeartbeatLeaseClock,
  operationJournal: OperationJournal = createMemoryOperationJournal(),
  sessionId?: string,
  leaseLossCheckpointWriter?: RunnerLeaseLossCheckpointWriter,
  leaseLossCheckpointInputFactory?: RunnerLeaseLossCheckpointInputFactory,
): Promise<RunnerTaskHarness> {
  const credential = new IngressCredentialGate();
  const projectScope = new IngressProjectScope();
  const connector = new IngressConnector();
  const checkpointWrites: RunnerLeaseLossCheckpointInput[] = [];
  const checkpointStore = createMemoryCheckpointStore();
  const checkpointInputFactory = leaseLossCheckpointInputFactory ?? {
    create: createLeaseLossCheckpointInput,
  };
  const session = new RunnerTransportSession({
    controlServerOrigin: "https://control.runner.integration.test",
    protocol: "wss",
    restoreGeneration: 1,
    credentialLifecycle: credential,
    projectScopeAuthorization: projectScope,
    connector,
    createSessionId: () => sessionId ?? `ingress-session-${++ingressCommandSequence}`,
  });
  const ingress = createLocalRunnerComposition({
    transport: session,
    boundaryOptions: {
      resourceGate: gate,
      osBoundary: availableOsBoundary(),
      stopCapability: completeStopCapability(),
      runnerAvailability: availableRunner(),
      executionSlotsQueue: executionQueue(),
      ownerPolicyResolver: ownerPolicyResolver(),
      providerPermissionGate: createRunnerProviderPermissionGate(),
      providerPermissionRevocationMonitor: {
        readCurrent: () => Object.freeze({
          outcome: "ALLOWED",
          projectId: "project-i1",
          runnerOwnerUserId: "owner-i1",
          providerId: "provider-i1",
          adapterId: "adapter-i1",
          accountId: "account-i1",
          projectProviderPermissionId: "project-permission-i1",
          runnerProviderAccountPermissionId: "account-permission-i1",
          policyVersion: Object.freeze({
            projectPermissionVersion: 1,
            runnerOwnerPermissionVersion: 1,
          }),
          policyVersionKey: "project:1;owner:1",
        }),
        waitForRevocation: () => new Promise<never>(() => undefined),
      },
      providerPermissionStatePort: {
        applyProviderPermissionRevocation: () => Object.freeze({
          outcome: "STOP_WAITING",
          transaction: "COMMITTED",
        }),
      },
      ...overrides,
    },
    taskInputResolver,
    operationJournal,
    ...(heartbeatClock === undefined
      ? {}
      : {
        heartbeatLease: {
          clock: heartbeatClock,
          checkpointWriter: leaseLossCheckpointWriter ?? {
            save: (input: RunnerLeaseLossCheckpointInput) => {
              checkpointWrites.push(input);
              return checkpointStore.save(input);
            },
          },
          checkpointInputFactory,
        },
      }),
  });
  await ingress.connect();
  return Object.freeze({
    ingress,
    session,
    credential,
    projectScope,
    checkpointWrites,
    checkpointStore,
  });
}

test("replays a durable Result after rebuilding the Runner ingress and rejects a durable payload mismatch", async () => {
  const fixture = createFixture();
  const lifecycle = new TaskWorktreeLifecycle();
  const taskId = "task-i1-durable-replay";
  const executionId = "execution-i1-durable-replay";
  const operationId = "operation-i1-durable-replay";
  const journalRoot = mkdtempSync(join(fixtureTempRoot(), "awop-05-08-r5-replay-"));
  const journalPath = join(journalRoot, "state", "operation-journal.json");
  const sessionId = "ingress-r5-durable-replay-session";
  let firstExecutor: RunnerTaskHarness | undefined;
  let secondExecutor: RunnerTaskHarness | undefined;
  let mismatchExecutor: RunnerTaskHarness | undefined;
  try {
    const gate = await defaultGate();
    prepareWorktree(fixture, lifecycle, taskId);
    let firstResolverCalls = 0;
    firstExecutor = await createExecutor(
      gate,
      lifecycle,
      {},
      new Map(),
      {
        resolve: ({ taskId: resolvedTaskId }: { taskId: string }) => {
          firstResolverCalls += 1;
          return lifecycle.getExecutionBoundary(resolvedTaskId);
        },
      },
      undefined,
      new OperationJournal({ filePath: journalPath }),
      sessionId,
    );
    const message = await authenticatedTaskCommand(
      firstExecutor.session,
      taskId,
      executionId,
      "REPOSITORY_COMMAND",
      ["-e", "process.exit(0)"],
      { operationId },
    );
    const firstResult = await executeLocalRunnerTask(firstExecutor.ingress, message);
    assert.equal(firstResolverCalls, 1);
    assertSafeTaskResult(firstResult, fixture);
    const persistedBeforeReplay = readFileSync(journalPath, "utf8");

    let secondResolverCalls = 0;
    secondExecutor = await createExecutor(
      gate,
      lifecycle,
      {},
      new Map(),
      {
        resolve: ({ taskId: resolvedTaskId }: { taskId: string }) => {
          secondResolverCalls += 1;
          return lifecycle.getExecutionBoundary(resolvedTaskId);
        },
      },
      undefined,
      new OperationJournal({ filePath: journalPath }),
      sessionId,
    );
    const replay = await executeLocalRunnerTask(secondExecutor.ingress, message);
    assert.deepEqual(replay, firstResult);
    assert.equal(secondResolverCalls, 0);
    assert.equal(readFileSync(journalPath, "utf8"), persistedBeforeReplay);

    let mismatchResolverCalls = 0;
    mismatchExecutor = await createExecutor(
      gate,
      lifecycle,
      {},
      new Map(),
      {
        resolve: ({ taskId: resolvedTaskId }: { taskId: string }) => {
          mismatchResolverCalls += 1;
          return lifecycle.getExecutionBoundary(resolvedTaskId);
        },
      },
      undefined,
      new OperationJournal({ filePath: journalPath }),
      sessionId,
    );
    const mismatchedMessage = await authenticatedTaskCommand(
      mismatchExecutor.session,
      taskId,
      executionId,
      "REPOSITORY_COMMAND",
      ["-e", "process.exit(1)"],
      { operationId },
    );
    await assert.rejects(
      () => executeLocalRunnerTask(mismatchExecutor!.ingress, mismatchedMessage),
      (error: unknown) => {
        assert.ok(error instanceof OperationJournalError);
        assert.equal(error.code, "OPERATION_JOURNAL_PAYLOAD_MISMATCH");
        return true;
      },
    );
    assert.equal(mismatchResolverCalls, 0);
    assert.equal(readFileSync(journalPath, "utf8"), persistedBeforeReplay);
  } finally {
    if (mismatchExecutor !== undefined) await mismatchExecutor.ingress.dispose();
    if (secondExecutor !== undefined) await secondExecutor.ingress.dispose();
    if (firstExecutor !== undefined) await firstExecutor.ingress.dispose();
    cleanupFixture(fixture, lifecycle, [taskId]);
    rmSync(journalRoot, { force: true, recursive: true });
  }
});

test("does not rerun an existing STARTED or UNKNOWN Journal operation", async () => {
  const lifecycle = new TaskWorktreeLifecycle();
  const journalRoot = mkdtempSync(join(fixtureTempRoot(), "awop-05-08-r5-recovery-"));
  try {
    const gate = await defaultGate();
    for (const scenario of ["STARTED", "UNKNOWN"] as const) {
      const taskId = `task-i1-${scenario.toLowerCase()}-recovery`;
      const executionId = `execution-i1-${scenario.toLowerCase()}-recovery`;
      const operationId = `operation-i1-${scenario.toLowerCase()}-recovery`;
      const journal = new OperationJournal({
        filePath: join(journalRoot, `${scenario.toLowerCase()}.json`),
      });
      const args = ["-e", "process.exit(0)"];
      let resolverCalls = 0;
      let executor: RunnerTaskHarness | undefined;
      try {
        executor = await createExecutor(
          gate,
          lifecycle,
          {},
          new Map(),
          {
            resolve: ({ taskId: resolvedTaskId }: { taskId: string }) => {
              resolverCalls += 1;
              return lifecycle.getExecutionBoundary(resolvedTaskId);
            },
          },
          undefined,
          journal,
          `ingress-r5-${scenario.toLowerCase()}-session`,
        );
        const currentSession = executor.session.currentSession;
        assert.ok(currentSession);
        const payload = Object.freeze({
          kind: "REPOSITORY_COMMAND" as const,
          command: process.execPath,
          args: Object.freeze([...args]),
        });
        await journal.recordIntent({
          operationId,
          payloadDigest: await computePayloadDigest(payload),
          taskId,
          executionId,
          sessionId: currentSession.sessionId,
          restoreGeneration: currentSession.restoreGeneration,
          status: "RECEIVED",
          operationKind: "COMMAND",
          intent: Object.freeze({ action: "EXECUTE" }),
          preState: Object.freeze({ phase: "BEFORE_SIDE_EFFECT" }),
        });
        if (scenario === "UNKNOWN") {
          await journal.recordResult(operationId, {
            status: "UNKNOWN",
            result: Object.freeze({
              taskId,
              kind: "REPOSITORY_COMMAND",
              status: "COMPLETED",
              started: true,
              exitCode: 0,
              signal: null,
              timedOut: false,
              stop: null,
            }),
            postState: Object.freeze({ phase: "UNKNOWN" }),
            notificationStatus: "NOT_NOTIFIED",
          });
        }

        const result = await executeLocalRunnerTask(
          executor.ingress,
          await authenticatedTaskCommand(
            executor.session,
            taskId,
            executionId,
            "REPOSITORY_COMMAND",
            args,
            { operationId },
          ),
        );
        assert.equal(result.status, "DISABLED");
        assert.equal(result.reason, "process-start-rejected");
        assert.equal(result.started, false);
        assert.equal(resolverCalls, 0);
        const record = await journal.get(operationId);
        assert.ok(record);
        assert.equal(record.status, scenario);
        if (scenario === "STARTED") {
          assert.equal(record.result, undefined);
        } else {
          assert.equal(
            typeof record.result === "object" && record.result !== null
              ? Reflect.get(record.result, "status")
              : undefined,
            "COMPLETED",
          );
        }
      } finally {
        if (executor !== undefined) await executor.ingress.dispose();
      }
    }
  } finally {
    rmSync(journalRoot, { force: true, recursive: true });
  }
});

test("runs authenticated Task ingress from the lifetime entrypoint", {
  skip: macOnly,
}, async () => {
  const fixture = createFixture();
  const lifecycle = new TaskWorktreeLifecycle();
  const taskId = "task-i1-main-lifetime";
  const executionId = "execution-i1-main-lifetime";
  try {
    const gate = await createResourceLimitGate(createResourcePolicy({
      executionTimeoutMs: 1_000,
    }));
    const boundary = prepareWorktree(fixture, lifecycle, taskId);
    const credential = new IngressCredentialGate();
    const projectScope = new IngressProjectScope();
    const connector = new IngressConnector();
    const operationJournal = createMemoryOperationJournal();
    const session = new RunnerTransportSession({
      controlServerOrigin: "https://control.runner.integration.test",
      protocol: "wss",
      restoreGeneration: 1,
      credentialLifecycle: credential,
      projectScopeAuthorization: projectScope,
      connector,
      createSessionId: () => `main-lifetime-session-${++ingressCommandSequence}`,
    });
    let compositionOptionsCalls = 0;
    let lifecycleRuns = 0;
    let observedResult: TaskExecutionResult | undefined;
    let observedCancellation: TaskExecutionResult | undefined;
    let observedProcesses: ProcessTreePids | undefined;
    const adapter: RunnerMainLifecycleAdapter = {
      createIngressOptions: () => {
        compositionOptionsCalls += 1;
        return Object.freeze({
          transport: session,
          boundaryOptions: Object.freeze({
            resourceGate: gate,
            osBoundary: availableOsBoundary(),
            stopCapability: completeStopCapability(),
            runnerAvailability: availableRunner(),
            executionSlotsQueue: executionQueue(),
            ownerPolicyResolver: ownerPolicyResolver(),
          }),
          taskInputResolver: Object.freeze({
            resolve: ({ taskId: resolvedTaskId }: { taskId: string }) =>
              lifecycle.getExecutionBoundary(resolvedTaskId),
          }),
          operationJournal,
        });
      },
      run: async (handlers) => {
        lifecycleRuns += 1;
        const execution = handlers.receiveCommand(
          await authenticatedTaskCommand(
            session,
            taskId,
            executionId,
            "REPOSITORY_COMMAND",
            ["-e", processTreeScript("main-lifetime-process-tree.json")],
          ),
        );
        if (gate.status !== "ENABLED") {
          observedResult = await execution;
          return;
        }
        observedProcesses = await waitForProcessTreeMarker(
          boundary.worktreePath,
          "main-lifetime-process-tree.json",
        );
        assert.equal(isProcessAlive(observedProcesses.childPid), true);
        assert.equal(isProcessAlive(observedProcesses.grandchildPid), true);
        observedCancellation = await handlers.receiveCommand(
          await authenticatedTaskCommand(
            session,
            taskId,
            executionId,
            "CANCEL",
          ),
        );
        observedResult = await execution;
      },
    };

    await runRunnerMain(adapter);

    assert.equal(compositionOptionsCalls, 1);
    assert.equal(lifecycleRuns, 1);
    assert.ok(observedResult);
    assertSafeTaskResult(observedResult, fixture);
    if (gate.status !== "ENABLED") {
      assert.equal(observedResult.status, "DISABLED");
      assert.equal(observedResult.started, false);
      assert.equal(existsSync(join(boundary.worktreePath, "child.json")), false);
      return;
    }

    assert.ok(observedCancellation);
    assert.ok(observedProcesses);
    assert.equal(observedResult.status, "CANCELED");
    assert.equal(observedResult.started, true);
    assert.equal(observedResult.stop?.status, "SAFE_STOP");
    assert.equal(observedCancellation.status, "CANCELED");
    assert.equal(observedCancellation.stop?.status, "SAFE_STOP");
    await assertProcessTreeGone(observedProcesses);
  } finally {
    cleanupFixture(fixture, lifecycle, [taskId]);
  }
});

test("routes AI CLI and Repository commands through one inherited boundary", {
  skip: macOnly,
}, async () => {
  const fixture = createFixture();
  const lifecycle = new TaskWorktreeLifecycle();
  const taskIds = ["task-i1-ai-cli", "task-i1-repository-command"];
  try {
    const gate = await defaultGate();
    const osBoundaryCalls: OsBoundaryCalls = { start: 0, ownedStart: 0, inheritance: 0 };
    const executor = await createExecutor(gate, lifecycle, {
      osBoundary: availableOsBoundary(osBoundaryCalls),
    });
    const policies = [
      {
        kind: "AI_CLI" as const,
      },
      {
        kind: "REPOSITORY_COMMAND" as const,
      },
    ];

    for (const [index, policy] of policies.entries()) {
      const taskId = taskIds[index] ?? "task-i1-unknown";
      const boundary = prepareWorktree(fixture, lifecycle, taskId);
      const message = await authenticatedTaskCommand(
        executor.session,
        taskId,
        `execution-${taskId}`,
        policy.kind,
        ["-e", inheritanceScript()],
      );
      const result = await executeLocalRunnerTask(executor.ingress, message);
      const replay = await executeLocalRunnerTask(executor.ingress, message);
      assert.deepEqual(replay, result);

      if (gate.status !== "ENABLED") {
        assert.equal(result.status, "DISABLED");
        assert.equal(result.started, false);
        assert.equal(existsSync(join(boundary.worktreePath, "child.json")), false);
        continue;
      }

      assert.equal(result.status, "COMPLETED");
      assert.equal(result.started, true);
      assert.deepEqual(JSON.parse(readFileSync(join(boundary.worktreePath, "child.json"), "utf8")), {
        cwd: boundary.worktreePath,
        allowed: "allowed-value",
        secretPresent: false,
        providerCredentialPresent: policy.kind === "AI_CLI",
        homePresent: false,
        grandchildStatus: 0,
      });
      assert.deepEqual(JSON.parse(readFileSync(join(boundary.worktreePath, "grandchild.json"), "utf8")), {
        cwd: boundary.worktreePath,
        allowed: "allowed-value",
        secretPresent: false,
        providerCredentialPresent: policy.kind === "AI_CLI",
        homePresent: false,
      });
      assert.equal(JSON.stringify(result).includes(fixture.sandbox), false);
      assert.equal(JSON.stringify(result).includes("secret-value"), false);
    }
    if (gate.status === "ENABLED") {
      assert.equal(osBoundaryCalls.start, policies.length);
      assert.equal(osBoundaryCalls.ownedStart, policies.length);
      assert.equal(osBoundaryCalls.inheritance, policies.length);
    }
  } finally {
    cleanupFixture(fixture, lifecycle, taskIds);
  }
});

test("rejects unauthenticated, stale, revoked, unauthorized, and crossed Task Commands before resolution", async () => {
  const fixture = createFixture();
  const lifecycle = new TaskWorktreeLifecycle();
  const taskIds = [
    "task-i1-unauthenticated",
    "task-i1-stale",
    "task-i1-revoked",
    "task-i1-unauthorized",
    "task-i1-crossed",
  ];
  try {
    const gate = await defaultGate();
    for (const taskId of taskIds) prepareWorktree(fixture, lifecycle, taskId);

    const unauthenticated = await createExecutor(gate, lifecycle);
    const unauthenticatedMessage = await authenticatedTaskCommand(
      unauthenticated.session,
      taskIds[0] ?? "task-i1-unauthenticated",
      "execution-i1-unauthenticated",
      "REPOSITORY_COMMAND",
    );
    await unauthenticated.session.disconnect();
    await assert.rejects(
      () => executeLocalRunnerTask(unauthenticated.ingress, unauthenticatedMessage),
      (error: unknown) => {
        assert.ok(error instanceof RunnerTransportError);
        assert.equal(error.code, "SESSION_NOT_CONNECTED");
        return true;
      },
    );

    const stale = await createExecutor(gate, lifecycle);
    const staleMessage = await authenticatedTaskCommand(
      stale.session,
      taskIds[1] ?? "task-i1-stale",
      "execution-i1-stale",
      "REPOSITORY_COMMAND",
    );
    await stale.ingress.connect();
    await assert.rejects(
      () => executeLocalRunnerTask(stale.ingress, staleMessage),
      (error: unknown) => {
        assert.ok(error instanceof RunnerTransportError);
        assert.equal(error.code, "STALE_SESSION");
        return true;
      },
    );

    const revoked = await createExecutor(gate, lifecycle);
    const revokedMessage = await authenticatedTaskCommand(
      revoked.session,
      taskIds[2] ?? "task-i1-revoked",
      "execution-i1-revoked",
      "REPOSITORY_COMMAND",
    );
    revoked.credential.available = false;
    await assert.rejects(
      () => executeLocalRunnerTask(revoked.ingress, revokedMessage),
      (error: unknown) => {
        assert.ok(error instanceof RunnerTransportError);
        assert.equal(error.code, "CREDENTIAL_UNAVAILABLE");
        return true;
      },
    );

    const unauthorized = await createExecutor(gate, lifecycle);
    const unauthorizedMessage = await authenticatedTaskCommand(
      unauthorized.session,
      taskIds[3] ?? "task-i1-unauthorized",
      "execution-i1-unauthorized",
      "REPOSITORY_COMMAND",
    );
    unauthorized.projectScope.allowed = false;
    await assert.rejects(
      () => executeLocalRunnerTask(unauthorized.ingress, unauthorizedMessage),
      (error: unknown) => {
        assert.ok(error instanceof RunnerTransportError);
        assert.equal(error.code, "PROJECT_SCOPE_DENIED");
        return true;
      },
    );

    let resolverCalls = 0;
    const crossed = await createExecutor(
      gate,
      lifecycle,
      {},
      new Map(),
      {
        resolve: ({ taskId }: { taskId: string }) => {
          resolverCalls += 1;
          return lifecycle.getExecutionBoundary(taskId);
        },
      },
    );
    const crossedMessage = await authenticatedTaskCommand(
      crossed.session,
      taskIds[4] ?? "task-i1-crossed",
      "execution-i1-crossed",
      "REPOSITORY_COMMAND",
    );
    const crossedScope = crossedMessage.scope;
    assert.ok(typeof crossedScope === "object" && crossedScope !== null);
    const crossedRecord = Reflect.get(crossedScope, "record");
    assert.ok(typeof crossedRecord === "object" && crossedRecord !== null);
    const crossedMessageWithOtherExecution = Object.freeze({
      ...crossedMessage,
      scope: Object.freeze({
        ...crossedScope,
        record: Object.freeze({
          ...crossedRecord,
          executionId: "execution-i1-other",
        }),
      }),
    });
    await assert.rejects(
      () => executeLocalRunnerTask(crossed.ingress, crossedMessageWithOtherExecution),
      (error: unknown) => {
        assert.ok(error instanceof RunnerTransportError);
        assert.equal(error.code, "INVALID_MESSAGE");
        return true;
      },
    );
    assert.equal(resolverCalls, 0);
    assert.deepEqual(crossed.ingress.activeTaskIds(), []);
  } finally {
    cleanupFixture(fixture, lifecycle, taskIds);
  }
});

test("reuses an Execution only when its complete authenticated identity matches", async () => {
  const fixture = createFixture();
  const lifecycle = new TaskWorktreeLifecycle();
  const taskId = "task-i1-execution-identity";
  const executionId = "execution-i1-execution-identity";
  let executor: RunnerTaskHarness | undefined;
  try {
    const gate = await defaultGate();
    prepareWorktree(fixture, lifecycle, taskId);
    let releaseResolver: () => void = () => undefined;
    const resolverReleased = new Promise<void>((resolve) => {
      releaseResolver = resolve;
    });
    let resolverCalls = 0;
    executor = await createExecutor(
      gate,
      lifecycle,
      {},
      new Map(),
      {
        resolve: async ({ taskId: resolvedTaskId }: { taskId: string }) => {
          resolverCalls += 1;
          await resolverReleased;
          return lifecycle.getExecutionBoundary(resolvedTaskId);
        },
      },
    );

    const originalArgs = ["-e", "process.exit(0)"];
    const originalMessage = await authenticatedTaskCommand(
      executor.session,
      taskId,
      executionId,
      "REPOSITORY_COMMAND",
      originalArgs,
    );
    const originalExecution = executeLocalRunnerTask(
      executor.ingress,
      originalMessage,
    );
    for (let attempt = 0; attempt < 20 && resolverCalls === 0; attempt += 1) {
      await new Promise<void>((resolve) => setImmediate(resolve));
    }
    assert.equal(resolverCalls, 1);

    const inFlightMismatch = await executeLocalRunnerTask(
      executor.ingress,
      await authenticatedTaskCommand(
        executor.session,
        taskId,
        executionId,
        "REPOSITORY_COMMAND",
        ["-e", "process.exit(1)"],
      ),
    );
    assert.equal(inFlightMismatch.status, "DISABLED");
    assert.equal(inFlightMismatch.reason, "execution-authorization-denied");
    assert.equal(resolverCalls, 1);

    releaseResolver();
    const originalResult = await originalExecution;
    assert.equal(originalResult.taskId, taskId);
    assert.equal(resolverCalls, 1);

    const mismatches: readonly Readonly<{
      taskId?: string;
      kind?: IngressCommandKind;
      args?: readonly string[];
      options?: AuthenticatedTaskCommandOptions;
    }>[] = [
      { options: { projectId: "project-i1-other" } },
      { options: { repositoryId: "repository-i1-other" } },
      { taskId: "task-i1-execution-identity-other" },
      { kind: "AI_CLI" },
      { options: { command: "/usr/bin/true" } },
      { args: ["-e", "process.exit(1)"] },
    ];
    for (const mismatch of mismatches) {
      const result = await executeLocalRunnerTask(
        executor.ingress,
        await authenticatedTaskCommand(
          executor.session,
          mismatch.taskId ?? taskId,
          executionId,
          mismatch.kind ?? "REPOSITORY_COMMAND",
          mismatch.args ?? originalArgs,
          mismatch.options,
        ),
      );
      assert.equal(result.status, "DISABLED");
      assert.equal(result.reason, "execution-authorization-denied");
      assert.equal(result.started, false);
      assertSafeTaskResult(result, fixture);
    }
    assert.equal(resolverCalls, 1);
  } finally {
    if (executor !== undefined) await executor.ingress.dispose();
    cleanupFixture(fixture, lifecycle, [taskId]);
  }
});

test("stops the complete process group on timeout and cancel", {
  skip: macOnly,
}, async () => {
  const fixture = createFixture();
  const lifecycle = new TaskWorktreeLifecycle();
  const taskIds = ["task-i1-timeout", "task-i1-cancel"];
  try {
    const gate = await defaultGate();
    if (gate.status !== "ENABLED") {
      prepareWorktree(fixture, lifecycle, taskIds[0] ?? "task-i1-timeout");
      const executor = await createExecutor(gate, lifecycle);
      const result = await executeLocalRunnerTask(executor.ingress, await authenticatedTaskCommand(
        executor.session,
        taskIds[0] ?? "task-i1-timeout",
        "execution-task-i1-timeout",
        "REPOSITORY_COMMAND",
        ["-e", "setInterval(() => {}, 10_000)"],
      ));
      assert.equal(result.status, "DISABLED");
      assert.equal(result.started, false);
      return;
    }

    const timeoutTaskId = taskIds[0] ?? "task-i1-timeout";
    const timeoutBoundary = prepareWorktree(fixture, lifecycle, timeoutTaskId);
    const timeoutExecutor = await createExecutor(gate, lifecycle);
    const timeoutMarker = "timeout-process-tree.json";
    const timeoutExecution = executeLocalRunnerTask(timeoutExecutor.ingress, await authenticatedTaskCommand(
      timeoutExecutor.session,
      timeoutTaskId,
      "execution-task-i1-timeout",
      "REPOSITORY_COMMAND",
      ["-e", processTreeScript(timeoutMarker)],
    ));
    const timeoutProcesses = await waitForProcessTreeMarker(
      timeoutBoundary.worktreePath,
      timeoutMarker,
    );
    assert.equal(isProcessAlive(timeoutProcesses.childPid), true);
    assert.equal(isProcessAlive(timeoutProcesses.grandchildPid), true);
    const timeoutResult = await timeoutExecution;
    assert.equal(timeoutResult.status, "TIMED_OUT");
    assert.equal(timeoutResult.timedOut, true);
    assert.equal(timeoutResult.stop?.status, "SAFE_STOP");
    assertSafeTaskResult(timeoutResult, fixture);
    await assertProcessTreeGone(timeoutProcesses);

    const cancelTaskId = taskIds[1] ?? "task-i1-cancel";
    const cancelBoundary = prepareWorktree(fixture, lifecycle, cancelTaskId);
    const cancelExecutor = await createExecutor(gate, lifecycle);
    const cancelMarker = "cancel-process-tree.json";
    const execution = executeLocalRunnerTask(cancelExecutor.ingress, await authenticatedTaskCommand(
      cancelExecutor.session,
      cancelTaskId,
      "execution-task-i1-cancel",
      "AI_CLI",
      ["-e", processTreeScript(cancelMarker)],
    ));
    const cancelProcesses = await waitForProcessTreeMarker(
      cancelBoundary.worktreePath,
      cancelMarker,
    );
    assert.equal(isProcessAlive(cancelProcesses.childPid), true);
    assert.equal(isProcessAlive(cancelProcesses.grandchildPid), true);
    for (let attempt = 0; attempt < 20 && cancelExecutor.ingress.activeTaskIds().length === 0; attempt += 1) {
      await new Promise<void>((resolveResult) => setImmediate(resolveResult));
    }
    assert.deepEqual(cancelExecutor.ingress.activeTaskIds(), [cancelTaskId]);
    const mismatchedCancellation = await executeLocalRunnerTask(
      cancelExecutor.ingress,
      await authenticatedTaskCommand(
        cancelExecutor.session,
        cancelTaskId,
        "execution-task-i1-cancel-stale",
        "CANCEL",
      ),
    );
    assert.equal(mismatchedCancellation.status, "DISABLED");
    assert.equal(mismatchedCancellation.reason, "execution-authorization-denied");
    assert.equal(isProcessAlive(cancelProcesses.childPid), true);
    assert.equal(isProcessAlive(cancelProcesses.grandchildPid), true);
    const cancellation = await executeLocalRunnerTask(cancelExecutor.ingress, await authenticatedTaskCommand(
      cancelExecutor.session,
      cancelTaskId,
      "execution-task-i1-cancel",
      "CANCEL",
    ));
    const cancelResult = await execution;
    assert.equal(cancelResult.status, "CANCELED");
    assert.equal(cancelResult.timedOut, false);
    assert.equal(cancelResult.stop?.status, "SAFE_STOP");
    assertSafeTaskResult(cancelResult, fixture);
    await assertProcessTreeGone(cancelProcesses);
    assert.deepEqual(cancellation, cancelResult);
  } finally {
    cleanupFixture(fixture, lifecycle, taskIds);
  }
});

test("checkpoints and stops the same process group after 60 seconds of Lease renewal loss", {
  skip: macOnly,
}, async () => {
  const fixture = createFixture();
  const lifecycle = new TaskWorktreeLifecycle();
  const taskId = "task-i1-lease-loss";
  const operationId = "operation-i1-lease-loss";
  let executor: RunnerTaskHarness | undefined;
  try {
    const gate = await defaultGate();
    if (gate.status !== "ENABLED") return;
    const boundary = prepareWorktree(fixture, lifecycle, taskId);
    const clock = new IngressClock();
    const journal = createMemoryOperationJournal();
    executor = await createExecutor(
      gate,
      lifecycle,
      {},
      new Map(),
      undefined,
      clock,
      journal,
    );
    const marker = "lease-loss-process-tree.json";
    const execution = executeLocalRunnerTask(executor.ingress, await authenticatedTaskCommand(
      executor.session,
      taskId,
      "execution-task-i1-lease-loss",
      "REPOSITORY_COMMAND",
      ["-e", processTreeScript(marker)],
      { operationId },
    ));
    const processes = await waitForProcessTreeMarker(boundary.worktreePath, marker);
    assert.equal(isProcessAlive(processes.childPid), true);
    assert.equal(isProcessAlive(processes.grandchildPid), true);

    executor.projectScope.allowed = false;
    for (let elapsed = 10_000; elapsed <= 50_000; elapsed += 10_000) {
      clock.advance(10_000);
      await flushAsyncWork();
      assert.equal(isProcessAlive(processes.childPid), true);
      assert.equal(isProcessAlive(processes.grandchildPid), true);
      assert.deepEqual(executor.checkpointWrites, []);
    }

    clock.advance(10_000);
    await flushAsyncWork();

    const result = await execution;
    assert.equal(result.status, "INTERRUPTED");
    assert.equal(result.timedOut, false);
    assert.equal(result.stop?.status, "SAFE_STOP");
    assert.equal(result.stop?.signal, "SIGTERM");
    assertSafeTaskResult(result, fixture);
    assert.equal(executor.checkpointWrites.length, 1);
    const checkpointInput = executor.checkpointWrites[0];
    assert.ok(checkpointInput);
    assert.equal(checkpointInput.taskId, taskId);
    assert.equal(checkpointInput.executionId, "execution-task-i1-lease-loss");
    assert.equal(checkpointInput.runnerId, "runner-i1");
    assert.equal(checkpointInput.sessionId, executor.session.currentSession?.sessionId);
    assert.equal(checkpointInput.restoreGeneration, 1);
    assert.equal(checkpointInput.internalPhase, "STOPPING");
    assert.deepEqual(checkpointInput.gitState, {
      baseCommit: "UNKNOWN",
      branch: "UNKNOWN",
      worktree: "UNKNOWN",
      status: "UNKNOWN",
    });
    assert.deepEqual(checkpointInput.decisions, {
      stopReason: "LEASE_RENEWAL_FAILED",
      shutdownDeadlineAt: 90_000,
    });
    const checkpoint = await executor.checkpointStore.read();
    assert.ok(checkpoint);
    assert.equal(checkpoint.schemaVersion, 1);
    assert.equal(checkpoint.checksum.startsWith("sha256:"), true);
    assert.equal(checkpoint.taskId, taskId);
    assert.equal(checkpoint.executionId, "execution-task-i1-lease-loss");
    assert.deepEqual(checkpoint.decisions, checkpointInput.decisions);
    const journalRecord = await journal.get(operationId);
    assert.ok(journalRecord);
    assert.equal(journalRecord.status, "UNKNOWN");
    assert.equal(
      typeof journalRecord.result === "object" && journalRecord.result !== null
        ? Reflect.get(journalRecord.result, "status")
        : undefined,
      "INTERRUPTED",
    );
    await assertProcessTreeGone(processes);

    executor.projectScope.allowed = true;
    const rejected = await executeLocalRunnerTask(
      executor.ingress,
      await authenticatedTaskCommand(
        executor.session,
        "task-i1-after-lease-loss",
        "execution-task-i1-after-lease-loss",
        "REPOSITORY_COMMAND",
      ),
    );
    assert.equal(rejected.status, "DISABLED");
    assert.equal(rejected.reason, "runner-receipt-disabled");
  } finally {
    if (executor !== undefined) await executor.ingress.dispose();
    cleanupFixture(fixture, lifecycle, [taskId]);
  }
});

test("forces a TERM-ignoring process only after the Checkpoint shutdown deadline", {
  skip: macOnly,
}, async () => {
  const fixture = createFixture();
  const lifecycle = new TaskWorktreeLifecycle();
  const taskId = "task-i1-lease-loss-force";
  let executor: RunnerTaskHarness | undefined;
  try {
    const gate = await defaultGate();
    if (gate.status !== "ENABLED") return;
    const boundary = prepareWorktree(fixture, lifecycle, taskId);
    const clock = new IngressClock();
    let checkpointCalls = 0;
    const pendingCheckpoint = new Promise<void>(() => undefined);
    executor = await createExecutor(
      gate,
      lifecycle,
      {},
      new Map(),
      undefined,
      clock,
      undefined,
      undefined,
      {
        save: () => {
          checkpointCalls += 1;
          return pendingCheckpoint;
        },
      },
    );
    const marker = "lease-loss-force-process-tree.json";
    const execution = executeLocalRunnerTask(
      executor.ingress,
      await authenticatedTaskCommand(
        executor.session,
        taskId,
        "execution-task-i1-lease-loss-force",
        "REPOSITORY_COMMAND",
        ["-e", termIgnoringProcessTreeScript(marker)],
      ),
    );
    const processes = await waitForProcessTreeMarker(boundary.worktreePath, marker);

    executor.projectScope.allowed = false;
    for (let elapsed = 10_000; elapsed <= 60_000; elapsed += 10_000) {
      clock.advance(10_000);
      await flushAsyncWork();
    }
    assert.equal(checkpointCalls, 1);
    assert.equal(isProcessAlive(processes.childPid), true);
    assert.equal(isProcessAlive(processes.grandchildPid), true);

    clock.advance(29_999);
    await flushAsyncWork();
    assert.equal(isProcessAlive(processes.childPid), true);
    assert.equal(isProcessAlive(processes.grandchildPid), true);

    clock.advance(1);
    await flushAsyncWork();
    const result = await execution;
    assert.equal(result.status, "INTERRUPTED");
    assert.equal(result.stop?.status, "SAFE_STOP");
    assert.equal(result.stop?.signal, "SIGKILL");
    await assertProcessTreeGone(processes);
  } finally {
    if (executor !== undefined) await executor.ingress.dispose();
    cleanupFixture(fixture, lifecycle, [taskId]);
  }
});

test("interrupts an old Session Execution and rejects receipt until reconciliation", {
  skip: macOnly,
}, async () => {
  const fixture = createFixture();
  const lifecycle = new TaskWorktreeLifecycle();
  const taskId = "task-i1-session-change";
  const executionId = "execution-i1-session-change";
  const operationId = "operation-i1-session-change";
  let executor: RunnerTaskHarness | undefined;
  try {
    const gate = await defaultGate();
    if (gate.status !== "ENABLED") return;
    const boundary = prepareWorktree(fixture, lifecycle, taskId);
    const clock = new IngressClock();
    const journal = createMemoryOperationJournal();
    executor = await createExecutor(
      gate,
      lifecycle,
      {},
      new Map(),
      undefined,
      clock,
      journal,
    );
    const initialSessionId = executor.session.currentSession?.sessionId;
    assert.ok(initialSessionId);
    const marker = "session-change-process-tree.json";
    const execution = executeLocalRunnerTask(
      executor.ingress,
      await authenticatedTaskCommand(
        executor.session,
        taskId,
        executionId,
        "REPOSITORY_COMMAND",
        ["-e", processTreeScript(marker)],
        { operationId },
      ),
    );
    const processes = await waitForProcessTreeMarker(boundary.worktreePath, marker);

    await executor.ingress.connect();
    await flushAsyncWork();

    const rejected = await executeLocalRunnerTask(
      executor.ingress,
      await authenticatedTaskCommand(
        executor.session,
        "task-i1-before-reconciliation",
        "execution-i1-before-reconciliation",
        "REPOSITORY_COMMAND",
      ),
    );
    assert.equal(rejected.status, "DISABLED");
    assert.equal(rejected.reason, "runner-receipt-disabled");

    const result = await execution;
    assert.equal(result.status, "INTERRUPTED");
    assert.equal(result.stop?.status, "SAFE_STOP");
    assert.equal(executor.checkpointWrites.length, 1);
    const checkpointInput = executor.checkpointWrites[0];
    assert.ok(checkpointInput);
    assert.equal(checkpointInput.taskId, taskId);
    assert.equal(checkpointInput.executionId, executionId);
    assert.equal(checkpointInput.runnerId, "runner-i1");
    assert.equal(checkpointInput.sessionId, initialSessionId);
    assert.equal(checkpointInput.restoreGeneration, 1);
    assert.equal(checkpointInput.internalPhase, "STOPPING");
    assert.deepEqual(checkpointInput.decisions, {
      stopReason: "SESSION_CHANGED",
      shutdownDeadlineAt: 30_000,
    });
    const checkpoint = await executor.checkpointStore.read();
    assert.ok(checkpoint);
    assert.equal(checkpoint.schemaVersion, 1);
    assert.equal(checkpoint.taskId, taskId);
    assert.equal(checkpoint.executionId, executionId);
    assert.equal(checkpoint.sessionId, initialSessionId);
    assert.deepEqual(checkpoint.decisions, checkpointInput.decisions);
    const journalRecord = await journal.get(operationId);
    assert.ok(journalRecord);
    assert.equal(journalRecord.status, "UNKNOWN");
    assert.equal(
      typeof journalRecord.result === "object" && journalRecord.result !== null
        ? Reflect.get(journalRecord.result, "status")
        : undefined,
      "INTERRUPTED",
    );
    await assertProcessTreeGone(processes);
  } finally {
    if (executor !== undefined) await executor.ingress.dispose();
    cleanupFixture(fixture, lifecycle, [taskId]);
  }
});

test("reopens the same Task ingress only after reconnect observation succeeds", {
  skip: macOnly,
}, async () => {
  const fixture = createFixture();
  const lifecycle = new TaskWorktreeLifecycle();
  const taskId = "task-i1-reconnect-ingress";
  const executionId = "execution-i1-reconnect-old";
  const operationId = "operation-i1-reconnect-old";
  const newExecutionId = "execution-i1-reconnect-new";
  let executor: RunnerTaskHarness | undefined;
  try {
    const gate = await defaultGate();
    if (gate.status !== "ENABLED") return;
    const boundary = prepareWorktree(fixture, lifecycle, taskId);
    const clock = new IngressClock();
    const journal = createMemoryOperationJournal();
    let remoteStatus: "OBSERVED" | "UNCONFIRMED" = "UNCONFIRMED";
    const checkpointInputFactory: RunnerLeaseLossCheckpointInputFactory = {
      create: (context) => {
        const record = lifecycle.get(taskId);
        assert.ok(record);
        const base = createLeaseLossCheckpointInput(context);
        return {
          ...base,
          gitState: {
            baseCommit: record.baseCommit,
            branch: record.branchName,
            worktree: record.worktreePath,
            status: "DIRTY" as const,
          },
          commands: {
            completed: [],
            pending: [],
            unconfirmedExternal: [
              { operationId: "operation-i1-reconnect-remote", kind: "GIT_EXTERNAL" },
            ],
          },
        };
      },
    };
    executor = await createExecutor(
      gate,
      lifecycle,
      {},
      new Map(),
      undefined,
      clock,
      journal,
      undefined,
      undefined,
      checkpointInputFactory,
    );

    const marker = "reconnect-ingress-process-tree.json";
    const execution = executeLocalRunnerTask(
      executor.ingress,
      await authenticatedTaskCommand(
        executor.session,
        taskId,
        executionId,
        "REPOSITORY_COMMAND",
        ["-e", processTreeScript(marker)],
        { operationId },
      ),
    );
    const processes = await waitForProcessTreeMarker(boundary.worktreePath, marker);
    const oldSessionId = executor.session.currentSession?.sessionId;
    assert.ok(oldSessionId);

    executor.projectScope.allowed = false;
    clock.advance(60_000);
    await flushAsyncWork();
    const interrupted = await execution;
    assert.equal(interrupted.status, "INTERRUPTED");
    assert.equal(interrupted.stop?.status, "SAFE_STOP");
    await assertProcessTreeGone(processes);

    executor.projectScope.allowed = true;
    const beforeReconnect = await executeLocalRunnerTask(
      executor.ingress,
      await authenticatedTaskCommand(
        executor.session,
        "task-i1-reconnect-before",
        "execution-i1-reconnect-before",
        "REPOSITORY_COMMAND",
      ),
    );
    assert.equal(beforeReconnect.status, "DISABLED");
    assert.equal(beforeReconnect.reason, "runner-receipt-disabled");

    const reconciler = createRunnerReconnectReconciler({
      transport: executor.session,
      taskIngress: executor.ingress,
      checkpointStore: executor.checkpointStore,
      operationJournal: journal,
      worktree: lifecycle,
      localGit: {
        observe: ({ checkpoint }) => checkpoint,
      },
      executionStopper: {
        stopAndConfirm: () => ({ stopped: true }),
      },
      remoteOperations: {
        observe: ({ operations }) => {
          assert.equal(operations.length, 1);
          return { status: remoteStatus };
        },
      },
      createExecutionId: () => newExecutionId,
    });

    const reconnectRequest = {
      taskId,
      previousSessionId: oldSessionId,
      previousExecutionId: executionId,
      restoreGeneration: 1,
    };
    const unconfirmed = await reconciler.reconnect(reconnectRequest);
    assert.equal(unconfirmed.outcome, "WAITING");
    if (unconfirmed.outcome === "WAITING") {
      assert.equal(unconfirmed.reason, "REMOTE_OPERATION_UNCONFIRMED");
      assert.equal(unconfirmed.taskReceiptAllowed, false);
    }
    assert.equal(reconciler.taskReceiptAllowed, false);

    const whileWaiting = await executeLocalRunnerTask(
      executor.ingress,
      await authenticatedTaskCommand(
        executor.session,
        "task-i1-reconnect-waiting",
        "execution-i1-reconnect-waiting",
        "REPOSITORY_COMMAND",
      ),
    );
    assert.equal(whileWaiting.status, "DISABLED");
    assert.equal(whileWaiting.reason, "runner-receipt-disabled");

    remoteStatus = "OBSERVED";
    const resumed = await reconciler.reconnect(reconnectRequest);
    assert.equal(resumed.outcome, "RESUMED");
    if (resumed.outcome !== "RESUMED") return;
    assert.equal(resumed.executionId, newExecutionId);
    assert.equal(resumed.taskReceiptAllowed, true);
    assert.equal(reconciler.taskReceiptAllowed, true);
    assert.equal(executor.ingress.isTaskReceiptAllowed(), true);

    const resumedExecution = await executeLocalRunnerTask(
      executor.ingress,
      await authenticatedTaskCommand(
        executor.session,
        taskId,
        newExecutionId,
        "REPOSITORY_COMMAND",
      ),
    );
    assert.equal(resumedExecution.status, "COMPLETED");
  } finally {
    if (executor !== undefined) await executor.ingress.dispose();
    cleanupFixture(fixture, lifecycle, [taskId]);
  }
});

test("does not stop a new Execution for an old Lease-loss notification", {
  skip: macOnly,
}, async () => {
  const fixture = createFixture();
  const lifecycle = new TaskWorktreeLifecycle();
  const taskId = "task-i1-old-lease-notification";
  const executionId = "execution-i1-new-lease-notification";
  let executor: RunnerTaskHarness | undefined;
  try {
    const gate = await defaultGate();
    if (gate.status !== "ENABLED") return;
    const boundary = prepareWorktree(fixture, lifecycle, taskId);
    const clock = new IngressClock();
    executor = await createExecutor(gate, lifecycle, {}, new Map(), undefined, clock);
    const marker = "old-lease-notification-process-tree.json";
    const execution = executeLocalRunnerTask(
      executor.ingress,
      await authenticatedTaskCommand(
        executor.session,
        taskId,
        executionId,
        "REPOSITORY_COMMAND",
        ["-e", processTreeScript(marker)],
      ),
    );
    const processes = await waitForProcessTreeMarker(boundary.worktreePath, marker);
    assert.equal(isProcessAlive(processes.childPid), true);
    assert.equal(isProcessAlive(processes.grandchildPid), true);
    assert.deepEqual(executor.ingress.activeTaskIds(), [taskId]);

    const heartbeatLease = executor.ingress.heartbeatLease;
    assert.ok(heartbeatLease);
    heartbeatLease.startLease({
      projectId: "project-i1",
      repositoryId: "repository-i1",
      taskId,
      executionId: "execution-i1-old-lease-notification",
    });
    executor.projectScope.allowed = false;
    clock.advance(10_000);
    await flushAsyncWork();

    assert.equal(isProcessAlive(processes.childPid), true);
    assert.equal(isProcessAlive(processes.grandchildPid), true);
    assert.deepEqual(executor.ingress.activeTaskIds(), [taskId]);

    executor.projectScope.allowed = true;
    const cancellation = await executeLocalRunnerTask(
      executor.ingress,
      await authenticatedTaskCommand(
        executor.session,
        taskId,
        executionId,
        "CANCEL",
      ),
    );
    const result = await execution;
    assert.equal(cancellation.status, "CANCELED");
    assert.equal(result.status, "CANCELED");
    assert.equal(result.stop?.status, "SAFE_STOP");
    await assertProcessTreeGone(processes);
  } finally {
    if (executor !== undefined) await executor.ingress.dispose();
    cleanupFixture(fixture, lifecycle, [taskId]);
  }
});

test("does not start a task when Worktree, credential, egress, Resource, or OS gates are unavailable", {
  skip: macOnly,
}, async () => {
  const fixture = createFixture();
  const lifecycle = new TaskWorktreeLifecycle();
  const taskIds = [
    "task-i1-forged-worktree",
    "task-i1-credential",
    "task-i1-egress",
    "task-i1-resource",
    "task-i1-os",
    "task-i1-provider-credential",
    "task-i1-owner-policy",
  ];
  try {
    const gate = await defaultGate();
    const boundary = prepareWorktree(fixture, lifecycle, taskIds[0] ?? "task-i1-forged-worktree");
    const repositoryPolicy = createEgressPolicy({ channel: "repository" });
    const forgedWorktree = Object.freeze({
      ...boundary,
      worktreePath: fixture.sandbox,
    });
    const cases: readonly Readonly<{
      label: string;
      taskId: string;
      kind: IngressCommandKind;
      args?: readonly string[];
      overrides?: Record<string, unknown>;
      worktreeOverride?: unknown;
    }>[] = [
      {
        label: "forged-worktree",
        taskId: taskIds[0] ?? "task-i1-forged-worktree",
        kind: "REPOSITORY_COMMAND",
        args: ["-e", "require('node:fs').writeFileSync('started', 'yes')"],
        worktreeOverride: forgedWorktree,
      },
      {
        label: "credential-environment",
        taskId: taskIds[1] ?? "task-i1-credential",
        kind: "REPOSITORY_COMMAND",
        overrides: {
          ownerPolicyResolver: {
            resolve: () => ({
              sourceEnvironment: { HOME: "runner-owner-home" },
              allowedEnvironmentKeys: ["HOME"],
              egressPolicy: repositoryPolicy,
            }),
          },
        },
      },
      {
        label: "egress-channel",
        taskId: taskIds[2] ?? "task-i1-egress",
        kind: "REPOSITORY_COMMAND",
        overrides: {
          ownerPolicyResolver: ownerPolicyResolver({
            egressPolicy: createEgressPolicy({ channel: "provider" }),
          }),
        },
      },
      {
        label: "resource-gate",
        taskId: taskIds[3] ?? "task-i1-resource",
        kind: "REPOSITORY_COMMAND",
        overrides: { resourceGate: undefined },
      },
      {
        label: "os-boundary",
        taskId: taskIds[4] ?? "task-i1-os",
        kind: "AI_CLI",
        overrides: { osBoundary: undefined },
      },
      {
        label: "repository-provider-credential",
        taskId: taskIds[5] ?? "task-i1-provider-credential",
        kind: "REPOSITORY_COMMAND",
        overrides: {
          ownerPolicyResolver: {
            resolve: () => ({
              sourceEnvironment: { OPENAI_API_KEY: "provider-secret" },
              allowedEnvironmentKeys: ["OPENAI_API_KEY"],
              egressPolicy: repositoryPolicy,
            }),
          },
        },
      },
      {
        label: "owner-policy-unavailable",
        taskId: taskIds[6] ?? "task-i1-owner-policy",
        kind: "REPOSITORY_COMMAND",
        overrides: { ownerPolicyResolver: { resolve: () => undefined } },
      },
    ];

    for (const testCase of cases) {
      prepareWorktree(fixture, lifecycle, testCase.taskId);
      const worktreeOverrides = testCase.worktreeOverride === undefined
        ? new Map<string, unknown>()
        : new Map([[testCase.taskId, testCase.worktreeOverride]]);
      const executor = await createExecutor(
        gate,
        lifecycle,
        testCase.overrides,
        worktreeOverrides,
      );
      const result = await executeLocalRunnerTask(executor.ingress,
        await authenticatedTaskCommand(
          executor.session,
          testCase.taskId,
          `execution-${testCase.taskId}`,
          testCase.kind,
          testCase.args,
        ),
      );
      assert.equal(result.status, "DISABLED");
      assert.equal(result.started, false);
      assert.equal(result.stop, null);
      if (testCase.label === "credential-environment" || testCase.label === "repository-provider-credential") {
        assert.equal(result.reason, "credential-environment-unavailable");
      }
      if (testCase.label === "egress-channel") {
        assert.equal(result.reason, "egress-policy-unavailable");
      }
      if (testCase.label === "owner-policy-unavailable") {
        assert.equal(result.reason, "owner-policy-unavailable");
      }
      assert.equal(JSON.stringify(result).includes(fixture.sandbox), false);
      assert.equal(JSON.stringify(result).includes("secret-value"), false);
    }
    assert.equal(existsSync(join(boundary.worktreePath, "started")), false);
  } finally {
    cleanupFixture(fixture, lifecycle, taskIds);
  }
});
