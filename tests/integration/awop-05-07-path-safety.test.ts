import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  renameSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import {
  TASK_WORKTREE_LIFECYCLE_BINDING_MISMATCH_CODE,
  TASK_WORKTREE_LIFECYCLE_INPUT_INVALID_CODE,
  TASK_WORKTREE_LIFECYCLE_REPOSITORY_MISMATCH_CODE,
  TASK_WORKTREE_LIFECYCLE_WORKTREE_CONFLICT_CODE,
  TaskWorktreeLifecycle,
  TaskWorktreeLifecycleError,
  toTaskWorktreeServerPayload,
} from "@/src/local-runner/task-worktree-lifecycle.js";
import {
  LOCAL_REPOSITORY_IDENTITY_MISMATCH_CODE,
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

type Fixture = Readonly<{
  sandbox: string;
  repositoryRoot: string;
  worktreeRoot: string;
  outsideRoot: string;
}>;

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

function createRepository(
  root: string,
  marker: string,
  remote = "git@github.com:acme/repository.git",
): void {
  mkdirSync(root);
  runGit(["init", "-q"], root);
  runGit(["checkout", "-qb", "main"], root);
  writeFileSync(join(root, "fixture.txt"), `${marker}\n`, "utf8");
  runGit(["add", "fixture.txt"], root);
  runGit(
    [
      "-c",
      "user.name=AWOP Test",
      "-c",
      "user.email=awop-test@example.invalid",
      "commit",
      "-qm",
      marker,
    ],
    root,
  );
  runGit(["remote", "add", "origin", remote], root);
}

function createFixture(): Fixture {
  const sandbox = mkdtempSync(join(fixtureTempRoot(), "awop-05-07-c2-"));
  const repositoryRoot = join(sandbox, "repository");
  const worktreeRoot = join(sandbox, "task-worktrees");
  const outsideRoot = join(sandbox, "outside");
  createRepository(repositoryRoot, "source");
  mkdirSync(worktreeRoot);
  mkdirSync(outsideRoot);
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

function input(
  fixture: Fixture,
  taskId: string,
  overrides: Readonly<{
    binding?: Record<string, unknown>;
    repository?: Record<string, unknown>;
    localRoot?: string;
    worktreeRoot?: string;
  }> = {},
): Record<string, unknown> {
  return {
    taskId,
    binding: overrides.binding ?? binding(),
    repository: overrides.repository ?? repository(),
    localRoot: overrides.localRoot ?? fixture.repositoryRoot,
    worktreeRoot: overrides.worktreeRoot ?? fixture.worktreeRoot,
  };
}

function expectLifecycleCode(code: string): (error: unknown) => boolean {
  return (error: unknown): boolean => {
    assert.ok(error instanceof TaskWorktreeLifecycleError);
    assert.equal(error.code, code);
    return true;
  };
}

function cleanup(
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
    // A failed cleanup must not hide the security assertion result.
  }
  rmSync(fixture.sandbox, { force: true, recursive: true });
}

test("limits Task changes to the dedicated Worktree and rejects traversal roots", () => {
  const fixture = createFixture();
  const lifecycle = new TaskWorktreeLifecycle();
  try {
    const handle = lifecycle.prepare(input(fixture, "task-path-safe"));
    const sourceBefore = readFileSync(
      join(fixture.repositoryRoot, "fixture.txt"),
      "utf8",
    );
    writeFileSync(join(handle.worktreePath, "task-change.txt"), "task\n", "utf8");

    assert.equal(
      readFileSync(join(handle.worktreePath, "task-change.txt"), "utf8"),
      "task\n",
    );
    assert.equal(
      readFileSync(join(fixture.repositoryRoot, "fixture.txt"), "utf8"),
      sourceBefore,
    );
    assert.equal(runGit(["status", "--porcelain"], fixture.repositoryRoot), "");
    assert.throws(
      () => lifecycle.prepare(input(fixture, "../outside")),
      expectLifecycleCode(TASK_WORKTREE_LIFECYCLE_INPUT_INVALID_CODE),
    );
    assert.throws(
      () =>
        lifecycle.prepare(
          input(fixture, "task-repository-root", {
            worktreeRoot: fixture.repositoryRoot,
          }),
        ),
      expectLifecycleCode(TASK_WORKTREE_LIFECYCLE_WORKTREE_CONFLICT_CODE),
    );
  } finally {
    cleanup(fixture, lifecycle, ["task-path-safe"]);
  }
});

test("rejects symlink roots and a symlinked Task Worktree target", () => {
  const fixture = createFixture();
  const lifecycle = new TaskWorktreeLifecycle();
  const worktreeAlias = join(fixture.sandbox, "worktree-alias");
  const repositoryAlias = join(fixture.sandbox, "repository-alias");
  const taskId = "task-symlink-safe";
  try {
    symlinkSync(fixture.outsideRoot, worktreeAlias, "dir");
    symlinkSync(fixture.repositoryRoot, repositoryAlias, "dir");
    assert.throws(
      () =>
        lifecycle.prepare(
          input(fixture, "task-symlink-root", { worktreeRoot: worktreeAlias }),
        ),
      expectLifecycleCode(TASK_WORKTREE_LIFECYCLE_INPUT_INVALID_CODE),
    );
    assert.throws(
      () =>
        lifecycle.prepare(
          input(fixture, "task-symlink-traversal", {
            worktreeRoot: `${worktreeAlias}/../outside`,
          }),
        ),
      expectLifecycleCode(TASK_WORKTREE_LIFECYCLE_INPUT_INVALID_CODE),
    );
    assert.throws(
      () =>
        lifecycle.prepare(
          input(fixture, "task-repository-alias", {
            localRoot: repositoryAlias,
          }),
        ),
      expectLifecycleCode(TASK_WORKTREE_LIFECYCLE_INPUT_INVALID_CODE),
    );

    const created = lifecycle.prepare(input(fixture, taskId));
    runGit(
      ["worktree", "remove", "--force", created.worktreePath],
      fixture.repositoryRoot,
    );
    symlinkSync(fixture.outsideRoot, created.worktreePath, "dir");
    assert.throws(
      () => lifecycle.prepare(input(fixture, taskId)),
      expectLifecycleCode(TASK_WORKTREE_LIFECYCLE_WORKTREE_CONFLICT_CODE),
    );
    assert.equal(
      readFileSync(join(fixture.outsideRoot, "outside-marker.txt"), "utf8"),
      "outside\n",
    );
    rmSync(created.worktreePath, { force: true });
  } finally {
    cleanup(fixture, lifecycle, [taskId]);
  }
});

test("pins the Repository filesystem identity and rejects replacement and cross-Project reuse", () => {
  const fixture = createFixture();
  const lifecycle = new TaskWorktreeLifecycle();
  const taskId = "task-repository-pinned";
  try {
    const created = lifecycle.prepare(input(fixture, taskId));
    runGit(
      ["worktree", "remove", "--force", created.worktreePath],
      fixture.repositoryRoot,
    );

    const archivedRepository = join(fixture.sandbox, "archived-repository");
    renameSync(fixture.repositoryRoot, archivedRepository);
    createRepository(fixture.repositoryRoot, "replacement");
    assert.throws(
      () => lifecycle.prepare(input(fixture, taskId)),
      expectLifecycleCode(TASK_WORKTREE_LIFECYCLE_REPOSITORY_MISMATCH_CODE),
    );
  } finally {
    cleanup(fixture, lifecycle, [taskId]);
  }

  const secondFixture = createFixture();
  const secondLifecycle = new TaskWorktreeLifecycle();
  try {
    secondLifecycle.prepare(input(secondFixture, "task-project-one"));
    assert.throws(
      () =>
        secondLifecycle.prepare(
          input(secondFixture, "task-project-two", {
            binding: binding({ projectId: "project-2" }),
            repository: repository({ projectId: "project-2" }),
          }),
        ),
      expectLifecycleCode(TASK_WORKTREE_LIFECYCLE_BINDING_MISMATCH_CODE),
    );

    const otherRepository = join(secondFixture.sandbox, "other-repository");
    createRepository(
      otherRepository,
      "other",
      "git@github.com:other/repository.git",
    );
    assert.throws(
      () =>
        secondLifecycle.prepare(
          input(secondFixture, "task-other-repository", {
            localRoot: otherRepository,
          }),
        ),
      (error: unknown) => {
        assert.ok(error instanceof LocalRepositoryIdentityError);
        assert.equal(error.code, LOCAL_REPOSITORY_IDENTITY_MISMATCH_CODE);
        assert.equal(error.message.includes(otherRepository), false);
        return true;
      },
    );

    const nestedRepository = join(secondFixture.sandbox, "nested-repository");
    const nestedWorktreeRoot = join(nestedRepository, "task-worktrees");
    createRepository(nestedRepository, "nested");
    mkdirSync(nestedWorktreeRoot);
    assert.throws(
      () =>
        secondLifecycle.prepare(
          input(secondFixture, "task-nested-repository", {
            worktreeRoot: nestedWorktreeRoot,
          }),
        ),
      expectLifecycleCode(TASK_WORKTREE_LIFECYCLE_WORKTREE_CONFLICT_CODE),
    );
  } finally {
    cleanup(secondFixture, secondLifecycle, ["task-project-one"]);
  }
});

test("server and discard projections never serialize local absolute Paths", () => {
  const fixture = createFixture();
  const lifecycle = new TaskWorktreeLifecycle();
  const taskId = "task-safe-output";
  try {
    const created = lifecycle.prepare(input(fixture, taskId));
    const payload = lifecycle.getServerPayload(taskId);
    assert.ok(payload);
    assert.deepEqual(payload, toTaskWorktreeServerPayload(created));
    assert.equal("worktreeRoot" in payload, false);
    assert.equal("worktreePath" in payload, false);
    assert.doesNotMatch(JSON.stringify(payload), new RegExp(fixture.repositoryRoot));
    assert.doesNotMatch(JSON.stringify(payload), new RegExp(fixture.worktreeRoot));
    assert.doesNotMatch(JSON.stringify(created), new RegExp(fixture.repositoryRoot));

    const completed = lifecycle.complete(taskId);
    assert.doesNotMatch(JSON.stringify(completed), new RegExp(fixture.worktreeRoot));
    assert.doesNotMatch(
      JSON.stringify(completed.discardTarget),
      new RegExp(fixture.worktreeRoot),
    );
    assert.doesNotMatch(
      JSON.stringify(lifecycle.listDiscardTargets()),
      new RegExp(fixture.worktreeRoot),
    );

    const absoluteTaskId = join(fixture.sandbox, "private-task-id");
    assert.throws(
      () => lifecycle.prepare(input(fixture, absoluteTaskId)),
      (error: unknown) => {
        assert.ok(error instanceof TaskWorktreeLifecycleError);
        assert.equal(error.code, TASK_WORKTREE_LIFECYCLE_INPUT_INVALID_CODE);
        assert.equal(error.message.includes(absoluteTaskId), false);
        assert.equal(JSON.stringify(error).includes(absoluteTaskId), false);
        return true;
      },
    );
    const malformedError = new TaskWorktreeLifecycleError(
      TASK_WORKTREE_LIFECYCLE_INPUT_INVALID_CODE,
      absoluteTaskId,
    );
    assert.equal(malformedError.field, undefined);
    assert.equal(malformedError.message.includes(absoluteTaskId), false);
    assert.equal(JSON.stringify(malformedError).includes(absoluteTaskId), false);
    assert.equal(
      existsSync(join(fixture.repositoryRoot, "private-task-id")),
      false,
    );
  } finally {
    cleanup(fixture, lifecycle, [taskId]);
  }
});
