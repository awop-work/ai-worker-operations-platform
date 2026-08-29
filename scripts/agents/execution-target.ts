import { spawnSync } from "node:child_process";
import { realpathSync } from "node:fs";
import { resolve } from "node:path";

import {
  type TaskDefinition,
  type TaskExecutionTarget,
  normalizeScopeList,
  validateTaskDefinition,
} from "./coordination-lib.js";

function git(worktree: string, args: readonly string[]): string {
  const result = spawnSync("git", ["-C", worktree, ...args], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  });
  if (result.error || result.status !== 0) {
    throw new Error("execution target Git state could not be resolved");
  }
  return String(result.stdout ?? "").trim();
}

function canonicalPath(value: string): string {
  try {
    return realpathSync(value);
  } catch {
    return resolve(value);
  }
}

export function deriveExecutionTarget(
  taskInput: unknown,
  repositoryRoot: string,
  additionalAllowedDirtyPaths: readonly string[] = [],
): TaskExecutionTarget {
  const task: TaskDefinition = validateTaskDefinition(taskInput);
  const worktree = canonicalPath(git(repositoryRoot, ["rev-parse", "--show-toplevel"]));
  const branch = git(worktree, ["branch", "--show-current"]);
  if (!branch) throw new Error("execution target requires a checked-out branch");
  const expectedHead = git(worktree, ["rev-parse", "HEAD"]);
  if (!/^[0-9a-f]{40}$/u.test(expectedHead)) {
    throw new Error("execution target HEAD could not be resolved");
  }
  return Object.freeze({
    repository_root: worktree,
    worktree,
    branch,
    expected_head: expectedHead,
    allowed_dirty_paths: normalizeScopeList([
      ...task.write_scope,
      ...additionalAllowedDirtyPaths,
    ]),
  });
}
