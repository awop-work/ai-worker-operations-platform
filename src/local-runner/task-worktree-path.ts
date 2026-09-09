import {
  lstatSync,
  realpathSync,
  statSync,
} from "node:fs";
import {
  basename,
  dirname,
  isAbsolute,
  join,
  relative,
  resolve,
} from "node:path";

import {
  TASK_WORKTREE_LIFECYCLE_INPUT_INVALID_CODE,
  TASK_WORKTREE_LIFECYCLE_CONFIGURATION_INVALID_CODE,
  TASK_WORKTREE_LIFECYCLE_WORKTREE_CONFLICT_CODE,
  TASK_WORKTREE_LIFECYCLE_REPOSITORY_MISMATCH_CODE,
  TaskWorktreeLifecycleError,
  type TaskWorktreeLifecycleOptions,
  type TaskWorktreeLifecycleErrorCode,
} from "./task-worktree-lifecycle.js";
import type { GitCommandRunner } from "./repository-identity.js";
import { parseTaskId } from "@/src/awop-protocol/contracts";

export const MAX_PATH_LENGTH = 16_384;

const CREATE_INPUT_FIELDS = new Set([
  "taskId",
  "binding",
  "repository",
  "localRoot",
  "worktreeRoot",
]);
const LIFECYCLE_OPTIONS_FIELDS = new Set(["runGit"]);

function fail(
  code: TaskWorktreeLifecycleErrorCode,
  field?: string,
): never {
  throw new TaskWorktreeLifecycleError(code, field);
}

export type ParsedLifecycleInput = Readonly<{
  taskId: string;
  binding: unknown;
  repository: unknown;
  localRoot: string;
  worktreeRoot: string;
}>;

export type WorktreeListing = Readonly<{
  path: string;
  head: string;
  branch?: string;
  detached: boolean;
  bare: boolean;
}>;

export type TargetState = Readonly<{
  exists: boolean;
  kind: "directory" | "symlink" | "other" | "missing";
  comparisonPath: string;
}>;

export type FilesystemIdentity = Readonly<{
  device: bigint;
  inode: bigint;
}>;

export type RepositoryFilesystemIdentity = Readonly<{
  repositoryRoot: string;
  root: FilesystemIdentity;
  gitMetadata: FilesystemIdentity;
}>;

export function isWindowsAbsolute(value: string): boolean {
  return /^[A-Za-z]:[\\/]/u.test(value) || value.startsWith("\\\\");
}

function isMissingPathError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "ENOENT"
  );
}

function isTrustedMacOsPathAlias(value: string): boolean {
  if (process.platform !== "darwin") return false;
  const expectedTarget =
    value === "/tmp"
      ? "/private/tmp"
      : value === "/var"
        ? "/private/var"
        : undefined;
  if (expectedTarget === undefined) return false;
  try {
    return realpathSync(value) === expectedTarget;
  } catch {
    return false;
  }
}

/**
 * Check the lexical path components before realpath normalizes them. This
 * catches a symlink followed by `..`, which a check of the final canonical
 * path alone would otherwise lose.
 */
export function assertNoSymlinkComponents(
  value: string,
  code: TaskWorktreeLifecycleErrorCode,
  field?: string,
): void {
  let current = "/";
  for (const component of value.split("/")) {
    if (component.length === 0 || component === ".") continue;
    if (component === "..") {
      current = dirname(current);
      continue;
    }

    current = join(current, component);
    try {
      if (
        lstatSync(current).isSymbolicLink() &&
        !isTrustedMacOsPathAlias(current)
      ) {
        return fail(code, field);
      }
    } catch (error: unknown) {
      if (!isMissingPathError(error)) {
        return fail(code, field);
      }
    }
  }
}

export function pathIsWithin(root: string, candidate: string): boolean {
  const candidateRelative = relative(root, candidate);
  return (
    candidateRelative === "" ||
    (!candidateRelative.startsWith("../") &&
      !candidateRelative.startsWith("..\\") &&
      !isAbsolute(candidateRelative) &&
      !isWindowsAbsolute(candidateRelative))
  );
}

/** Worktree roots may not be nested in the selected Repository. */
export function assertWorktreeRootBoundary(
  repositoryRoot: string,
  worktreeRoot: string,
): void {
  if (pathIsWithin(repositoryRoot, worktreeRoot)) {
    return fail(TASK_WORKTREE_LIFECYCLE_WORKTREE_CONFLICT_CODE);
  }
}

/**
 * A Worktree root must not be nested inside another Git Repository. Doing so
 * would allow a task path to become part of a Repository that was not selected
 * by the verified C0 Binding.
 */
export function assertNoGitRepositoryAncestor(worktreeRoot: string): void {
  let current = worktreeRoot;
  for (;;) {
    try {
      lstatSync(join(current, ".git"));
      return fail(TASK_WORKTREE_LIFECYCLE_WORKTREE_CONFLICT_CODE);
    } catch (error: unknown) {
      if (!isMissingPathError(error)) {
        return fail(TASK_WORKTREE_LIFECYCLE_WORKTREE_CONFLICT_CODE);
      }
    }

    const parent = dirname(current);
    if (parent === current) return;
    current = parent;
  }
}

export function isPlainRecord(value: unknown): value is Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }

  try {
    const prototype = Object.getPrototypeOf(value);
    return prototype === Object.prototype || prototype === null;
  } catch {
    return false;
  }
}

export function readRecord(
  value: unknown,
  allowedFields: ReadonlySet<string>,
): Record<string, unknown> {
  if (!isPlainRecord(value)) {
    return fail(TASK_WORKTREE_LIFECYCLE_INPUT_INVALID_CODE);
  }

  let fields: readonly PropertyKey[];
  try {
    fields = Reflect.ownKeys(value);
  } catch {
    return fail(TASK_WORKTREE_LIFECYCLE_INPUT_INVALID_CODE);
  }

  for (const field of fields) {
    if (typeof field !== "string" || !allowedFields.has(field)) {
      return fail(TASK_WORKTREE_LIFECYCLE_INPUT_INVALID_CODE);
    }

    let descriptor: PropertyDescriptor | undefined;
    try {
      descriptor = Object.getOwnPropertyDescriptor(value, field);
    } catch {
      return fail(TASK_WORKTREE_LIFECYCLE_INPUT_INVALID_CODE);
    }
    if (descriptor === undefined || !("value" in descriptor)) {
      return fail(TASK_WORKTREE_LIFECYCLE_INPUT_INVALID_CODE);
    }
  }

  return value;
}

export function readRequired(
  input: Record<string, unknown>,
  field: string,
): unknown {
  if (!Object.prototype.hasOwnProperty.call(input, field)) {
    return fail(TASK_WORKTREE_LIFECYCLE_INPUT_INVALID_CODE, field);
  }
  const value = input[field];
  if (value === undefined) {
    return fail(TASK_WORKTREE_LIFECYCLE_INPUT_INVALID_CODE, field);
  }
  return value;
}

export function parseAbsoluteDirectory(value: unknown, field: string): string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > MAX_PATH_LENGTH ||
    /[\u0000-\u001f\u007f]/u.test(value) ||
    !isAbsolute(value) ||
    isWindowsAbsolute(value)
  ) {
    return fail(TASK_WORKTREE_LIFECYCLE_INPUT_INVALID_CODE, field);
  }

  assertNoSymlinkComponents(
    value,
    TASK_WORKTREE_LIFECYCLE_INPUT_INVALID_CODE,
    field,
  );
  try {
    const canonical = realpathSync(value);
    if (!statSync(canonical).isDirectory()) {
      return fail(TASK_WORKTREE_LIFECYCLE_INPUT_INVALID_CODE, field);
    }
    assertNoSymlinkComponents(
      canonical,
      TASK_WORKTREE_LIFECYCLE_INPUT_INVALID_CODE,
      field,
    );
    return canonical;
  } catch {
    return fail(TASK_WORKTREE_LIFECYCLE_INPUT_INVALID_CODE, field);
  }
}

export function parseTaskIdentity(value: unknown): string {
  try {
    const taskId = parseTaskId(value);
    if (/[\\/]/u.test(taskId)) {
      return fail(TASK_WORKTREE_LIFECYCLE_INPUT_INVALID_CODE, "taskId");
    }
    return taskId;
  } catch {
    return fail(TASK_WORKTREE_LIFECYCLE_INPUT_INVALID_CODE, "taskId");
  }
}

export function parseLifecycleInput(value: unknown): ParsedLifecycleInput {
  const input = readRecord(value, CREATE_INPUT_FIELDS);
  const taskId = parseTaskIdentity(readRequired(input, "taskId"));
  const binding = readRequired(input, "binding");
  const repository = readRequired(input, "repository");
  const localRootValue = readRequired(input, "localRoot");
  const worktreeRootValue = readRequired(input, "worktreeRoot");

  // C0 owns local Repository identity validation. This parser only validates
  // the two local directories needed by the lifecycle itself.
  const localRoot = parseAbsoluteDirectory(localRootValue, "localRoot");
  const worktreeRoot = parseAbsoluteDirectory(
    worktreeRootValue,
    "worktreeRoot",
  );
  return Object.freeze({
    taskId,
    binding,
    repository,
    localRoot,
    worktreeRoot,
  });
}

export function parseLifecycleOptions(
  value: TaskWorktreeLifecycleOptions,
): GitCommandRunner | undefined {
  const input = readRecord(value, LIFECYCLE_OPTIONS_FIELDS);
  if (!Object.prototype.hasOwnProperty.call(input, "runGit")) {
    return undefined;
  }
  const runGit = input.runGit;
  if (typeof runGit !== "function") {
    return fail(TASK_WORKTREE_LIFECYCLE_CONFIGURATION_INVALID_CODE);
  }
  return runGit as GitCommandRunner;
}

export function comparePath(value: string): string {
  try {
    return realpathSync(value);
  } catch {
    return resolve(value);
  }
}

export function canonicalizePathForAccess(
  value: string,
  code: TaskWorktreeLifecycleErrorCode,
): string {
  const missingParts: string[] = [];
  let current = value;
  for (;;) {
    try {
      const canonical = realpathSync(current);
      if (missingParts.length > 0 && !statSync(canonical).isDirectory()) {
        return fail(code);
      }
      return join(canonical, ...missingParts);
    } catch (error: unknown) {
      if (!isMissingPathError(error)) return fail(code);
      const parent = dirname(current);
      if (parent === current) return fail(code);
      missingParts.unshift(basename(current));
      current = parent;
    }
  }
}

export function readFilesystemIdentity(
  value: string,
  code: TaskWorktreeLifecycleErrorCode,
): FilesystemIdentity {
  try {
    const stats = lstatSync(value, { bigint: true });
    if (stats.isSymbolicLink()) {
      return fail(code);
    }
    return Object.freeze({
      device: stats.dev,
      inode: stats.ino,
    });
  } catch (error: unknown) {
    if (error instanceof TaskWorktreeLifecycleError) throw error;
    return fail(code);
  }
}

export function readRepositoryFilesystemIdentity(
  repositoryRoot: string,
): RepositoryFilesystemIdentity {
  return Object.freeze({
    repositoryRoot,
    root: readFilesystemIdentity(
      repositoryRoot,
      TASK_WORKTREE_LIFECYCLE_REPOSITORY_MISMATCH_CODE,
    ),
    // A symlinked `.git` metadata path is not a stable repository binding.
    gitMetadata: readFilesystemIdentity(
      join(repositoryRoot, ".git"),
      TASK_WORKTREE_LIFECYCLE_REPOSITORY_MISMATCH_CODE,
    ),
  });
}

function sameFilesystemIdentity(
  left: FilesystemIdentity,
  right: FilesystemIdentity,
): boolean {
  return left.device === right.device && left.inode === right.inode;
}

export function assertFilesystemIdentityUnchanged(
  value: string,
  expected: FilesystemIdentity,
  code: TaskWorktreeLifecycleErrorCode,
): void {
  const current = readFilesystemIdentity(value, code);
  if (!sameFilesystemIdentity(current, expected)) {
    return fail(code);
  }
}

export function sameRepositoryFilesystemIdentity(
  left: RepositoryFilesystemIdentity,
  right: RepositoryFilesystemIdentity,
): boolean {
  return (
    left.repositoryRoot === right.repositoryRoot &&
    sameFilesystemIdentity(left.root, right.root) &&
    sameFilesystemIdentity(left.gitMetadata, right.gitMetadata)
  );
}

export function assertRepositoryIdentityUnchanged(
  repositoryRoot: string,
  expected: RepositoryFilesystemIdentity,
): void {
  const current = readRepositoryFilesystemIdentity(repositoryRoot);
  if (!sameRepositoryFilesystemIdentity(current, expected)) {
    return fail(TASK_WORKTREE_LIFECYCLE_REPOSITORY_MISMATCH_CODE);
  }
}

export function inspectTarget(targetPath: string): TargetState {
  try {
    const stats = lstatSync(targetPath);
    if (stats.isSymbolicLink()) {
      return Object.freeze({
        exists: true,
        kind: "symlink" as const,
        comparisonPath: resolve(targetPath),
      });
    }
    if (stats.isDirectory()) {
      return Object.freeze({
        exists: true,
        kind: "directory" as const,
        comparisonPath: comparePath(targetPath),
      });
    }
    return Object.freeze({
      exists: true,
      kind: "other" as const,
      comparisonPath: resolve(targetPath),
    });
  } catch (error: unknown) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "ENOENT"
    ) {
      return Object.freeze({
        exists: false,
        kind: "missing" as const,
        comparisonPath: resolve(targetPath),
      });
    }
    return fail(TASK_WORKTREE_LIFECYCLE_INPUT_INVALID_CODE, "worktreeRoot");
  }
}
