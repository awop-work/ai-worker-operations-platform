import { spawnSync } from "node:child_process";
import { realpathSync, statSync } from "node:fs";
import { isAbsolute } from "node:path";

import {
  TASK_WORKTREE_LIFECYCLE_BASE_BRANCH_MISMATCH_CODE,
  TASK_WORKTREE_LIFECYCLE_GIT_COMMAND_FAILED_CODE,
  TASK_WORKTREE_LIFECYCLE_WORKTREE_CONFLICT_CODE,
  TaskWorktreeLifecycleError,
  type TaskWorktreeLifecycleErrorCode,
} from "./task-worktree-lifecycle.js";
import {
  assertNoSymlinkComponents,
  comparePath,
  isWindowsAbsolute,
  MAX_PATH_LENGTH,
} from "./task-worktree-path.js";
import type { GitCommandRunner } from "./repository-identity.js";
import type { WorktreeListing } from "./task-worktree-path.js";

const GIT_COMMAND_PATH = "/usr/bin:/bin:/usr/sbin:/sbin";
const GIT_COMMAND_ENV = {
  NODE_ENV: "production",
  PATH: GIT_COMMAND_PATH,
  GIT_CONFIG_GLOBAL: "/dev/null",
  GIT_CONFIG_NOSYSTEM: "1",
  GIT_TERMINAL_PROMPT: "0",
  LC_ALL: "C",
} satisfies NodeJS.ProcessEnv;

export function fail(
  code: TaskWorktreeLifecycleErrorCode,
): never {
  throw new TaskWorktreeLifecycleError(code);
}

export function defaultGitCommand(args: readonly string[], cwd: string): string {
  let result: ReturnType<typeof spawnSync>;
  try {
    result = spawnSync("git", args, {
      cwd,
      encoding: "utf8",
      env: GIT_COMMAND_ENV,
      stdio: ["ignore", "pipe", "ignore"],
    });
  } catch {
    return fail(TASK_WORKTREE_LIFECYCLE_GIT_COMMAND_FAILED_CODE);
  }

  if (
    result.error !== undefined ||
    result.status !== 0 ||
    typeof result.stdout !== "string"
  ) {
    return fail(TASK_WORKTREE_LIFECYCLE_GIT_COMMAND_FAILED_CODE);
  }
  return result.stdout.trim();
}

export function runGitCommand(
  runGit: GitCommandRunner,
  args: readonly string[],
  cwd: string,
): string {
  try {
    const output = runGit(args, cwd);
    if (typeof output !== "string") {
      return fail(TASK_WORKTREE_LIFECYCLE_GIT_COMMAND_FAILED_CODE);
    }
    return output.trim();
  } catch (error: unknown) {
    if (error instanceof TaskWorktreeLifecycleError) {
      throw error;
    }
    return fail(TASK_WORKTREE_LIFECYCLE_GIT_COMMAND_FAILED_CODE);
  }
}

export function parseGitAbsolutePath(value: string): string {
  if (
    value.length === 0 ||
    value.length > MAX_PATH_LENGTH ||
    /[\u0000-\u001f\u007f]/u.test(value) ||
    !isAbsolute(value) ||
    isWindowsAbsolute(value)
  ) {
    return fail(TASK_WORKTREE_LIFECYCLE_GIT_COMMAND_FAILED_CODE);
  }
  assertNoSymlinkComponents(
    value,
    TASK_WORKTREE_LIFECYCLE_GIT_COMMAND_FAILED_CODE,
  );
  try {
    const canonical = realpathSync(value);
    if (!statSync(canonical).isDirectory()) {
      return fail(TASK_WORKTREE_LIFECYCLE_GIT_COMMAND_FAILED_CODE);
    }
    assertNoSymlinkComponents(
      canonical,
      TASK_WORKTREE_LIFECYCLE_GIT_COMMAND_FAILED_CODE,
    );
    return canonical;
  } catch {
    return fail(TASK_WORKTREE_LIFECYCLE_GIT_COMMAND_FAILED_CODE);
  }
}

export function readRepositoryRoot(
  localRoot: string,
  runGit: GitCommandRunner,
): string {
  const output = runGitCommand(
    runGit,
    ["rev-parse", "--show-toplevel"],
    localRoot,
  );
  return parseGitAbsolutePath(output);
}

export function parseObjectId(value: string, code: TaskWorktreeLifecycleErrorCode): string {
  if (!/^[0-9a-f]{40,64}$/u.test(value)) {
    return fail(code);
  }
  return value;
}

export function readBaseCommit(
  repositoryRoot: string,
  baseBranch: string,
  runGit: GitCommandRunner,
): string {
  const output = runGitCommand(
    runGit,
    ["rev-parse", "--verify", `refs/heads/${baseBranch}`],
    repositoryRoot,
  );
  return parseObjectId(
    output,
    TASK_WORKTREE_LIFECYCLE_BASE_BRANCH_MISMATCH_CODE,
  );
}

export function parseListedPath(value: string): string {
  if (
    value.length === 0 ||
    value.length > MAX_PATH_LENGTH ||
    /[\u0000-\u001f\u007f]/u.test(value) ||
    !isAbsolute(value) ||
    isWindowsAbsolute(value)
  ) {
    return fail(TASK_WORKTREE_LIFECYCLE_GIT_COMMAND_FAILED_CODE);
  }
  assertNoSymlinkComponents(
    value,
    TASK_WORKTREE_LIFECYCLE_GIT_COMMAND_FAILED_CODE,
  );
  return comparePath(value);
}

export function finishWorktreeListing(
  current: {
    path?: string;
    head?: string;
    branch?: string;
    detached: boolean;
    bare: boolean;
  } | undefined,
  listings: WorktreeListing[],
): void {
  if (current === undefined) return;
  if (current.path === undefined || current.head === undefined) {
    return fail(TASK_WORKTREE_LIFECYCLE_GIT_COMMAND_FAILED_CODE);
  }
  listings.push(
    Object.freeze({
      path: current.path,
      head: current.head,
      ...(current.branch === undefined ? {} : { branch: current.branch }),
      detached: current.detached,
      bare: current.bare,
    }),
  );
}

export function parseWorktreeListings(value: string): readonly WorktreeListing[] {
  if (
    value.length === 0 ||
    value.length > MAX_PATH_LENGTH * 2 ||
    /[\u0000\u007f]/u.test(value)
  ) {
    return fail(TASK_WORKTREE_LIFECYCLE_GIT_COMMAND_FAILED_CODE);
  }

  const listings: WorktreeListing[] = [];
  let current:
    | {
        path?: string;
        head?: string;
        branch?: string;
        detached: boolean;
        bare: boolean;
      }
    | undefined;

  for (const line of value.split("\n")) {
    if (line.length === 0) {
      finishWorktreeListing(current, listings);
      current = undefined;
      continue;
    }

    if (line.startsWith("worktree ")) {
      finishWorktreeListing(current, listings);
      current = {
        path: parseListedPath(line.slice("worktree ".length)),
        detached: false,
        bare: false,
      };
      continue;
    }

    if (current === undefined) {
      return fail(TASK_WORKTREE_LIFECYCLE_GIT_COMMAND_FAILED_CODE);
    }

    if (line.startsWith("HEAD ")) {
      if (current.head !== undefined) {
        return fail(TASK_WORKTREE_LIFECYCLE_GIT_COMMAND_FAILED_CODE);
      }
      current.head = parseObjectId(
        line.slice("HEAD ".length),
        TASK_WORKTREE_LIFECYCLE_GIT_COMMAND_FAILED_CODE,
      );
      continue;
    }

    if (line.startsWith("branch refs/heads/")) {
      if (current.branch !== undefined || current.detached || current.bare) {
        return fail(TASK_WORKTREE_LIFECYCLE_GIT_COMMAND_FAILED_CODE);
      }
      const branch = line.slice("branch refs/heads/".length);
      if (
        branch.length === 0 ||
        /[\s\u0000-\u001f\u007f]/u.test(branch) ||
        branch.includes("..") ||
        branch.includes("@{")
      ) {
        return fail(TASK_WORKTREE_LIFECYCLE_GIT_COMMAND_FAILED_CODE);
      }
      current.branch = branch;
      continue;
    }

    if (line === "detached") {
      if (current.branch !== undefined || current.bare) {
        return fail(TASK_WORKTREE_LIFECYCLE_GIT_COMMAND_FAILED_CODE);
      }
      current.detached = true;
      continue;
    }

    if (line === "bare") {
      if (current.branch !== undefined || current.detached) {
        return fail(TASK_WORKTREE_LIFECYCLE_GIT_COMMAND_FAILED_CODE);
      }
      current.bare = true;
      continue;
    }

    // Git may append a reason to these state lines. They do not affect the
    // active Worktree identity used by this lifecycle.
    if (
      line === "locked" ||
      line.startsWith("locked ") ||
      line === "prunable" ||
      line.startsWith("prunable ")
    ) {
      continue;
    }

    return fail(TASK_WORKTREE_LIFECYCLE_GIT_COMMAND_FAILED_CODE);
  }

  finishWorktreeListing(current, listings);
  if (listings.length === 0) {
    return fail(TASK_WORKTREE_LIFECYCLE_GIT_COMMAND_FAILED_CODE);
  }
  return listings;
}

export function readWorktreeListings(
  repositoryRoot: string,
  runGit: GitCommandRunner,
): readonly WorktreeListing[] {
  return parseWorktreeListings(
    runGitCommand(runGit, ["worktree", "list", "--porcelain"], repositoryRoot),
  );
}

export function validateListedWorktree(
  entry: WorktreeListing,
  expectedBranch: string,
  expectedPath: string,
): void {
  if (
    entry.path !== expectedPath ||
    entry.branch !== expectedBranch ||
    entry.detached ||
    entry.bare
  ) {
    return fail(TASK_WORKTREE_LIFECYCLE_WORKTREE_CONFLICT_CODE);
  }
}

export function branchExists(
  repositoryRoot: string,
  branchName: string,
  runGit: GitCommandRunner,
): boolean {
  const expectedRef = `refs/heads/${branchName}`;
  const output = runGitCommand(
    runGit,
    ["for-each-ref", "--format=%(refname)", "--", expectedRef],
    repositoryRoot,
  );
  if (output.length === 0) {
    return false;
  }
  if (output !== expectedRef) {
    return fail(TASK_WORKTREE_LIFECYCLE_GIT_COMMAND_FAILED_CODE);
  }
  return true;
}

export function hasMatchingTaskBranch(
  listings: readonly WorktreeListing[],
  taskToken: string,
): boolean {
  const prefix = `awop/task/${taskToken}-`;
  return listings.some(
    (entry) => entry.branch !== undefined && entry.branch.startsWith(prefix),
  );
}
