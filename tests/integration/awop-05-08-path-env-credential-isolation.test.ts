import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import {
  startIsolatedProcessGroup,
  stopProcessGroup,
} from "@/src/local-runner/process-group.js";
import {
  createTaskProcessIsolationPolicy,
  PROCESS_ISOLATION_PATH_INVALID_CODE,
  PROCESS_ISOLATION_POLICY_INVALID_CODE,
  PROCESS_ISOLATION_WORKTREE_INVALID_CODE,
  ProcessIsolationError,
  resolveTaskProcessPath,
} from "@/src/local-runner/process-isolation.js";
import {
  TASK_WORKTREE_LIFECYCLE_TERMINAL_CODE,
  TaskWorktreeLifecycle,
  TaskWorktreeLifecycleError,
} from "@/src/local-runner/task-worktree-lifecycle.js";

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
  outsideRoot: string;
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
  const sandbox = mkdtempSync(join(fixtureTempRoot(), "awop-05-08-c1-"));
  const repositoryRoot = join(sandbox, "repository");
  const worktreeRoot = join(sandbox, "task-worktrees");
  const outsideRoot = join(sandbox, "outside");
  mkdirSync(repositoryRoot);
  mkdirSync(worktreeRoot);
  mkdirSync(outsideRoot);

  runGit(["init", "-q"], repositoryRoot);
  runGit(["checkout", "-qb", "main"], repositoryRoot);
  writeFileSync(join(repositoryRoot, "fixture.txt"), "source\n", "utf8");
  runGit(["add", "fixture.txt"], repositoryRoot);
  runGit(
    [
      "-c",
      "user.name=AWOP Test",
      "-c",
      "user.email=awop-test@example.invalid",
      "commit",
      "-qm",
      "source",
    ],
    repositoryRoot,
  );
  runGit(
    ["remote", "add", "origin", "git@github.com:acme/repository.git"],
    repositoryRoot,
  );
  writeFileSync(join(outsideRoot, "outside-marker.txt"), "outside\n", "utf8");

  return Object.freeze({
    sandbox,
    repositoryRoot,
    worktreeRoot,
    outsideRoot,
  });
}

function binding(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    repositoryRunnerBindingId: "binding-1",
    projectId: "project-1",
    repositoryId: "repository-1",
    runnerId: "runner-1",
    ownerUserId: "owner-1",
    authorizedByUserId: "owner-1",
    status: "ALLOWED",
    repositoryStatus: "ACTIVE",
    runnerStatus: "PAUSED",
    runnerBindingStatus: "ACTIVE",
    ...overrides,
  };
}

function repository(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    projectId: "project-1",
    repositoryId: "repository-1",
    normalizedIdentifier: "https://github.com/acme/repository.git",
    baseBranch: "main",
    status: "ACTIVE",
    ...overrides,
  };
}

function lifecycleInput(fixture: Fixture, taskId: string): Record<string, unknown> {
  return {
    taskId,
    binding: binding(),
    repository: repository(),
    localRoot: fixture.repositoryRoot,
    worktreeRoot: fixture.worktreeRoot,
  };
}

function expectLifecycleCode(code: string): (error: unknown) => boolean {
  return (error: unknown): boolean => {
    assert.ok(error instanceof TaskWorktreeLifecycleError);
    assert.equal(error.code, code);
    return true;
  };
}

function expectIsolationCode(code: string): (error: unknown) => boolean {
  return (error: unknown): boolean => {
    assert.ok(error instanceof ProcessIsolationError);
    assert.equal(error.code, code);
    return true;
  };
}

function collectChildOutput(child: ReturnType<typeof startIsolatedProcessGroup>): Promise<string> {
  const stdout = child.stdout;
  if (!stdout) return Promise.reject(new Error("child-output-unavailable"));
  stdout.setEncoding("utf8");
  return new Promise<string>((resolveResult, rejectResult) => {
    let output = "";
    const onData = (chunk: Buffer | string) => {
      output += chunk.toString();
    };
    const onError = () => {
      stdout.removeListener("data", onData);
      rejectResult(new Error("child-output-failed"));
    };
    const onClose = () => {
      stdout.removeListener("data", onData);
      stdout.removeListener("error", onError);
      resolveResult(output);
    };
    stdout.on("data", onData);
    stdout.once("error", onError);
    child.once("close", onClose);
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
      runGit(
        ["worktree", "remove", "--force", record.worktreePath],
        fixture.repositoryRoot,
      );
    } catch {
      // Cleanup is best effort after the assertions have completed.
    }
  }
  try {
    runGit(["worktree", "prune"], fixture.repositoryRoot);
  } catch {
    // A failed cleanup must not hide the isolation assertion result.
  }
  rmSync(fixture.sandbox, { force: true, recursive: true });
}

test("pins cwd and explicit environment through a child and grandchild process", async () => {
  const fixture = createFixture();
  const lifecycle = new TaskWorktreeLifecycle();
  const taskId = "task-process-boundary";
  let child: ReturnType<typeof startIsolatedProcessGroup> | undefined;
  try {
    lifecycle.prepare(lifecycleInput(fixture, taskId));
    const boundary = lifecycle.getExecutionBoundary(taskId);
    const policy = createTaskProcessIsolationPolicy({
      worktree: boundary,
      sourceEnvironment: {
        AWOP_ALLOWED: "allowed-value",
        AWOP_SECRET: "secret-value",
        AWOP_DEVICE_CREDENTIAL: "device-credential",
        HOME: "runner-owner-home",
        GIT_ASKPASS: "credential-helper",
        SSH_AUTH_SOCK: "runner-owner-agent",
      },
      allowedEnvironmentKeys: ["AWOP_ALLOWED"],
    });
    assert.deepEqual(
      Reflect.ownKeys(boundary).filter((key) => typeof key === "symbol"),
      [],
    );
    const copiedBoundary = Object.freeze({
      ...boundary,
      worktreePath: fixture.outsideRoot,
    });
    assert.throws(
      () =>
        createTaskProcessIsolationPolicy({
          worktree: copiedBoundary,
          sourceEnvironment: {},
        }),
      expectIsolationCode(PROCESS_ISOLATION_WORKTREE_INVALID_CODE),
    );
    const copiedPolicy = Object.freeze({
      ...policy,
      cwd: fixture.outsideRoot,
    });
    assert.throws(
      () => startIsolatedProcessGroup(process.execPath, ["-e", ""], copiedPolicy),
      expectIsolationCode(PROCESS_ISOLATION_POLICY_INVALID_CODE),
    );

    const grandchildScript = [
      "process.stdout.write(JSON.stringify({",
      "cwd: process.cwd(),",
      "allowed: process.env.AWOP_ALLOWED ?? null,",
      "secretPresent: Object.hasOwn(process.env, 'AWOP_SECRET'),",
      "deviceCredentialPresent: Object.hasOwn(process.env, 'AWOP_DEVICE_CREDENTIAL'),",
      "homePresent: Object.hasOwn(process.env, 'HOME'),",
      "gitCredentialPresent: Object.hasOwn(process.env, 'GIT_ASKPASS'),",
      "sshAgentPresent: Object.hasOwn(process.env, 'SSH_AUTH_SOCK'),",
      "}));",
    ].join(" ");
    const childScript = [
      "const { spawnSync } = require('node:child_process');",
      `const grandchild = spawnSync(process.execPath, ['-e', ${JSON.stringify(grandchildScript)}], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });`,
      "process.stdout.write(JSON.stringify({",
      "cwd: process.cwd(),",
      "allowed: process.env.AWOP_ALLOWED ?? null,",
      "secretPresent: Object.hasOwn(process.env, 'AWOP_SECRET'),",
      "deviceCredentialPresent: Object.hasOwn(process.env, 'AWOP_DEVICE_CREDENTIAL'),",
      "homePresent: Object.hasOwn(process.env, 'HOME'),",
      "gitCredentialPresent: Object.hasOwn(process.env, 'GIT_ASKPASS'),",
      "sshAgentPresent: Object.hasOwn(process.env, 'SSH_AUTH_SOCK'),",
      "grandchild: JSON.parse(grandchild.stdout),",
      "}));",
    ].join(" ");

    child = startIsolatedProcessGroup(
      process.execPath,
      ["-e", childScript],
      policy,
      { stdio: ["ignore", "pipe", "ignore"] },
    );
    const output = await collectChildOutput(child);
    const observed = JSON.parse(output) as {
      cwd: string;
      allowed: string | null;
      secretPresent: boolean;
      deviceCredentialPresent: boolean;
      homePresent: boolean;
      gitCredentialPresent: boolean;
      sshAgentPresent: boolean;
      grandchild: {
        cwd: string;
        allowed: string | null;
        secretPresent: boolean;
        deviceCredentialPresent: boolean;
        homePresent: boolean;
        gitCredentialPresent: boolean;
        sshAgentPresent: boolean;
      };
    };

    assert.equal(observed.cwd, boundary.worktreePath);
    assert.equal(observed.allowed, "allowed-value");
    assert.equal(observed.secretPresent, false);
    assert.equal(observed.deviceCredentialPresent, false);
    assert.equal(observed.homePresent, false);
    assert.equal(observed.gitCredentialPresent, false);
    assert.equal(observed.sshAgentPresent, false);
    assert.deepEqual(observed.grandchild, {
      cwd: boundary.worktreePath,
      allowed: "allowed-value",
      secretPresent: false,
      deviceCredentialPresent: false,
      homePresent: false,
      gitCredentialPresent: false,
      sshAgentPresent: false,
    });
    assert.equal(JSON.stringify(policy).includes(fixture.sandbox), false);
    assert.equal(JSON.stringify(policy).includes("secret-value"), false);
  } finally {
    if (child && child.exitCode === null && child.signalCode === null) {
      await stopProcessGroup(child.pid, { graceMs: 0, forceMs: 1_000 });
    }
    cleanupFixture(fixture, lifecycle, [taskId]);
  }
});

test("reuses the Worktree path policy for allowed, traversal, and symlink candidates", () => {
  const fixture = createFixture();
  const lifecycle = new TaskWorktreeLifecycle();
  const taskId = "task-path-policy";
  try {
    lifecycle.prepare(lifecycleInput(fixture, taskId));
    const policy = createTaskProcessIsolationPolicy({
      worktree: lifecycle.getExecutionBoundary(taskId),
      sourceEnvironment: {},
    });
    const allowedPath = resolveTaskProcessPath(policy, "new-file.txt");
    writeFileSync(allowedPath, "inside\n", "utf8");
    assert.equal(readFileSync(allowedPath, "utf8"), "inside\n");
    assert.equal(existsSync(join(fixture.repositoryRoot, "new-file.txt")), false);

    assert.throws(
      () => resolveTaskProcessPath(policy, "../outside/outside-marker.txt"),
      expectIsolationCode(PROCESS_ISOLATION_PATH_INVALID_CODE),
    );
    assert.throws(
      () => resolveTaskProcessPath(policy, join(fixture.outsideRoot, "outside-marker.txt")),
      expectIsolationCode(PROCESS_ISOLATION_PATH_INVALID_CODE),
    );

    const escapeLink = join(policy.cwd, "escape");
    symlinkSync(fixture.outsideRoot, escapeLink, "dir");
    assert.throws(
      () => resolveTaskProcessPath(policy, "escape/outside-marker.txt"),
      expectIsolationCode(PROCESS_ISOLATION_PATH_INVALID_CODE),
    );
    assert.throws(
      () => resolveTaskProcessPath(policy, "escape/../fixture.txt"),
      expectIsolationCode(PROCESS_ISOLATION_PATH_INVALID_CODE),
    );
  } finally {
    cleanupFixture(fixture, lifecycle, [taskId]);
  }
});

test("invalidates a previously-issued policy when the Worktree becomes terminal", () => {
  const fixture = createFixture();
  const lifecycle = new TaskWorktreeLifecycle();
  const taskId = "task-terminal-policy";
  try {
    lifecycle.prepare(lifecycleInput(fixture, taskId));
    const policy = createTaskProcessIsolationPolicy({
      worktree: lifecycle.getExecutionBoundary(taskId),
      sourceEnvironment: {},
    });
    lifecycle.cancel(taskId);
    assert.throws(
      () => policy.assertValid(),
      (error: unknown) => {
        assert.ok(error instanceof ProcessIsolationError);
        assert.equal(error.code, "PROCESS_ISOLATION_WORKTREE_INVALID");
        assert.equal(error.cause, undefined);
        return true;
      },
    );
    assert.throws(
      () => lifecycle.getExecutionBoundary(taskId),
      expectLifecycleCode(TASK_WORKTREE_LIFECYCLE_TERMINAL_CODE),
    );
  } finally {
    cleanupFixture(fixture, lifecycle, [taskId]);
  }
});
