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
import { isProcessAlive } from "@/src/local-runner/process-group.js";
import {
  cancelLocalRunnerTask,
  createTaskExecutionBoundary,
  executeLocalRunnerTask,
  type TaskExecutionBoundary,
  type TaskExecutionOsBoundary,
} from "@/src/local-runner/main.js";
import {
  createResourceLimitGate,
  createResourcePolicy,
  startResourceLimitedProcessGroup,
  type ResourceLimitGate,
} from "@/src/local-runner/resource-limits.js";
import { RunnerAvailability } from "@/src/local-runner/runner-availability.js";
import { TaskWorktreeLifecycle } from "@/src/local-runner/task-worktree-lifecycle.js";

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

function taskInput(
  taskId: string,
  kind: "AI_CLI" | "REPOSITORY_COMMAND",
  worktree: unknown,
  overrides: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    taskId,
    kind,
    command: process.execPath,
    args: ["-e", "process.exit(0)"],
    executionScope: {
      projectId: "project-i1",
      repositoryId: "repository-i1",
      taskId,
      record: { projectId: "project-i1", taskId },
    },
    worktree,
    ...overrides,
  };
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

function createExecutor(
  gate: unknown,
  overrides: Record<string, unknown> = {},
): TaskExecutionBoundary {
  return createTaskExecutionBoundary({
    resourceGate: gate,
    osBoundary: availableOsBoundary(),
    stopCapability: completeStopCapability(),
    runnerAvailability: availableRunner(),
    executionSlotsQueue: executionQueue(),
    ownerPolicyResolver: ownerPolicyResolver(),
    ...overrides,
  });
}

test("routes AI CLI and Repository commands through one inherited boundary", {
  skip: macOnly,
}, async () => {
  const fixture = createFixture();
  const lifecycle = new TaskWorktreeLifecycle();
  const taskIds = ["task-i1-ai-cli", "task-i1-repository-command"];
  try {
    const gate = await defaultGate();
    const osBoundaryCalls: OsBoundaryCalls = { start: 0, ownedStart: 0, inheritance: 0 };
    const executor = createExecutor(gate, {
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
      const result = await executeLocalRunnerTask(executor, taskInput(
        taskId,
        policy.kind,
        boundary,
        { args: ["-e", inheritanceScript()] },
      ));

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

test("stops the complete process group on timeout and cancel", {
  skip: macOnly,
}, async () => {
  const fixture = createFixture();
  const lifecycle = new TaskWorktreeLifecycle();
  const taskIds = ["task-i1-timeout", "task-i1-cancel"];
  try {
    const gate = await defaultGate();
    if (gate.status !== "ENABLED") {
      const boundary = prepareWorktree(fixture, lifecycle, taskIds[0] ?? "task-i1-timeout");
      const executor = createExecutor(gate);
      const result = await executeLocalRunnerTask(executor, taskInput(
        taskIds[0] ?? "task-i1-timeout",
        "REPOSITORY_COMMAND",
        boundary,
        { args: ["-e", "setInterval(() => {}, 10_000)"] },
      ));
      assert.equal(result.status, "DISABLED");
      assert.equal(result.started, false);
      return;
    }

    const timeoutTaskId = taskIds[0] ?? "task-i1-timeout";
    const timeoutBoundary = prepareWorktree(fixture, lifecycle, timeoutTaskId);
    const timeoutExecutor = createExecutor(gate);
    const timeoutMarker = "timeout-process-tree.json";
    const timeoutExecution = executeLocalRunnerTask(timeoutExecutor, taskInput(
      timeoutTaskId,
      "REPOSITORY_COMMAND",
      timeoutBoundary,
      { args: ["-e", processTreeScript(timeoutMarker)] },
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
    const cancelExecutor = createExecutor(gate);
    const cancelMarker = "cancel-process-tree.json";
    const execution = executeLocalRunnerTask(cancelExecutor, taskInput(
      cancelTaskId,
      "AI_CLI",
      cancelBoundary,
      { args: ["-e", processTreeScript(cancelMarker)] },
    ));
    const cancelProcesses = await waitForProcessTreeMarker(
      cancelBoundary.worktreePath,
      cancelMarker,
    );
    assert.equal(isProcessAlive(cancelProcesses.childPid), true);
    assert.equal(isProcessAlive(cancelProcesses.grandchildPid), true);
    for (let attempt = 0; attempt < 20 && cancelExecutor.activeTaskIds().length === 0; attempt += 1) {
      await new Promise<void>((resolveResult) => setImmediate(resolveResult));
    }
    assert.deepEqual(cancelExecutor.activeTaskIds(), [cancelTaskId]);
    const cancellation = await cancelLocalRunnerTask(cancelExecutor, cancelTaskId);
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
    const baseOptions = {
      resourceGate: gate,
      osBoundary: availableOsBoundary(),
      stopCapability: completeStopCapability(),
      ownerPolicyResolver: ownerPolicyResolver(),
      runnerAvailability: availableRunner(),
      executionSlotsQueue: executionQueue(),
    };
    const repositoryPolicy = createEgressPolicy({ channel: "repository" });
    const cases: readonly [string, TaskExecutionBoundary, Record<string, unknown>][] = [
      [
        "forged-worktree",
        createTaskExecutionBoundary(baseOptions),
        taskInput(taskIds[0] ?? "task-i1-forged-worktree", "REPOSITORY_COMMAND", Object.freeze({
          ...boundary,
          worktreePath: fixture.sandbox,
        }), { args: ["-e", "require('node:fs').writeFileSync('started', 'yes')"] }),
      ],
      [
        "credential-environment",
        createTaskExecutionBoundary({
          ...baseOptions,
          ownerPolicyResolver: {
            resolve: () => ({
              sourceEnvironment: { HOME: "runner-owner-home" },
              allowedEnvironmentKeys: ["HOME"],
              egressPolicy: repositoryPolicy,
            }),
          },
        }),
        taskInput(
          taskIds[1] ?? "task-i1-credential",
          "REPOSITORY_COMMAND",
          prepareWorktree(fixture, lifecycle, taskIds[1] ?? "task-i1-credential"),
        ),
      ],
      [
        "egress-channel",
        createTaskExecutionBoundary({
          ...baseOptions,
          ownerPolicyResolver: ownerPolicyResolver({
            egressPolicy: createEgressPolicy({ channel: "provider" }),
          }),
        }),
        taskInput(
          taskIds[2] ?? "task-i1-egress",
          "REPOSITORY_COMMAND",
          prepareWorktree(fixture, lifecycle, taskIds[2] ?? "task-i1-egress"),
        ),
      ],
      [
        "resource-gate",
        createTaskExecutionBoundary({
          ...baseOptions,
          resourceGate: undefined,
        }),
        taskInput(
          taskIds[3] ?? "task-i1-resource",
          "REPOSITORY_COMMAND",
          prepareWorktree(fixture, lifecycle, taskIds[3] ?? "task-i1-resource"),
        ),
      ],
      [
        "os-boundary",
        createTaskExecutionBoundary({
          ...baseOptions,
          osBoundary: undefined,
        }),
        taskInput(
          taskIds[4] ?? "task-i1-os",
          "AI_CLI",
          prepareWorktree(fixture, lifecycle, taskIds[4] ?? "task-i1-os"),
        ),
      ],
      [
        "repository-provider-credential",
        createTaskExecutionBoundary({
          ...baseOptions,
          ownerPolicyResolver: {
            resolve: () => ({
              sourceEnvironment: { OPENAI_API_KEY: "provider-secret" },
              allowedEnvironmentKeys: ["OPENAI_API_KEY"],
              egressPolicy: repositoryPolicy,
            }),
          },
        }),
        taskInput(
          taskIds[5] ?? "task-i1-provider-credential",
          "REPOSITORY_COMMAND",
          prepareWorktree(fixture, lifecycle, taskIds[5] ?? "task-i1-provider-credential"),
        ),
      ],
      [
        "owner-policy-unavailable",
        createTaskExecutionBoundary({
          ...baseOptions,
          ownerPolicyResolver: { resolve: () => undefined },
        }),
        taskInput(
          taskIds[6] ?? "task-i1-owner-policy",
          "REPOSITORY_COMMAND",
          prepareWorktree(fixture, lifecycle, taskIds[6] ?? "task-i1-owner-policy"),
        ),
      ],
    ];

    for (const [label, executor, input] of cases) {
      const result = await executeLocalRunnerTask(executor, input);
      assert.equal(result.status, "DISABLED");
      assert.equal(result.started, false);
      assert.equal(result.stop, null);
      if (label === "credential-environment" || label === "repository-provider-credential") {
        assert.equal(result.reason, "credential-environment-unavailable");
      }
      if (label === "egress-channel") {
        assert.equal(result.reason, "egress-policy-unavailable");
      }
      if (label === "owner-policy-unavailable") {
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
