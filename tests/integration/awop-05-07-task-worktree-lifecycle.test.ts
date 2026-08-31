import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  existsSync,
  mkdtempSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import {
  TASK_WORKTREE_LIFECYCLE_BINDING_MISMATCH_CODE,
  TASK_WORKTREE_LIFECYCLE_GIT_COMMAND_FAILED_CODE,
  TASK_WORKTREE_LIFECYCLE_TASK_MISMATCH_CODE,
  TASK_WORKTREE_LIFECYCLE_TERMINAL_CODE,
  TaskWorktreeLifecycle,
  TaskWorktreeLifecycleError,
} from "@/src/local-runner/task-worktree-lifecycle.js";
import {
  LOCAL_REPOSITORY_IDENTITY_BRANCH_MISSING_CODE,
  LocalRepositoryIdentityError,
} from "@/src/local-runner/repository-identity.js";

const GIT_ENV = {
  PATH: "/usr/bin:/bin:/usr/sbin:/sbin",
  GIT_CONFIG_GLOBAL: "/dev/null",
  GIT_CONFIG_NOSYSTEM: "1",
  GIT_TERMINAL_PROMPT: "0",
  LC_ALL: "C",
};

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

function createFixture(): Readonly<{
  repositoryRoot: string;
  worktreeRoot: string;
}> {
  const temporaryRoot = fixtureTempRoot();
  const repositoryRoot = mkdtempSync(join(temporaryRoot, "awop-05-07-c1-repo-"));
  const worktreeRoot = mkdtempSync(join(temporaryRoot, "awop-05-07-c1-worktrees-"));
  runGit(["init", "-q"], repositoryRoot);
  runGit(["checkout", "-qb", "main"], repositoryRoot);
  runGit(["config", "user.name", "AWOP Test"], repositoryRoot);
  runGit(["config", "user.email", "awop-test@example.invalid"], repositoryRoot);
  writeFileSync(join(repositoryRoot, "fixture.txt"), "fixture\n", "utf8");
  runGit(["add", "fixture.txt"], repositoryRoot);
  runGit(["commit", "-qm", "fixture"], repositoryRoot);
  runGit(
    ["remote", "add", "origin", "git@github.com:acme/repository.git"],
    repositoryRoot,
  );
  return Object.freeze({ repositoryRoot, worktreeRoot });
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

function input(
  fixture: Readonly<{ repositoryRoot: string; worktreeRoot: string }>,
  taskId: string,
  overrides: Readonly<{
    binding?: Record<string, unknown>;
    repository?: Record<string, unknown>;
    worktreeRoot?: string;
  }> = {},
): Record<string, unknown> {
  return {
    taskId,
    binding: overrides.binding ?? binding(),
    repository: overrides.repository ?? repository(),
    localRoot: fixture.repositoryRoot,
    worktreeRoot: overrides.worktreeRoot ?? fixture.worktreeRoot,
  };
}

function expectLifecycleCode(
  code: string,
): (error: unknown) => boolean {
  return (error: unknown): boolean => {
    assert.ok(error instanceof TaskWorktreeLifecycleError);
    assert.equal(error.code, code);
    return true;
  };
}

function expectIdentityCode(
  code: string,
): (error: unknown) => boolean {
  return (error: unknown): boolean => {
    assert.ok(error instanceof LocalRepositoryIdentityError);
    assert.equal(error.code, code);
    return true;
  };
}

function cleanupFixture(
  fixture: Readonly<{ repositoryRoot: string; worktreeRoot: string }>,
  lifecycle: TaskWorktreeLifecycle,
  taskIds: readonly string[],
): void {
  for (const taskId of taskIds) {
    const record = lifecycle.get(taskId);
    if (record === null) continue;
    try {
      runGit(["worktree", "remove", "--force", record.worktreePath], fixture.repositoryRoot);
    } catch {
      // The fixture cleanup is best effort after the assertions have run.
    }
  }
  try {
    runGit(["worktree", "prune"], fixture.repositoryRoot);
  } catch {
    // A failed cleanup must not hide the lifecycle assertion result.
  }
  rmSync(fixture.repositoryRoot, { force: true, recursive: true });
  rmSync(fixture.worktreeRoot, { force: true, recursive: true });
}

test("creates a dedicated Task branch and reuses only the same Task Binding", () => {
  const fixture = createFixture();
  const lifecycle = new TaskWorktreeLifecycle();
  const taskIds = ["task-create", "task-other"];
  try {
    const created = lifecycle.prepare(input(fixture, taskIds[0]));
    assert.equal(created.reused, false);
    assert.equal(created.operation, "CREATED");
    assert.equal(created.status, "ACTIVE");
    assert.equal(created.discardStatus, "NOT_TARGETED");
    assert.equal(created.automaticDeletion, false);
    assert.equal(created.baseBranch, "main");
    assert.equal(runGit(["branch", "--show-current"], created.worktreePath), created.branchName);
    assert.equal(runGit(["rev-parse", "HEAD"], created.worktreePath), created.baseCommit);
    assert.equal(runGit(["rev-parse", "refs/heads/main"], fixture.repositoryRoot), created.baseCommit);

    const retry = lifecycle.prepare(input(fixture, taskIds[0]));
    assert.equal(retry.reused, true);
    assert.equal(retry.operation, "REUSED");
    assert.equal(retry.taskId, created.taskId);
    assert.equal(retry.worktreeId, created.worktreeId);
    assert.equal(retry.worktreePath, created.worktreePath);
    assert.equal(retry.branchName, created.branchName);
    assert.equal(retry.reuseCount, 1);
    assert.equal(existsSync(retry.worktreePath), true);

    const restartedLifecycle = new TaskWorktreeLifecycle();
    const restartedRetry = restartedLifecycle.prepare(input(fixture, taskIds[0]));
    assert.equal(restartedRetry.reused, true);
    assert.equal(restartedRetry.worktreePath, created.worktreePath);
    assert.equal(restartedRetry.branchName, created.branchName);

    const otherTask = lifecycle.prepare(input(fixture, taskIds[1]));
    assert.equal(otherTask.reused, false);
    assert.notEqual(otherTask.worktreeId, created.worktreeId);
    assert.notEqual(otherTask.branchName, created.branchName);
    assert.notEqual(otherTask.worktreePath, created.worktreePath);
    assert.equal(runGit(["branch", "--show-current"], otherTask.worktreePath), otherTask.branchName);
  } finally {
    cleanupFixture(fixture, lifecycle, taskIds);
  }
});

test("rejects Task identity, Binding, and base Branch substitutions", () => {
  const fixture = createFixture();
  const lifecycle = new TaskWorktreeLifecycle();
  const taskId = "task-negative";
  const alternateWorktreeRoot = mkdtempSync(join(tmpdir(), "awop-05-07-c1-alt-"));
  try {
    lifecycle.prepare(input(fixture, taskId));

    assert.throws(
      () => lifecycle.prepare(input(fixture, taskId, {
        binding: binding({ runnerId: "runner-other" }),
      })),
      expectLifecycleCode(TASK_WORKTREE_LIFECYCLE_BINDING_MISMATCH_CODE),
    );
    assert.throws(
      () => lifecycle.prepare(input(fixture, taskId, {
        worktreeRoot: alternateWorktreeRoot,
      })),
      expectLifecycleCode(TASK_WORKTREE_LIFECYCLE_TASK_MISMATCH_CODE),
    );
    assert.throws(
      () => lifecycle.prepare(input(fixture, "task-missing-base", {
        repository: repository({ baseBranch: "release" }),
      })),
      expectIdentityCode(LOCAL_REPOSITORY_IDENTITY_BRANCH_MISSING_CODE),
    );
  } finally {
    cleanupFixture(fixture, lifecycle, [taskId]);
    rmSync(alternateWorktreeRoot, { force: true, recursive: true });
  }
});

test("fails closed when the branch probe fails before worktree add", () => {
  const fixture = createFixture();
  let branchProbeCalls = 0;
  let worktreeAddCalls = 0;
  const lifecycle = new TaskWorktreeLifecycle({
    runGit: (args, cwd) => {
      if (args[0] === "for-each-ref") {
        branchProbeCalls += 1;
        throw new Error("injected branch probe failure");
      }
      if (args[0] === "worktree" && args[1] === "add") {
        worktreeAddCalls += 1;
      }
      return runGit(args, cwd);
    },
  });
  const taskId = "task-branch-probe-failure";

  try {
    assert.throws(
      () => lifecycle.prepare(input(fixture, taskId)),
      expectLifecycleCode(TASK_WORKTREE_LIFECYCLE_GIT_COMMAND_FAILED_CODE),
    );
    assert.equal(branchProbeCalls, 1);
    assert.equal(worktreeAddCalls, 0);
  } finally {
    cleanupFixture(fixture, lifecycle, [taskId]);
  }
});

test("completion and cancellation retain the Worktree as a manual discard target", () => {
  const fixture = createFixture();
  const lifecycle = new TaskWorktreeLifecycle();
  const taskIds = ["task-complete", "task-cancel"];
  try {
    const completed = lifecycle.prepare(input(fixture, taskIds[0]));
    const completion = lifecycle.complete({ taskId: taskIds[0] });
    assert.equal(completion.status, "COMPLETED");
    assert.equal(completion.discardStatus, "DISCARD_PENDING");
    assert.deepEqual(completion.discardTarget, {
      taskId: taskIds[0],
      worktreeId: completed.worktreeId,
      branchName: completed.branchName,
      worktreePath: completed.worktreePath,
    });
    assert.equal(completion.automaticDeletion, false);
    assert.equal(existsSync(completion.worktreePath), true);
    assert.throws(
      () => lifecycle.prepare(input(fixture, taskIds[0])),
      expectLifecycleCode(TASK_WORKTREE_LIFECYCLE_TERMINAL_CODE),
    );

    const canceled = lifecycle.prepare(input(fixture, taskIds[1]));
    const cancellation = lifecycle.cancel(taskIds[1]);
    assert.equal(cancellation.status, "CANCELED");
    assert.equal(cancellation.discardStatus, "DISCARD_PENDING");
    assert.equal(cancellation.discardTarget?.worktreeId, canceled.worktreeId);
    assert.equal(cancellation.automaticDeletion, false);
    assert.equal(existsSync(cancellation.worktreePath), true);
    assert.deepEqual(
      new Set(lifecycle.listDiscardTargets().map((target) => target.taskId)),
      new Set(taskIds),
    );
    assert.throws(
      () => lifecycle.prepare(input(fixture, taskIds[1])),
      expectLifecycleCode(TASK_WORKTREE_LIFECYCLE_TERMINAL_CODE),
    );
  } finally {
    cleanupFixture(fixture, lifecycle, taskIds);
  }
});
