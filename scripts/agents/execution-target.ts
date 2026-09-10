import { spawnSync } from "node:child_process";
import { realpathSync } from "node:fs";
import { dirname, isAbsolute, resolve } from "node:path";

import {
  type TaskDefinition,
  type TaskExecutionTarget,
  normalizeScopeList,
  validateTaskDefinition,
} from "./coordination-lib.js";

export const DETACHED_EXECUTION_BRANCH = "(detached)" as const;

function git(
  worktree: string,
  args: readonly string[],
  trimOutput = true,
): string {
  const result = spawnSync("git", ["-C", worktree, ...args], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  });
  if (result.error || result.status !== 0) {
    throw new Error("execution target Git state could not be resolved");
  }
  const output = String(result.stdout ?? "");
  return trimOutput ? output.trim() : output.trimEnd();
}

function parseGitStatusPaths(status: string): string[] {
  const paths: string[] = [];
  for (const line of status.split("\n").filter(Boolean)) {
    if (line.length < 4) continue;
    const pathText = line.slice(3);
    const renameParts = pathText.split(" -> ");
    paths.push(renameParts[renameParts.length - 1]);
    if (renameParts.length > 1) paths.push(renameParts[0]);
  }
  return paths.map((path) => path.replaceAll("\\", "/"));
}

function canonicalPath(value: string): string {
  try {
    return realpathSync(value);
  } catch {
    return resolve(value);
  }
}

function repositoryIdentityRoot(worktree: string): string {
  const commonGitDir = git(worktree, ["rev-parse", "--git-common-dir"]);
  const absoluteCommonGitDir = canonicalPath(
    isAbsolute(commonGitDir) ? commonGitDir : resolve(worktree, commonGitDir),
  );
  return dirname(absoluteCommonGitDir);
}

export function deriveExecutionTarget(
  taskInput: unknown,
  repositoryRoot: string,
  additionalAllowedDirtyPaths: readonly string[] = [],
  allowDetached =
    process.env.AWOP_ALLOW_DETACHED_EXECUTION_TARGET === "1" ||
    process.env.CI === "true",
): TaskExecutionTarget {
  const task: TaskDefinition = validateTaskDefinition(taskInput);
  const worktree = canonicalPath(git(repositoryRoot, ["rev-parse", "--show-toplevel"]));
  const currentBranch = git(worktree, ["branch", "--show-current"]);
  const branch = currentBranch || (allowDetached ? DETACHED_EXECUTION_BRANCH : "");
  if (!branch) throw new Error("execution target requires a checked-out branch");
  const expectedHead = git(worktree, ["rev-parse", "HEAD"]);
  if (!/^[0-9a-f]{40}$/u.test(expectedHead)) {
    throw new Error("execution target HEAD could not be resolved");
  }
  const preexistingDirtyPaths = parseGitStatusPaths(
    git(worktree, ["status", "--porcelain=v1", "--untracked-files=all"], false),
  ).map((path) => normalizeScopeList([path])[0]);
  return Object.freeze({
    repository_root: repositoryIdentityRoot(worktree),
    worktree,
    branch,
    expected_head: expectedHead,
    allowed_dirty_paths: normalizeScopeList([
      ...task.write_scope,
      ...additionalAllowedDirtyPaths,
    ]),
    preexisting_dirty_paths: preexistingDirtyPaths,
  });
}
